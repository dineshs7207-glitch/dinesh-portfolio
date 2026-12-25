'use client';
import { person } from '@portfolio/profile';
import Image from 'next/image';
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

  const { status, dismiss, lasted } = call;
  const ended = status === 'ended';
  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [ended, dismiss]);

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

      {(status === 'calling' || ended) && (
        <div className="ring big" data-ended={ended}>
          <span><Image src="/face.jpg" alt="" width={120} height={120} /></span>
          <b>{person.name}</b>
          {ended && <small role="status">{lasted ? `Call ended, ${Math.floor(lasted / 60)}:${String(lasted % 60).padStart(2, '0')}` : 'Call ended'}</small>}
          {ended && <div className="discs"><CallButtons /></div>}
          {ended && <button type="button" className="text" onClick={dismiss}>Back to the chat</button>}
        </div>
      )}

      <nav className="side" aria-label="Portfolio and resume">
        <GoLink className="btn dark" href="/">View portfolio <OpenIcon /></GoLink>
        <ResumeButton />
      </nav>
    </main>
  );
}
