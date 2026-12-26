import { bestHeard } from '@portfolio/profile';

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
  const mine = ++wanted;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const [track] = stream.getAudioTracks();
  if (mine !== wanted) return track?.stop(); // hung up or muted meanwhile
  mic?.stop();
  mic = track;
  proven = false;
  silences = 0;
}
export function closeMic() {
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
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as SpeechWindow;
  const Recognizer = SpeechRecognition ?? webkitSpeechRecognition;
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

export const NO_SPEECH = 'This browser cannot hear speech. Try Chrome, Edge or Safari, or type instead.';
export const BLOCKED = 'The microphone is blocked. Allow it in your browser, or type instead.';
