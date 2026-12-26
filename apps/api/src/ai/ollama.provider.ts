import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { mend, notesToSelf, talkPrompt } from '@portfolio/profile';
import { AppConfig } from '../config';
import { AnswerProvider, Asked, ChatMessage } from './answer-provider';

const CHECK_EVERY = 60_000;
/** It answers one visitor at a time. Whoever would wait longer than this gets a prepared answer instead. */
const FIRST_WORD_WITHIN = 8000;
/** The model remembers one set of instructions at a time. This long after others were used, it reads the visitors' again. */
const BACK_TO_VISITORS = 45_000;

/** An open model on our own server. Free, and nothing a visitor says leaves the server. */
@Injectable()
export class OllamaProvider extends AnswerProvider implements OnApplicationBootstrap, OnApplicationShutdown {
  override readonly talksFreely = true;
  enabled = false;
  private readonly logger = new Logger(OllamaProvider.name);
  private timer?: NodeJS.Timeout;
  private back?: NodeJS.Timeout;
  private reading?: AbortController;

  constructor(private readonly config: AppConfig) {
    super();
  }

  onApplicationBootstrap() {
    if (!this.config.ollama.url || this.config.aiEnabled) return;
    void this.check();
    this.timer = setInterval(() => void this.check(), CHECK_EVERY);
    this.timer.unref();
  }
  onApplicationShutdown() {
    clearInterval(this.timer);
    clearTimeout(this.back);
  }

  /** It has to read its instructions again. Until it has, visitors get prepared answers, which are ready at once. */
  override factsChanged() {
    if (!this.enabled) return;
    this.enabled = false;
    void this.check();
  }

  /** Ready once the model is in memory and has read its instructions, which takes a while the first time. */
  private async check() {
    try {
      const { models } = (await (await this.post('/api/ps', undefined, AbortSignal.timeout(5000))).json()) as { models: { name: string }[] };
      if (this.enabled && models.some(({ name }) => name === this.config.ollama.model)) return;
      const first = [{ role: 'user' as const, content: 'Hi' }];
      this.reading = new AbortController();
      for await (const _ of this.complete(first, AbortSignal.any([this.reading.signal, AbortSignal.timeout(CHECK_EVERY - 5000)]), 1));
      if (!this.enabled) this.logger.log(`${this.config.ollama.model} is ready`);
      this.enabled = true;
    } catch (error) {
      if (this.enabled && !this.reading?.signal.aborted) this.logger.warn(`The model has gone: ${(error as Error).message}`);
      this.enabled = false;
    }
  }

  async choose() {
    return 'none';
  }

  async *stream(messages: ChatMessage[], signal: AbortSignal, { viewing }: Asked) {
    const last = messages.at(-1)!;
    // Beside the question, not in the instructions: those have to stay the same to stay in the model's memory.
    const question = mend(last.content);
    const said = messages.filter(({ role }) => role === 'assistant').map(({ content }) => content);
    const seen = `${notesToSelf(question, said, viewing)} ${question}`;
    const slow = new AbortController();
    const timer = setTimeout(() => slow.abort(new Error('too busy')), FIRST_WORD_WITHIN);
    try {
      for await (const words of this.complete([...messages.slice(0, -1), { role: last.role, content: seen }], AbortSignal.any([signal, slow.signal, AbortSignal.timeout(45_000)]))) {
        clearTimeout(timer);
        yield words;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  async *write(instructions: string, messages: ChatMessage[], signal: AbortSignal, length?: number) {
    clearTimeout(this.back);
    this.reading?.abort(new Error('somebody else is asking')); // she is being waited for, and it is read again afterwards
    try {
      yield* this.complete(messages, signal, length, instructions, 0.8);
    } finally {
      clearTimeout(this.back);
      this.back = setTimeout(() => this.factsChanged(), BACK_TO_VISITORS);
      this.back.unref();
    }
  }

  private async post(path: string, body: object | undefined, signal: AbortSignal) {
    const response = await fetch(this.config.ollama.url + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal });
    if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 200)}`);
    return response;
  }

  private async *complete(messages: ChatMessage[], signal: AbortSignal, length = 190, instructions = talkPrompt, temperature = 0.5) {
    const response = await this.post(
      '/api/chat',
      {
        model: this.config.ollama.model,
        messages: [{ role: 'system', content: instructions }, ...messages],
        stream: true,
        think: false,
        keep_alive: -1,
        options: { num_ctx: 4096, num_predict: length, temperature, repeat_penalty: 1.1, num_thread: this.config.ollama.threads },
      },
      signal,
    );
    let buffer = '';
    const decoder = new TextDecoder();
    for await (const chunk of response.body!) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line) as { message?: { content: string }; error?: string };
        if (event.error) throw new Error(event.error);
        if (event.message?.content) yield event.message.content;
      }
    }
  }
}
