'use client';
import { lineKey, viewable } from '@portfolio/profile';
import { lately, pointedAt } from './at-hand';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, askQuestion, loadInterview, startInterview, type Line, type Message } from './conversation-api';

const KEY = 'interview-id';
const remember = (id: string | null) => {
  try {
    if (id) sessionStorage.setItem(KEY, id);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* private mode: the conversation just won't survive a reload */
  }
};
const recall = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** What is open on the visitor's screen. Read from the address, and only passed on when it is a real one. */
const viewing = (question: string) => {
  const query = new URLSearchParams(window.location.search);
  const id = (lately.opening !== query.get('project') && lately.opening) || (query.get('project') ?? query.get('see') ?? pointedAt(question));
  return viewable.find((known) => known === id);
};

/** What he said while showing the visitor around. It is not in the chat, but he should not say it twice either. */
export const heard: string[] = [];

type OnAnswer = (answer: string, finished: boolean, line?: Line) => void;

/** The conversation, shared by chat and calls. Restores it after a reload and lets a new question interrupt an answer. */
export function useConversation() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [thinking, setThinking] = useState(false);
  const id = useRef<string | null>(null);
  const current = useRef<AbortController | null>(null);

  useEffect(() => {
    const saved = recall();
    id.current = saved;
    if (saved) {
      loadInterview(saved)
        .then((earlier) => id.current === saved && setMessages((now) => (now.length ? now : earlier)))
        .catch((error) => {
          if (error instanceof ApiError && error.status === 404 && id.current === saved) remember((id.current = null));
        });
    }
    return () => current.current?.abort();
  }, []);

  const interrupt = useCallback(() => {
    current.current?.abort();
    current.current = null;
    setThinking(false);
    // An answer cut off before its first word leaves no empty bubble behind.
    setMessages((all) => (all.at(-1)?.role === 'assistant' && !all.at(-1)!.content ? all.slice(0, -1) : all));
  }, []);

  const ask = useCallback(
    async (question: string, onAnswer?: OnAnswer, spoken = false) => {
      const text = question.trim();
      if (!text) return;
      interrupt();
      const last = lately.said && lineKey(lately.said);
      lately.said = undefined;
      const abort = (current.current = new AbortController());
      const show = (content: string) =>
        setMessages((all) => (abort.signal.aborted ? all : [...all.slice(0, -1), { role: 'assistant', content }]));

      setMessages((all) => {
        // They were not finished yet: the whole sentence takes the place of its beginning.
        const before = all.at(-1);
        const kept = before?.role === 'user' && text.startsWith(before.content) ? all.slice(0, -1) : all;
        return [...kept, { role: 'user', content: text }, { role: 'assistant', content: '' }];
      });
      setThinking(true);
      const send = async () => {
        if (!id.current) remember((id.current = await startInterview()));
        return askQuestion(id.current!, text, abort.signal, (answer, line) => {
          if (abort.signal.aborted) return;
          setThinking(false);
          show(answer);
          onAnswer?.(answer, false, line);
        }, { spoken, viewing: viewing(text), heard: heard.slice(-60).map(lineKey).filter((key) => key !== undefined), last });
      };
      try {
        const answer = await send().catch((error) => {
          if (!(error instanceof ApiError && error.status === 404)) throw error;
          id.current = null; // the saved conversation has expired: start a fresh one
          return send();
        });
        if (!abort.signal.aborted) onAnswer?.(answer, true);
      } catch (error) {
        if (abort.signal.aborted) return;
        const message = error instanceof TypeError ? 'I lost the connection for a moment. Please ask me again.' : (error as Error).message;
        show(message);
        onAnswer?.(message, true);
      } finally {
        if (!abort.signal.aborted) setThinking(false);
      }
    },
    [interrupt],
  );

  const reset = useCallback(() => {
    interrupt();
    heard.length = 0;
    remember((id.current = null));
    setMessages([]);
  }, [interrupt]);

  return { messages, thinking, ask, interrupt, reset };
}
