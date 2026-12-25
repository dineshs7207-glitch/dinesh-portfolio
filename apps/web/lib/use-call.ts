'use client';
import { answerIdOf, callGreeting, moodOf } from '@portfolio/profile';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ANTICS, face } from './face';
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

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Seconds of silence before he starts fooling about, does it again, and pauses the call. */
const QUIET = { first: 6, second: 13, pause: 20 };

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
export function useCall(ask: Ask, interrupt: () => void, guide: Guide, obey: (text: string) => boolean) {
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
  const antic = useRef(0);

  const hangUp = useCallback((next: 'idle' | 'ended') => {
    run.current++;
    paused.current = false;
    face.clear();
    player.stop();
    ear.current?.abort();
    ear.current = null;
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
      const quiet = (Date.now() - heardAt.current) / 1000;
      if (quiet < QUIET.first) return void (done = 0);
      if (quiet >= QUIET.pause) {
        paused.current = true;
        const recognition = ear.current;
        ear.current = null;
        recognition?.abort();
        face.clear();
        setStatus('paused');
        setCaption({ who: 'dinesh', text: 'It went quiet, so I paused the call. Carry on whenever you like.' });
      } else if (done === 0 || (done === 1 && quiet >= QUIET.second)) {
        done++;
        const { act, line } = ANTICS[antic.current++ % ANTICS.length];
        void face.show(act, 5200);
        setCaption({ who: 'dinesh', text: line });
      }
    }, 250);
    return () => clearInterval(timer);
  }, [status]);

  const resume = useCallback(() => {
    setCaption(null);
    paused.current = false; // the conversation below is still waiting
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
    /** He speaks on film only, so his voice always comes with his face. Anything else is shown to read. */
    const say = async (text: string, question = '') => {
      const filmed = await player.play(text, {
        sound: true,
        onStart: () => {
          if (!live()) return;
          setStatus('speaking');
          guide(text, question, 'begins');
        },
        onSentence: (sentence) => live() && setCaption({ who: 'dinesh', text: sentence }),
      });
      if (!live()) return;
      if (filmed) return guide(text, question, 'said');
      guide(text, question, 'begins');
      setCaption({ who: 'dinesh', text });
      await pause(1500 + text.length * 45);
      if (live()) guide(text, question, 'said');
    };
    try {
      await Promise.all([allowMicrophone(), pause(1600)]);
      if (!live()) return;
      setStartedAt(Date.now());
      await say(callGreeting);

      let failures = 0;
      while (live()) {
        if (paused.current) {
          await pause(150);
          continue;
        }
        setStatus('listening');
        if (mute.current) {
          await pause(150);
          continue;
        }
        let question = '';
        try {
          question = await listen();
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
        if (live() && reply) await say(reply, question);
      }
    } catch (error) {
      if (!live()) return;
      setProblem(error instanceof CallProblem ? error.message : 'The call dropped because I could not hear you. Try again, or type instead.');
      hangUp('idle');
    }
  }, [ask, guide, hangUp, interrupt, listen, obey]);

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
    player.stop();
  }, [interrupt]);

  const live = status !== 'idle' && status !== 'ended';
  return { status, live, muted, caption, startedAt, problem, start, end: () => hangUp('ended'), dismiss: () => hangUp('idle'), toggleMute, jumpIn, resume };
}
