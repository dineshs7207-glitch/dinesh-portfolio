export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** How a question was asked: aloud on a call, and with which project open on the screen. */
export interface Asked {
  spoken?: boolean;
  viewing?: string;
  /** What he said while showing the visitor around. */
  heard?: string[];
  /** The last of those, when nothing was said after it. */
  last?: string;
}

/** The interview only knows this interface, so the model vendor can change without touching it. */
export abstract class AnswerProvider {
  abstract readonly enabled: boolean;
  /** True for a model that words every answer itself, rather than choosing between the filmed ones first. */
  readonly talksFreely: boolean = false;
  /** The name of the filmed answer that fits the last message, or something else when none does. */
  abstract choose(messages: ChatMessage[], signal: AbortSignal, asked: Asked): Promise<string>;
  /** Called when the owner has edited the facts. */
  factsChanged(): void {}
  abstract stream(messages: ChatMessage[], signal: AbortSignal, asked: Asked): AsyncIterable<string>;
  /** Words for somebody other than the visitors' Dinesh, with instructions of their own. */
  abstract write(instructions: string, messages: ChatMessage[], signal: AbortSignal, length?: number): AsyncIterable<string>;
}
