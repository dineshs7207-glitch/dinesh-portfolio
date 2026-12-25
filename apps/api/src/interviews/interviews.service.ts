import { HttpException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { chooserPrompt, guidedAnswer, lineOf, preparedAnswer, sayAgain, systemPrompt, answerText } from '@portfolio/profile';
import { createHash } from 'node:crypto';
import { AnswerProvider, Asked, ChatMessage } from '../ai/answer-provider';
import { AppConfig } from '../config';
import { RedisService } from '../infra/redis.service';
import { AnswerSource, InterviewsRepository } from './interviews.repository';

export type AnswerEvent =
  | { type: 'delta'; text: string }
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
    const { spoken, viewing, heard = [] } = asked;
    const history = await this.repository.messages(id, HISTORY_MESSAGES);
    const context = history.slice(-CONTEXT_MESSAGES);
    const said = [...heard.map(lineOf).filter((line) => line !== undefined), ...history.filter(({ role }) => role === 'assistant').map(({ content }) => content)];
    const guided = guidedAnswer(question, { viewing, spoken, said });
    if (guided) {
      yield* this.finish(id, guided, 'prepared');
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

  private async *finish(id: string, text: string, source: AnswerSource): AsyncGenerator<AnswerEvent> {
    yield { type: 'delta', text };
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
