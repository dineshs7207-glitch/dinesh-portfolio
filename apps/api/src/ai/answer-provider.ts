export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** The interview only knows this interface, so the model vendor can change without touching it. */
export abstract class AnswerProvider {
  abstract readonly enabled: boolean;
  abstract stream(messages: ChatMessage[], signal: AbortSignal): AsyncIterable<string>;
}
