import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { mend, notesToSelf, talkPrompt } from '@portfolio/profile';
import { AppConfig } from '../config';
import { AnswerProvider, Asked, ChatMessage } from './answer-provider';

const CHECK_EVERY = 60_000;
/** It answers one visitor at a time. Whoever would wait longer than this gets a prepared answer instead. */
const FIRST_WORD_WITHIN = 8000;
/** The model remembers one set of instructions at a time. This long after others were used, it reads the visitors' again. */
const BACK_TO_VISITORS = 45_000;
/**
 * Ollama can lock up for good when an answer is broken off halfway (ollama/ollama#17131), and visitors do interrupt him.
 * So he lets it finish when he can. If it had to be broken off, it is asked for one word, and without a reply in this time
 * the model is loaded again.
 */
const SURELY_STUCK_AFTER = 8000;
const LOOK_AFTER = 700;

/** An open model on our own server. Free, and nothing a visitor says leaves the server. */
@Injectable()
export class OllamaProvider extends AnswerProvider implements OnApplicationBootstrap, OnApplicationShutdown {
  override readonly talksFreely = true;
  enabled = false;
  private readonly logger = new Logger(OllamaProvider.name);
  private timer?: NodeJS.Timeout;
  private back?: NodeJS.Timeout;
  private reading?: AbortController;
  private look?: NodeJS.Timeout;
  private leftover?: AbortController;
  private running = 0;
  private inMemory = talkPrompt;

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
    clearTimeout(this.look);
    this.leftover?.abort();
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
      const reading = (this.reading = new AbortController());
      await this.read(talkPrompt, AbortSignal.any([reading.signal, AbortSignal.timeout(CHECK_EVERY - 5000)]));
      if (!this.enabled) this.logger.log(`${this.config.ollama.model} is ready`);
      this.enabled = true;
    } catch (error) {
      if (this.enabled && !this.reading?.signal.aborted) this.logger.warn(`The model has gone: ${(error as Error).message}`);
      this.enabled = false;
    }
  }

  /** Is it still there after a broken-off answer? Whoever asks something meanwhile goes first. */
  private async stillThere() {
    if (this.running || this.leftover) return;
    const reading = (this.reading = new AbortController());
    try {
      await this.read(this.inMemory, AbortSignal.any([reading.signal, AbortSignal.timeout(SURELY_STUCK_AFTER)]));
    } catch {
      if (reading.signal.aborted) return;
      this.logger.warn('The model is stuck, so it is loaded again');
      this.enabled = false;
      await this.post('/api/generate', { model: this.config.ollama.model, keep_alive: 0 }, AbortSignal.timeout(10_000)).catch(() => undefined);
      await this.check();
    }
  }

  /** Reads the instructions and says one word. Not streamed, because breaking that off is harmless. */
  private async read(instructions: string, signal: AbortSignal) {
    this.inMemory = instructions;
    await (await this.post('/api/chat', this.request([{ role: 'user', content: 'Hi' }], 1, instructions, 0.5, false), signal)).text();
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

  private request(messages: ChatMessage[], length: number, instructions: string, temperature: number, stream: boolean) {
    return {
      model: this.config.ollama.model,
      messages: [{ role: 'system', content: instructions }, ...messages],
      stream,
      think: false,
      keep_alive: -1,
      options: { num_ctx: 4096, num_predict: length, temperature, repeat_penalty: 1.1, num_thread: this.config.ollama.threads },
    };
  }

  private async *complete(messages: ChatMessage[], signal: AbortSignal, length = 190, instructions = talkPrompt, temperature = 0.5) {
    signal.throwIfAborted();
    clearTimeout(this.look);
    this.reading?.abort(new Error('somebody is asking'));
    this.leftover?.abort(new Error('somebody is asking'));
    this.inMemory = instructions;
    this.running++;
    const stop = new AbortController();
    const left = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
    left.catch(() => undefined);
    const lines = this.lines(this.post('/api/chat', this.request(messages, length, instructions, temperature, true), stop.signal));
    let begun = false;
    let whole = false;
    try {
      while (true) {
        const { value, done } = await Promise.race([lines.next(), left]);
        if (done) break;
        begun = true;
        whole ||= value.done;
        if (value.words) yield value.words;
      }
    } finally {
      this.running--;
      if (!whole) {
        if (!begun) stop.abort(signal.reason ?? new Error('not needed'));
        void this.finish(lines, stop);
      }
    }
  }

  /** The visitor has stopped listening. It may finish its answer all the same, unless somebody asks something. */
  private async finish(lines: AsyncGenerator<{ done: boolean }>, stop: AbortController) {
    this.leftover = stop;
    let whole = false;
    try {
      for await (const { done } of lines) whole ||= done;
    } catch {
      // broken off
    }
    if (this.leftover === stop) this.leftover = undefined;
    if (whole) return;
    // The next answer shows that the model is still there, or this does.
    clearTimeout(this.look);
    this.look = setTimeout(() => void this.stillThere(), LOOK_AFTER);
    this.look.unref();
  }

  private async *lines(asked: Promise<Response>) {
    let buffer = '';
    const decoder = new TextDecoder();
    for await (const chunk of (await asked).body!) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line) as { message?: { content: string }; done?: boolean; error?: string };
        if (event.error) throw new Error(event.error);
        yield { words: event.message?.content ?? '', done: !!event.done };
      }
    }
  }
}
