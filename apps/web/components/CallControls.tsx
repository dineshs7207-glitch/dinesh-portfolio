'use client';
import type { CallStatus } from '@/lib/use-call';
import { player } from '@/lib/player';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CallIcon, EndCallIcon, MicIcon, MicOffIcon, PauseIcon, PlayIcon, SoundIcon, SoundOffIcon } from './icons';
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

/** An iPhone lets no page set how loud it is, only whether it is heard at all. */
const canSetVolume = () => {
  const sound = new Audio();
  sound.volume = 0.5;
  return sound.volume === 0.5;
};

/** How loud he is. The button opens a slider; it stays open while it is being used. */
function Volume() {
  const volume = useSyncExternalStore(player.subscribe, player.readVolume, () => 1);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(1);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  const flip = () => {
    if (volume) before.current = volume;
    player.setVolume(volume ? 0 : before.current);
  };
  const Icon = volume ? SoundIcon : SoundOffIcon;
  return (
    <div className="volume" ref={box}>
      {open && (
        <div className="slider">
          <button type="button" aria-label={volume ? 'Turn his voice off' : 'Turn his voice on'} onClick={flip}><Icon /></button>
          <input type="range" aria-label="Volume" min={0} max={100} step={5} value={Math.round(volume * 100)} autoFocus onChange={(event) => player.setVolume(Number(event.target.value) / 100)} />
          <output>{Math.round(volume * 100)}</output>
        </div>
      )}
      <button type="button" className="disc" aria-label="Volume" title="Volume" aria-expanded={open} onClick={() => (canSetVolume() ? setOpen(!open) : flip())}><Icon /></button>
    </div>
  );
}

/** Mute, volume, pause and hang up, the whole call long. */
export function CallButtons() {
  const { status, muted, toggleMute, jumpIn, end, start, hold, resume } = useStage().call;
  if (status === 'ended') {
    return <button type="button" className="disc answer wide" onClick={() => void start()}><CallIcon /> Call again</button>;
  }
  const hang = <button type="button" className="disc hang" aria-label="End call" title="End call" onClick={end}><EndCallIcon /></button>;
  if (status === 'calling') return hang;
  if (status === 'paused') return <><button type="button" className="disc answer" aria-label="Carry on" title="Carry on" onClick={resume}><PlayIcon /></button>{hang}</>;
  return (
    <>
      {status === 'speaking' && <button type="button" className="disc wide jump" onClick={jumpIn}>Jump in</button>}
      <button type="button" className="disc" aria-label={muted ? 'Unmute' : 'Mute'} title={muted ? 'Unmute' : 'Mute'} aria-pressed={muted} onClick={toggleMute}>{muted ? <MicOffIcon /> : <MicIcon />}</button>
      <Volume />
      <button type="button" className="disc" aria-label="Pause the call" title="Pause the call" onClick={hold}><PauseIcon /></button>
      {hang}
    </>
  );
}
