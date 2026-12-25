export type Results = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
/* The browser speech API is not in TypeScript's own types. */
export interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: Results }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

/** Null when this browser cannot turn speech into text. */
export function createRecognition(continuous: boolean): Recognition | null {
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as SpeechWindow;
  const Recognizer = SpeechRecognition ?? webkitSpeechRecognition;
  if (!Recognizer) return null;
  const recognition = new Recognizer();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = continuous;
  return recognition;
}

export const transcript = (results: Results) =>
  Array.from(results, (r) => r[0].transcript.trim()).filter(Boolean).join(' ');

/** The browser is sure of everything so far. */
export const settled = (results: Results) => results.length > 0 && !!results[results.length - 1].isFinal;
export const joined = (...pieces: string[]) => pieces.filter(Boolean).join(' ');

export const NO_SPEECH = 'This browser cannot hear speech. Try Chrome, Edge or Safari, or type instead.';
export const BLOCKED = 'The microphone is blocked. Allow it in your browser, or type instead.';
