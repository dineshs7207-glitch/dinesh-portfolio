import { bestHeard } from '@portfolio/profile';
import { microphone, ServerRecognition, serverHears } from './microphone';

export type Results = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
/* The browser speech API is not in TypeScript's own types. */
export interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  /** Newer browsers can listen to a microphone they are given; older ones ignore it and open their own. */
  start(track?: MediaStreamTrack): void;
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
 * Throws what the browser says when the visitor doesn't allow the microphone. `rather`: our own ears, when there is a choice.
 */
export async function prepareToListen(rather = false): Promise<boolean> {
  const can = !!navigator.mediaDevices?.getUserMedia && 'AudioWorkletNode' in window;
  if (can) microphone.wake();
  ours = can && (gaveUp || rather || !listensWell()) && (await serverHears());
  if (!ours) microphone.close();
  return ours || !!builtIn();
}

/**
 * The microphone during a call, with his own voice from the speakers and the noise of the room taken out. Left to
 * itself, speech recognition hears those as well, and takes them for the visitor.
 */
let mic: MediaStreamTrack | undefined;
let wanted = 0;
/** It has been understood through this microphone, so it works. */
let proven = false;
let silences = 0;
export async function openMic() {
  if (ours) {
    microphone.kept = true;
    await microphone.open();
    return microphone.rest(false);
  }
  const mine = ++wanted;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const [track] = stream.getAudioTracks();
  if (mine !== wanted) return track?.stop(); // hung up or muted meanwhile
  mic?.stop();
  mic = track;
  proven = false;
  silences = 0;
}
/** `resting`: only for a while. Our own ears keep the microphone then, because Safari may ask again before it opens another. */
export function closeMic(resting = false) {
  if (resting && ours) return microphone.rest(true);
  microphone.close();
  wanted++;
  mic?.stop();
  mic = undefined;
}
/** Starts listening, through the clean microphone if there is one. */
export function startHearing(recognition: Recognition) {
  if (mic?.readyState !== 'live') return recognition.start();
  try {
    recognition.start(mic);
  } catch {
    closeMic();
    recognition.start();
  }
}
/** Something was understood, or went wrong. When the clean microphone does not work here, the browser opens its own next time. */
export function hearingWent(how: string) {
  if (!mic || how === 'aborted') return;
  if (how === 'well') proven = true;
  else if (how !== 'no-speech' || (!proven && ++silences > 1)) closeMic();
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

/** Listening failed, and not because of the visitor: somebody else takes over, if there is anybody. */
export async function changeEars(): Promise<void> {
  if (!ours) {
    gaveUp = true;
    await prepareToListen();
  } else if (builtIn()) ours = false;
}

export const NO_SPEECH = 'I cannot hear you in this browser right now. Try again in a minute, or type instead.';
export const BLOCKED = 'The microphone is blocked. Allow it in your browser, or type instead.';
