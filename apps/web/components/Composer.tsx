'use client';
import { useDictation } from '@/lib/use-dictation';
import { useEffect, useRef, useState } from 'react';
import { CallIcon, MicIcon, SendIcon } from './icons';
import { useStage } from './Stage';

/** Type, or tap the microphone to have your words typed for you. Nothing is sent until you press send. */
export function Composer({ onCall }: { onCall?: () => void }) {
  const { type, call } = useStage();
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const before = useRef('');
  const box = useRef<HTMLTextAreaElement>(null);
  const { listening, start, stop } = useDictation({
    onText: (text) => setDraft(`${before.current}${text}`.slice(0, 600)),
    onProblem: setNote,
  });

  useEffect(() => {
    if (call.live) stop();
  }, [call.live, stop]);

  useEffect(() => {
    const element = box.current!;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
    if (listening) element.scrollTop = element.scrollHeight;
  }, [draft, listening]);

  const toggle = () => {
    setNote('');
    if (listening) {
      stop();
      box.current?.focus();
      return;
    }
    before.current = draft.trim() ? `${draft.trim()} ` : '';
    start();
  };

  const send = () => {
    if (!draft.trim()) return;
    stop();
    setNote('');
    setDraft('');
    type(draft);
  };

  return (
    <div className="composer" data-listening={listening}>
      <form className="bar glass" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <button type="button" className="mic" aria-label="Speak instead of typing" aria-pressed={listening} onClick={toggle}><MicIcon /></button>
        {!call.live && (
          <button type="button" className="call" aria-label="Call Dinesh's AI" title="Call" onClick={() => { onCall?.(); void call.start(); }}><CallIcon /></button>
        )}
        <textarea ref={box} rows={1} value={draft} maxLength={600} aria-label="Your message" placeholder={listening ? 'Listening...' : 'Type a message'}
          onChange={(event) => { if (listening) stop(); setDraft(event.target.value); }}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
        <button className="send" aria-label="Send" disabled={!draft.trim()}><SendIcon /></button>
      </form>
      <p className="note" role="status">{note || call.problem || (listening ? 'I am typing what you say. Press send when you are ready.' : '')}</p>
    </div>
  );
}
