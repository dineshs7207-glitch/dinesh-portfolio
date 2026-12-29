import { HttpException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { chooserPrompt, guidedAnswer, lineOf, preparedAnswer, sayAgain, pardon, LOST, DOOR, NAMED_DOOR, isNoPlace, throughDoor, systemPrompt, answerText, asksTooMuch, fitToSay, sentencesIn, settledAnswer, answerIdOf, partsOf, saidBefore, subjectOf, MOST_SENTENCES } from '@portfolio/profile';
import { createHash } from 'node:crypto';
import { AnswerProvider, Asked, ChatMessage } from '../ai/answer-provider';
import { SpeechService } from '../ai/speech.service';
import { AppConfig } from '../config';
import { RedisService } from '../infra/redis.service';
import { AnswerSource, InterviewsRepository } from './interviews.repository';

export type AnswerEvent =
  /** `say` is where to hear this sentence, `about` the subject, so that the page can show it. */
  | { type: 'delta'; text: string; say?: string; about?: string }
  | { type: 'done'; source: AnswerSource }
  | { type: 'error'; message: string };

const DAY = 86_400;
const CONTEXT_MESSAGES = 13;
const HISTORY_MESSAGES = 200;

@Injectable()
export class InterviewsService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(InterviewsService.name);
  private cleanup?: NodeJS.Timeout;

  constructor(
    private readonly repository: InterviewsRepository,
    private readonly ai: AnswerProvider,
    private readonly redis: RedisService,
    private readonly config: AppConfig,
    private readonly speech: SpeechService,
  ) {}

  onApplicationBootstrap() {
    const run = () =>
      this.repository
        .deleteOlderThan(this.config.retentionDays)
        .catch((error: Error) => this.logger.error(`Cleanup failed: ${error.message}`));
    void run();
    this.cleanup = setInterval(run, DAY * 1000);
    this.cleanup.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.cleanup);
  }

  create(visitor: string) {
    return this.limitVisitor(visitor).then(() => this.repository.create());
  }

  async history(id: string): Promise<ChatMessage[]> {
    await this.requireInterview(id);
    return this.repository.messages(id, HISTORY_MESSAGES);
  }

  /** Checks that can still fail with a normal HTTP status, before the answer starts streaming. */
  async accept(id: string, question: string, visitor: string) {
    await this.requireInterview(id);
    await this.limitVisitor(visitor);
    await this.repository.addMessage(id, { role: 'user', content: question });
  }

  /**
   * Prefers an answer that was filmed, given word for word so the page can play the film.
   * On a call he prefers what he can be heard saying; the rest is shown as a caption, so he is never heard without
   * being seen to say it. He does not use the same words twice until he has run out of them.
   */
  async *answer(id: string, question: string, signal: AbortSignal, asked: Asked = {}): AsyncGenerator<AnswerEvent> {
    const { spoken, viewing, heard = [], last } = asked;
    const history = await this.repository.messages(id, HISTORY_MESSAGES);
    const context = history.slice(-CONTEXT_MESSAGES);
    const said = [...heard.map(lineOf).filter((line) => line !== undefined), ...history.filter(({ role }) => role === 'assistant').map(({ content }) => content), ...[last && lineOf(last)].filter((line) => line !== undefined && line !== '')] as string[];
    const guided = guidedAnswer(question, { viewing, spoken, said, voiced: spoken && this.ai.talksFreely && this.ai.enabled });
    if (guided) {
      yield* this.finish(id, guided, 'prepared', spoken);
      return;
    }
    if (this.ai.talksFreely && this.ai.enabled) {
      const settled = settledAnswer(question, { viewing, spoken, said });
      if (settled) yield* this.finish(id, settled, 'prepared', spoken);
      else yield* this.talk(id, question, context, signal, asked, said);
      return;
    }
    // Only an opening question has no context, so only its answer is safe to share between visitors.
    const cacheKey = history.length === 1 && !heard.length ? this.cacheKey(question, asked) : null;
    const cached = cacheKey && this.ai.enabled ? await this.redis.get(cacheKey).catch(() => null) : null;
    if (cached) {
      yield* this.finish(id, cached, 'cache');
      return;
    }

    let text = '';
    if (await this.withinAiBudget()) {
      try {
        const chosen = await this.ai.choose(context, signal, asked);
        const filmed = answerText(chosen) ? sayAgain(chosen, said, spoken) : spoken ? sayAgain('fallback', said, spoken) : undefined;
        if (signal.aborted) return;
        if (filmed) {
          if (cacheKey) await this.redis.set(cacheKey, filmed, DAY).catch(() => undefined);
          yield* this.finish(id, filmed, 'ai');
          return;
        }
        for await (const delta of this.ai.stream(context, signal, asked)) {
          text += delta;
          yield { type: 'delta', text: delta };
        }
      } catch (error) {
        if (signal.aborted) return;
        this.logger.error(`AI answer failed: ${(error as Error).message}`);
        if (text) {
          yield { type: 'error', message: 'I lost my train of thought. Please ask me again.' };
          return;
        }
      }
      if (signal.aborted) return;
    }

    if (!text.trim()) {
      yield* this.finish(id, preparedAnswer(question, { viewing, spoken, said }), 'prepared');
      return;
    }
    await this.repository.addMessage(id, { role: 'assistant', content: text }, 'ai');
    if (cacheKey) await this.redis.set(cacheKey, text, DAY).catch(() => undefined);
    yield { type: 'done', source: 'ai' };
  }

  /** Only for a model that takes a moment, and in the voice its answers come in. */
  whileThinking() {
    return this.ai.talksFreely && this.ai.enabled ? this.speech.whileThinking() : [];
  }

  /** Says each sentence as soon as it is complete and has been checked, so that a call never waits for the whole answer. */
  private async *talk(id: string, question: string, context: ChatMessage[], signal: AbortSignal, asked: Asked, said: string[]): AsyncGenerator<AnswerEvent> {
    const { spoken, viewing } = asked;
    const about = subjectOf(question, { viewing, spoken, said });
    let text = '';
    let pending = '';
    const ready = (sentences: string[]) => {
      const events: AnswerEvent[] = [];
      for (const sentence of sentences) {
        const line = fitToSay(sentence, question);
        if (!line || saidBefore(line, [...said, text]) || asksTooMuch(line, said, text)) continue;
        events.push({ type: 'delta', text: text ? ` ${line}` : line, about, say: spoken ? this.speech.prepare(line) : undefined });
        text += text ? ` ${line}` : line;
      }
      return events;
    };
    try {
      for await (const delta of this.ai.stream(context, signal, asked)) {
        pending += delta;
        if (!text && LOST.test(pending)) break;
        if (!text && NAMED_DOOR.test(pending)) break;
        if (!text && DOOR.test(pending)) continue;
        if (!text && isNoPlace(question, pending)) pending = 'OPEN nothing.';
        if (!text && NAMED_DOOR.test(pending)) break;
        const { whole, rest } = sentencesIn(pending, spoken && !text);
        pending = rest;
        yield* ready(whole);
        if ((text.match(/[.!?](\s|$)/g)?.length ?? 0) >= MOST_SENTENCES) {
          pending = '';
          break;
        }
      }
      if (!text && LOST.test(pending)) {
        yield* this.finish(id, pardon(said), 'prepared', spoken);
        return;
      }
      if (!text && DOOR.test(pending)) {
        yield* this.finish(id, throughDoor(pending, said, spoken), 'ai', spoken);
        return;
      }
      yield* ready([pending]);
    } catch (error) {
      if (!signal.aborted) this.logger.error(`AI answer failed: ${(error as Error).message}`);
    } finally {
      // Also when the visitor talked over him: what he did say is part of the conversation.
      if (text) await this.repository.addMessage(id, { role: 'assistant', content: text }, 'ai');
    }
    if (signal.aborted) return;
    if (text) yield { type: 'done', source: 'ai' };
    else yield* this.finish(id, preparedAnswer(question, { viewing, spoken, said }), 'prepared', spoken);
  }

  private async *finish(id: string, text: string, source: AnswerSource, aloud = false): AsyncGenerator<AnswerEvent> {
    // What was filmed plays with its own sound. For the rest he borrows the voice his free answers have.
    if (aloud && this.ai.talksFreely && this.ai.enabled && !partsOf(text).some(({ film }) => film)) {
      const { whole, rest } = sentencesIn(text);
      const about = answerIdOf(text);
      for (const [i, line] of [...whole, rest.trim()].filter(Boolean).entries()) yield { type: 'delta', text: i ? ` ${line}` : line, about, say: this.speech.prepare(line, true) };
    } else yield { type: 'delta', text };
    await this.repository.addMessage(id, { role: 'assistant', content: text }, source);
    yield { type: 'done', source };
  }

  private async requireInterview(id: string) {
    if (!(await this.repository.exists(id))) throw new NotFoundException('Conversation not found');
  }

  private async limitVisitor(visitor: string) {
    const count = await this.redis.increment(`rate:${visitor}`, 600).catch(() => 0);
    if (count > this.config.questionsPer10Min) {
      throw new HttpException('I need a short break. Please ask me again in a few minutes.', 429);
    }
  }

  /** No Redis means no counter, so spending stops rather than running unlimited. */
  private async withinAiBudget() {
    if (!this.ai.enabled) return false;
    const key = `ai-calls:${new Date().toISOString().slice(0, 10)}`;
    const count = await this.redis.increment(key, 2 * DAY).catch(() => Infinity);
    return count <= this.config.aiDailyLimit;
  }

  private cacheKey(question: string, { spoken = false, viewing }: Asked) {
    const normal = question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return `answer:${createHash('sha256').update(`${systemPrompt}\n${chooserPrompt(spoken, viewing)}\n${viewing}\n${normal}`).digest('hex')}`;
  }
}
