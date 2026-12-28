import { bestHeard } from '@portfolio/profile';
import { microphone, ServerRecognition, serverHears } from './microphone';

export type Results = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
/* The browser speech API is not in TypeScript's own types. */
export interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: Results }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  /** Somebody has begun to speak; the words come a moment later. */
  onspeechstart?: (() => void) | null;
}
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const builtIn = () => {
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as SpeechWindow;
  return SpeechRecognition ?? webkitSpeechRecognition;
};
/**
 * Only Chrome and Edge listen well by themselves. Safari has it too, but goes deaf without a word as soon as the page has
 * played a sound (bugs.webkit.org 321436), Firefox has none, and others have one that never answers.
 */
const listensWell = () => {
  const { userAgentData } = navigator as { userAgentData?: { brands: { brand: string }[] } };
  return !!builtIn() && !!userAgentData?.brands.some(({ brand }) => /^(Google Chrome|Microsoft Edge)$/.test(brand));
};

let ours = false;
/** The browser's own ears have failed, so from now on ours are used. */
let gaveUp = false;
export const hearsItself = () => ours;

/**
 * Chooses who listens, and wakes the microphone. Has to be called in a tap. False when nobody can.
 * Throws what the browser says when the visitor doesn't allow the microphone.
 */
export async function prepareToListen(): Promise<boolean> {
  const can = !!navigator.mediaDevices?.getUserMedia && 'AudioWorkletNode' in window;
  if (can) microphone.wake();
  ours = can && (gaveUp || !listensWell()) && (await serverHears());
  if (!ours) microphone.close();
  return ours || !!builtIn();
}

/** Null when this browser cannot turn speech into text. */
export function createRecognition(continuous: boolean): Recognition | null {
  if (ours) return Object.assign(new ServerRecognition(), { continuous });
  const Recognizer = builtIn();
  if (!Recognizer) return null;
  const recognition = new Recognizer();
  // An English of the visitor's own, if their browser has one: it knows their accent best.
  recognition.lang = navigator.languages.find((language) => /^en-/i.test(language)) ?? 'en-US';
  recognition.maxAlternatives = 5;
  recognition.interimResults = true;
  recognition.continuous = continuous;
  return recognition;
}

export const transcript = (results: Results) =>
  Array.from(results, (r) => bestHeard(Array.from(r, ({ transcript }) => transcript.trim()))).filter(Boolean).join(' ');

/** The browser is sure of everything so far. */
export const settled = (results: Results) => results.length > 0 && !!results[results.length - 1].isFinal;
export const joined = (...pieces: string[]) => pieces.filter(Boolean).join(' ');

/** Listening failed, and not because of the visitor. True when somebody else can take over. */
export async function changeEars(): Promise<boolean> {
  if (ours) {
    ours = false;
    microphone.close();
    return !!builtIn();
  }
  gaveUp = true;
  return prepareToListen().then(() => ours);
}

export const NO_SPEECH = 'I cannot hear you in this browser right now. Try again in a minute, or type instead.';
export const BLOCKED = 'The microphone is blocked. Allow it in your browser, or type instead.';
