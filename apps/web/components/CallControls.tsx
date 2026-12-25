'use client';
import type { CallStatus } from '@/lib/use-call';
import { useEffect, useState } from 'react';
import { CallIcon, EndCallIcon, MicIcon, MicOffIcon } from './icons';
import type { Mode } from './Avatar';
import { useStage } from './Stage';

const LABELS: Record<CallStatus, string> = {
  idle: '', calling: 'Calling...', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking', paused: 'Paused', ended: 'Call ended',
};

export const callMode = (status: CallStatus): Mode =>
  status === 'listening' || status === 'thinking' || status === 'speaking' ? status : 'ready';

/** "Listening" with the length of the call. */
export function CallState() {
  const { status, muted, startedAt } = useStage().call;
  const [seconds, setSeconds] = useState(0);
  const running = status !== 'calling' && status !== 'ended' && status !== 'paused';
  useEffect(() => {
    if (!running) return;
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [running, startedAt]);
  return (
    <div className="state" data-on={running}>
      <i /><span role="status">{status === 'listening' && muted ? 'You are muted' : LABELS[status]}</span>
      {running && <time>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</time>}
    </div>
  );
}

export function CallCaption() {
  const { caption } = useStage().call;
  return caption && <p className="caption" data-who={caption.who}><b>{caption.who === 'you' ? 'You' : 'Dinesh'}</b>{caption.text}</p>;
}

export function CallButtons() {
  const { status, muted, toggleMute, jumpIn, end, start, resume } = useStage().call;
  if (status === 'ended') {
    return <button type="button" className="disc answer" aria-label="Call again" onClick={() => void start()}><CallIcon /></button>;
  }
  if (status === 'paused') {
    return (
      <>
        <button type="button" className="disc answer wide" onClick={resume}>Carry on</button>
        <button type="button" className="disc hang" aria-label="End call" onClick={end}><EndCallIcon /></button>
      </>
    );
  }
  return (
    <>
      <button type="button" className="disc" aria-label="Mute" aria-pressed={muted} onClick={toggleMute}>{muted ? <MicOffIcon /> : <MicIcon />}</button>
      {status === 'speaking' && <button type="button" className="disc wide" onClick={jumpIn}>Jump in</button>}
      <button type="button" className="disc hang" aria-label="End call" onClick={end}><EndCallIcon /></button>
    </>
  );
}
