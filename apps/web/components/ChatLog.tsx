'use client';
import { person } from '@portfolio/profile';
import { useEffect, useRef } from 'react';
import { useStage } from './Stage';

/** Messages stay at the bottom; older ones fade out towards the top. */
export function ChatLog() {
  const { messages } = useStage().conversation;
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);

  return (
    <div className="log" ref={log} role="log" aria-label="Conversation" tabIndex={0}>
      <p className="a">{person.greeting}</p>
      {messages.map((message, i) => (
        <p key={i} className={message.role === 'user' ? 'q' : 'a'}>{message.content || <span className="dots" aria-label="Typing"><i /><i /><i /></span>}</p>
      ))}
    </div>
  );
}
