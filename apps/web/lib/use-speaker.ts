'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Voices to use when the visitor's device has them, best first. Any English voice is the fallback. */
const PREFERRED = [/Prabhat/i, /Rishi/i, /Ravi/i, /Andrew/i, /Guy/i, /Daniel/i];

function pickVoice() {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  for (const name of PREFERRED) {
    const match = voices.find((v) => name.test(v.name));
    if (match) return match;
  }
  return voices.find((v) => v.default) ?? voices[0] ?? null;
}

/** Reads an answer aloud, sentence by sentence, while it is still arriving. */
export function useSpeaker() {
  const [on, setOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const said = useRef(0);
  const run = useRef(0);
  const enabled = useRef(true);

  const stop = useCallback(() => {
    run.current++;
    said.current = 0;
    setSpeaking(false);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if ('speechSynthesis' in window) speechSynthesis.getVoices(); // starts loading the list
    return stop;
  }, [stop]);

  const feed = useCallback((answer: string, finished: boolean) => {
    if (!enabled.current || !('speechSynthesis' in window)) return;
    const rest = answer.slice(said.current);
    const ready = finished ? rest : (rest.match(/^[\s\S]*[.!?](?=\s)/)?.[0] ?? '');
    if (!ready.trim()) return;
    said.current += ready.length;
    const id = run.current;
    for (const sentence of ready.match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/g) ?? []) {
      if (!sentence.trim()) continue;
      const utterance = new SpeechSynthesisUtterance(sentence.trim());
      utterance.voice = pickVoice();
      utterance.lang = utterance.voice?.lang ?? 'en-US';
      utterance.onstart = () => id === run.current && setSpeaking(true);
      utterance.onend = utterance.onerror = () => {
        if (id === run.current && !speechSynthesis.pending) setSpeaking(false);
      };
      speechSynthesis.speak(utterance);
    }
  }, []);

  const toggle = useCallback(() => {
    enabled.current = !enabled.current;
    setOn(enabled.current);
    if (!enabled.current) stop();
  }, [stop]);

  return { on, speaking, feed, stop, toggle };
}
