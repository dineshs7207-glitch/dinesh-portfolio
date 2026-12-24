'use client';
import { person, takesOf } from '@portfolio/profile';
import { useCallback, useEffect, useRef, useState } from 'react';
import { player } from './player';
import { BLOCKED, createRecognition, NO_SPEECH, transcript, type Recognition } from './recognition';
import { Speaker } from './speaker';

export type CallStatus = 'idle' | 'calling' | 'listening' | 'thinking' | 'speaking' | 'ended';

export interface Caption {
  who: 'you' | 'dinesh';
  text: string;
}

type Ask = (question: string, onAnswer: (answer: string, finished: boolean) => void) => Promise<void>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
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
export function useCall(ask: Ask, interrupt: () => void) {
  const [status, setStatus] = useState<CallStatus>('idle');
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [problem, setProblem] = useState('');
  const run = useRef(0);
  const mute = useRef(false);
  const ear = useRef<Recognition | null>(null);
  const speaker = useRef<Speaker | null>(null);

  const hangUp = useCallback((next: 'idle' | 'ended') => {
    run.current++;
    speaker.current?.stop();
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
          if (heard) setCaption({ who: 'you', text: heard });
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

  const start = useCallback(async () => {
    setProblem('');
    if (!createRecognition(false)) return setProblem(NO_SPEECH);
    hangUp('idle');
    interrupt();
    const id = run.current;
    const live = () => id === run.current;
    const voice = (speaker.current ??= new Speaker((sentence) => {
      setStatus('speaking');
      setCaption({ who: 'dinesh', text: sentence });
    }));
    voice.unlock();
    player.unlock();
    mute.current = false;
    setMuted(false);
    setStatus('calling');
    /** On film with his own lips and hands, or with the browser's voice for an answer that has no film. */
    const say = async (text: string) => {
      const filmed = await player.play(text, {
        sound: true,
        onStart: () => live() && setStatus('speaking'),
        onSentence: (sentence) => live() && setCaption({ who: 'dinesh', text: sentence }),
      });
      if (filmed || !live()) return;
      setCaption({ who: 'dinesh', text });
      voice.feed(text, true);
      await voice.quiet();
    };
    try {
      await Promise.all([allowMicrophone(), pause(1600)]);
      if (!live()) return;
      setStartedAt(Date.now());
      await say(person.callGreeting);

      let failures = 0;
      while (live()) {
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
        setStatus('thinking');
        let filmed = '';
        await ask(question, (answer, finished) => {
          if (!live()) return;
          if (takesOf(answer).length) return void (filmed = answer);
          if (!('speechSynthesis' in window)) setCaption({ who: 'dinesh', text: answer });
          voice.feed(answer, finished);
        });
        if (filmed) await say(filmed);
        else await voice.quiet();
      }
    } catch (error) {
      if (!live()) return;
      setProblem(error instanceof CallProblem ? error.message : 'The call dropped because I could not hear you. Try again, or type instead.');
      hangUp('idle');
    }
  }, [ask, hangUp, interrupt, listen]);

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
    speaker.current?.stop();
    player.stop();
  }, [interrupt]);

  const live = status !== 'idle' && status !== 'ended';
  return { status, live, muted, caption, startedAt, problem, start, end: () => hangUp('ended'), dismiss: () => hangUp('idle'), toggleMute, jumpIn };
}
