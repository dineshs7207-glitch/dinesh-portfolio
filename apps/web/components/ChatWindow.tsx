'use client';
import type { Message } from '@/lib/interview-api';
import { person } from '@portfolio/profile';
import { useEffect, useRef } from 'react';

export function ChatWindow({ messages, onReset }: { messages: Message[]; onReset: () => void }) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = messages.length ? log.current.scrollHeight : 0;
  }, [messages]);

  return (
    <div className="chat glass">
      <header>
        <span>Interview</span>
        {messages.length > 0 && <button type="button" onClick={onReset}>Start over</button>}
      </header>
      <div id="log" ref={log} role="log" aria-label="Conversation" tabIndex={0}>
        <p className="a">{person.greeting}</p>
        {messages.map((message, i) => (
          <p key={i} className={message.role === 'user' ? 'q' : 'a'}>{message.content || '...'}</p>
        ))}
      </div>
    </div>
  );
}
