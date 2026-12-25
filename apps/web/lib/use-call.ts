'use client';
import { againGreetings, answerIdOf, callGreeting, interruption, moodOf, partsOf } from '@portfolio/profile';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ANTICS, face, PAUSED } from './face';
import { fresh, inTurn } from './fresh';
import { player } from './player';
import { BLOCKED, createRecognition, NO_SPEECH, transcript, type Recognition } from './recognition';

export type CallStatus = 'idle' | 'calling' | 'listening' | 'thinking' | 'speaking' | 'paused' | 'ended';

export interface Caption {
  who: 'you' | 'dinesh';
  text: string;
}

/** Called as an answer begins and once it has been said, so that the page can follow the conversation. */
type Guide = (answer: string, question: string, moment: 'begins' | 'said') => void;
type Ask = (question: string, onAnswer: (answer: string, finished: boolean) => void, spoken: boolean) => Promise<void>;

/** He says who he is on the first call after the page has loaded, and never again. */
let introduced = false;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Seconds of silence before he starts fooling about, does it again, and pauses the call. */
const QUIET = { first: 6, second: 13, pause: 20 };
/** Long enough to read a line he can't be heard saying. */
const reading = (text: string) => 1500 + text.length * 45;
/** Only a computer can listen while it plays his voice: phones give the sound to one or the other. */
const canOverhear = () => matchMedia('(pointer: fine)').matches;

class CallProblem extends Error {}

/** Shows the browser's permission question while it rings, then lets go of the microphone again. */
async function allowMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
  } catch (error) {
    throw new CallProblem((error as Error).name === 'NotFoundError' ? 'I could not find a microphone. You can type instead.' : BLOCKED);
  }
}

/** A spoken conversation: listen, think, answer aloud, listen again, until the visitor hangs up. */
export function useCall(ask: Ask, interrupt: () => void, guide: Guide, obey: (text: string) => boolean, nextStop: () => string | undefined, rest: () => void) {
  const [status, setStatus] = useState<CallStatus>('idle');
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [problem, setProblem] = useState('');
  const run = useRef(0);
  const mute = useRef(false);
  const ear = useRef<Recognition | null>(null);
  const paused = useRef(false);
  const heardAt = useRef(0);
  /** Cuts off what he is saying. */
  const cut = useRef<(() => void) | null>(null);
  const [lasted, setLasted] = useState(0);
  const since = useRef(0);

  const hangUp = useCallback((next: 'idle' | 'ended') => {
    run.current++;
    paused.current = false;
    face.clear();
    player.stop();
    ear.current?.abort();
    ear.current = null;
    cut.current?.();
    if (next === 'ended') setLasted(since.current ? Math.round((Date.now() - since.current) / 1000) : 0);
    since.current = 0;
    setStatus(next);
    setCaption(null);
  }, []);
  useEffect(() => () => hangUp('idle'), [hangUp]);

  /** One turn of listening. Resolves with '' when nothing was said. */
  const listen = useCallback(
    () =>
      new Promise<string>((resolve, reject) => {
        const recognition = createRecognition(false)!;
        let heard = '';
        recognition.onresult = ({ results }) => {
          if (ear.current !== recognition) return;
          heard = transcript(results);
          if (!heard) return;
          heardAt.current = Date.now();
          if (face.now?.act === 'snack') void face.show('shock', 900); // caught with the cookie
          else face.clear();
          setCaption({ who: 'you', text: heard });
        };
        recognition.onerror = ({ error }) => {
          if (error === 'not-allowed') reject(new CallProblem(BLOCKED));
          else if (error !== 'no-speech' && error !== 'aborted') reject(new Error(error));
        };
        recognition.onend = () => resolve(ear.current === recognition ? heard : '');
        ear.current = recognition;
        recognition.start();
      }),
    [],
  );

  /** The visitor has gone quiet. He tries to get their attention, then pauses so the microphone isn't left on. */
  useEffect(() => {
    if (status !== 'listening') return;
    heardAt.current = Date.now();
    let done = 0;
    const timer = setInterval(() => {
      if (document.querySelector('.telling')) heardAt.current = Date.now(); // they are watching him show something
      const quiet = (Date.now() - heardAt.current) / 1000;
      if (quiet < QUIET.first) return void (done = 0);
      if (quiet >= QUIET.pause) {
        paused.current = true;
        const recognition = ear.current;
        ear.current = null;
        recognition?.abort();
        face.clear();
        setStatus('paused');
        setCaption({ who: 'dinesh', text: fresh('paused', PAUSED) });
      } else if (done === 0 || (done === 1 && quiet >= QUIET.second)) {
        done++;
        const { act, line } = fresh('antics', ANTICS);
        void face.show(act, 5200);
        setCaption({ who: 'dinesh', text: line });
      }
    }, 250);
    return () => clearInterval(timer);
  }, [status]);

  const back = useRef(false);
  const resume = useCallback(() => {
    setCaption(null);
    paused.current = false; // the conversation below is still waiting
    back.current = true;
  }, []);

  const start = useCallback(async () => {
    setProblem('');
    if (!createRecognition(false)) return setProblem(NO_SPEECH);
    hangUp('idle');
    interrupt();
    const id = run.current;
    const live = () => id === run.current;
    player.unlock();
    mute.current = false;
    setMuted(false);
    setStatus('calling');
    /**
     * He speaks on film only, so his voice always comes with his face. Anything else is shown to read.
     * Resolves with what the visitor said if they talked over him, and then he has stopped.
     */
    const say = async (text: string, question = ''): Promise<string> => {
      let over = '';
      let stopped = false;
      let done: () => void = () => undefined;
      const interrupted = new Promise<void>((resolve) => (done = resolve));
      cut.current = () => {
        stopped = true;
        player.stop();
        done();
      };
      let settle: ReturnType<typeof setTimeout>;
      let heardAll: () => void = () => undefined;
      const overhear = () => {
        if (mute.current || stopped || !live() || !canOverhear()) return;
        const recognition = createRecognition(true)!;
        ear.current = recognition;
        recognition.onresult = ({ results }) => {
          if (ear.current !== recognition || !live()) return;
          const words = interruption(transcript(results), text);
          if (!words) return;
          over = words;
          setCaption({ who: 'you', text: words });
          setStatus('listening');
          cut.current?.();
          clearTimeout(settle);
          settle = setTimeout(() => heardAll(), 1100); // they have finished
        };
        recognition.onend = () => {
          if (over) heardAll();
          else if (ear.current === recognition) setTimeout(overhear, 300); // browsers give up after a while
        };
        try {
          recognition.start();
        } catch {
          /* still letting go of the last one: he can be stopped with the button */
        }
      };

      let begun = false;
      const begin = () => {
        if (!live()) return;
        setStatus('speaking');
        if (!begun) {
          guide(text, question, 'begins');
          overhear();
        }
        begun = true;
      };
      for (const part of partsOf(text)) {
        if (stopped || !live()) break;
        const onSentence = (sentence: string) => live() && !stopped && setCaption({ who: 'dinesh', text: sentence });
        if (part.film && (await player.say(part, { sound: true, onStart: begin, onSentence }))) continue;
        if (stopped || !live()) break;
        begin();
        onSentence(part.text);
        await Promise.race([pause(reading(part.text)), interrupted]);
      }
      if (over && live()) await new Promise<void>((resolve) => (heardAll = resolve, settle = setTimeout(resolve, 1100)));
      cut.current = null;
      const listening = ear.current;
      ear.current = null;
      listening?.abort();
      if (live()) guide(text, question, 'said');
      return over;
    };
    try {
      await Promise.all([allowMicrophone(), pause(1600)]);
      if (!live()) return;
      setStartedAt((since.current = Date.now()));
      let next = await say(introduced ? inTurn('again', againGreetings) : callGreeting);
      introduced = true;

      let failures = 0;
      while (live()) {
        if (paused.current) {
          await pause(150);
          continue;
        }
        if (back.current) {
          back.current = false;
          next = await say(inTurn('again', againGreetings));
          continue;
        }
        // Showing the visitor around, he goes on by himself until somebody says something.
        const stop = !next && nextStop();
        if (stop) {
          await pause(500);
          if (!live()) return;
          next = await say(stop);
          continue;
        }
        setStatus('listening');
        if (mute.current && !next) {
          await pause(150);
          continue;
        }
        let question = next;
        next = '';
        try {
          question ||= await listen();
          failures = 0;
        } catch (error) {
          if (error instanceof CallProblem || ++failures === 3) throw error;
        }
        if (!live()) return;
        if (!question) {
          await pause(250);
          continue;
        }
        if (obey(question)) {
          await pause(900);
          continue;
        }
        setStatus('thinking');
        let reply = '';
        const mood = moodOf(question);
        await Promise.all([ask(question, (answer) => (reply = answer), true), mood && face.show(mood)]);
        if (live() && !mood && answerIdOf(reply) === 'fallback') await face.show('shrug');
        if (live() && reply) next = await say(reply, question);
      }
    } catch (error) {
      if (!live()) return;
      setProblem(error instanceof CallProblem ? error.message : 'The call dropped because I could not hear you. Try again, or type instead.');
      hangUp('idle');
    }
  }, [ask, guide, hangUp, interrupt, listen, nextStop, obey]);

  const toggleMute = useCallback(() => {
    mute.current = !mute.current;
    setMuted(mute.current);
    if (!mute.current) return;
    const recognition = ear.current;
    ear.current = null; // drops anything half said
    recognition?.abort();
  }, []);

  /** Stops the spoken answer so the visitor can talk. */
  const jumpIn = useCallback(() => {
    interrupt();
    rest();
    cut.current?.();
    player.stop();
  }, [interrupt, rest]);

  const live = status !== 'idle' && status !== 'ended';
  return { status, live, muted, caption, startedAt, problem, lasted, start, end: () => (rest(), hangUp('ended')), dismiss: () => hangUp('idle'), toggleMute, jumpIn, resume };
}
