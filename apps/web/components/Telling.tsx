'use client';
import { person } from '@portfolio/profile';
import Image from 'next/image';
import { RightIcon, StopIcon } from './icons';

/** What he is saying while he shows something, for a visitor who is reading rather than calling. */
export function Telling({ text, at, of, onNext, onEnd }: { text: string; at: number; of: number; onNext?: () => void; onEnd: () => void }) {
  return (
    <div className={`telling${onNext ? ' walking' : ''}`} role="status">
      <Image src="/face.jpg" alt="" width={44} height={44} />
      <p><b>{person.name}, {onNext ? `${at} of ${of}` : `step ${at} of ${of}`}</b><span key={at}>{text}</span></p>
      {onNext && <button type="button" className="round" aria-label="Go on to the next one" onClick={onNext}><RightIcon /></button>}
      <button type="button" className="round" aria-label="Stop showing me" onClick={onEnd}><StopIcon /></button>
    </div>
  );
}
