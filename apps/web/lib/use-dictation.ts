'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BLOCKED, createRecognition, NO_SPEECH, prepareToListen, transcript, type Recognition } from './recognition';

interface Handlers {
  /** Everything heard since the microphone was turned on. */
  onText(text: string): void;
  onProblem(message: string): void;
}

/** Turns speech into text in a box. It never sends anything: the visitor does that. */
export function useDictation(handlers: Handlers) {
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  const turn = useRef(0);
  const stop = useCallback(() => {
    turn.current++;
    const recognition = active.current;
    active.current = null;
    setListening(false);
    recognition?.abort();
  }, []);
  useEffect(() => stop, [stop]);

  const start = useCallback(async () => {
    const mine = ++turn.current;
    setListening(true);
    await prepareToListen();
    if (mine !== turn.current) return; // turned off again meanwhile
    const recognition = createRecognition(true);
    if (!recognition) {
      setListening(false);
      return latest.current.onProblem(NO_SPEECH);
    }
    recognition.onresult = ({ results }) => {
      if (active.current === recognition) latest.current.onText(transcript(results));
    };
    recognition.onerror = ({ error }) => {
      if (active.current !== recognition || error === 'no-speech' || error === 'aborted') return;
      latest.current.onProblem(error === 'not-allowed' ? BLOCKED : 'I could not hear you. Tap the microphone to try again.');
    };
    recognition.onend = () => {
      if (active.current !== recognition) return;
      active.current = null;
      setListening(false);
    };
    active.current = recognition;
    recognition.start();
  }, []);

  return { listening, start, stop };
}
