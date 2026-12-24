'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/* The browser speech API is not in TypeScript's own types. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

interface Handlers {
  onPartial(text: string): void;
  /** The visitor stopped talking. Empty when nothing was heard. */
  onDone(text: string): void;
  onProblem(message: string): void;
}

export function useMicrophone(handlers: Handlers) {
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  const cancel = useCallback(() => {
    const recognition = active.current;
    active.current = null;
    setListening(false);
    recognition?.abort();
  }, []);
  useEffect(() => cancel, [cancel]);

  const toggle = useCallback(() => {
    if (active.current) return active.current.stop(); // onend sends what was heard
    const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as SpeechWindow;
    const Recognizer = SpeechRecognition ?? webkitSpeechRecognition;
    if (!Recognizer) return latest.current.onProblem('The microphone does not work in this browser. Type your question instead.');

    const recognition = new Recognizer();
    let heard = '';
    let failed = false;
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.onresult = ({ results }) => {
      if (active.current !== recognition) return;
      heard = Array.from(results, (r) => r[0].transcript).join('').trim();
      latest.current.onPartial(heard);
    };
    recognition.onerror = ({ error }) => {
      if (active.current !== recognition || error === 'no-speech') return;
      failed = true;
      latest.current.onProblem(
        error === 'not-allowed'
          ? 'The microphone is blocked. Allow it in your browser, or type your question.'
          : 'I could not hear you. Tap the microphone to try again.',
      );
    };
    recognition.onend = () => {
      if (active.current !== recognition) return;
      active.current = null;
      setListening(false);
      if (!failed) latest.current.onDone(heard);
    };
    active.current = recognition;
    setListening(true);
    recognition.start();
  }, []);

  return { listening, toggle, cancel };
}
