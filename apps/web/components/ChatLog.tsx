'use client';
import { answerAbout, answerIdOf, person, placeFor, projects } from '@portfolio/profile';
import { useEffect, useRef } from 'react';
import { centre, useStage } from './Stage';

/** Where the last answer can be seen on the site. */
function SeeIt({ answer, question }: { answer: string; question?: string }) {
  const { visit } = useStage();
  const about = projects.find((project) => answer.startsWith(project.about[0])); // a project told in full
  const place = placeFor(about ? answerAbout(about.id) : answerIdOf(answer), question);
  return place && <button type="button" className="text see" onClick={(event) => visit(place, centre(event))}>{place.label}</button>;
}

/** Messages stay at the bottom; older ones fade out towards the top. */
export function ChatLog() {
  const { messages } = useStage().conversation;
  const last = messages.at(-1);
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
      {last?.role === 'assistant' && <SeeIt answer={last.content} question={messages.at(-2)?.content} />}
    </div>
  );
}
