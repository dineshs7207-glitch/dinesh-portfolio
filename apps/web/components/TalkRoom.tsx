'use client';
import { person } from '@portfolio/profile';
import { useEffect, useState } from 'react';
import { GoLink, ResumeButton } from './actions';
import { Avatar, HearButton, type Mode } from './Avatar';
import { CallButtons, CallCaption, callMode, CallState } from './CallControls';
import { ChatLog } from './ChatLog';
import { Chips } from './Chips';
import { Composer } from './Composer';
import { OpenIcon } from './icons';
import { useStage } from './Stage';

/** True once nothing has been said for a while, so the chat can step back. */
function useIdle(signal: unknown, busy: boolean) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    setIdle(false);
    if (busy) return;
    const timer = setTimeout(() => setIdle(true), 14_000);
    return () => clearTimeout(timer);
  }, [signal, busy]);
  return idle;
}

export function TalkRoom() {
  const { conversation, call } = useStage();
  const { messages, thinking, reset } = conversation;
  const idle = useIdle(messages, thinking);
  const mode: Mode = call.live ? callMode(call.status) : thinking ? 'thinking' : 'ready';

  const { status, dismiss } = call;
  useEffect(() => {
    if (status === 'ended') dismiss();
  }); // the full screen needs no "call ended" window

  return (
    <main id="room" data-mode={mode} data-call={call.live}>
      <Avatar />

      <div className="who glass">
        <h1>{person.name}</h1>
        <p>{person.role}</p>
        {call.live ? <CallState /> : <div className="state"><i /><span role="status">{thinking ? 'Typing' : 'Ready to talk'}</span></div>}
      </div>

      {call.live ? (
        <div className="oncall">
          <CallCaption />
          <div className="discs"><CallButtons /></div>
        </div>
      ) : (
        <>
          <div className="chat" data-idle={idle}>
            <ChatLog />
            {messages.length > 0 && <button type="button" className="text" onClick={reset}>Start over</button>}
          </div>
          <div className="ask">
            <HearButton />
            <Composer />
            <Chips />
          </div>
        </>
      )}

      <nav className="side" aria-label="Portfolio and resume">
        <GoLink className="btn dark" href="/portfolio">View portfolio <OpenIcon /></GoLink>
        <ResumeButton />
      </nav>
    </main>
  );
}
