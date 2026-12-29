'use client';
import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { person } from '@portfolio/profile';
import { bookingFrame } from '@/lib/booking';
import { CalendarIcon, CallIcon, DownloadIcon } from './icons';
import { centre, useStage } from './Stage';

const newTab = (event: MouseEvent) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** A link to another page of the site, which melts into the next one. */
export function GoLink({ href, className, label, children }: { href: string; className: string; label?: string; children: ReactNode }) {
  const { go } = useStage();
  return (
    <Link href={href} className={className} aria-label={label} onClick={(event) => {
      if (newTab(event)) return;
      event.preventDefault();
      void go(href);
    }}>
      {children}
    </Link>
  );
}

export function AskButton({ className, question, children }: { className: string; question?: string; children: ReactNode }) {
  const { openAsk } = useStage();
  return <button type="button" className={className} onClick={(event) => openAsk(centre(event), question)}>{children}</button>;
}

/** Rings him straight away. The call opens in its small window, so the page stays where it is. */
export function CallButton() {
  const { call } = useStage();
  return !call.live && (
    <button type="button" className="round call-now" aria-label="Call me now" title="Call me now" onClick={() => void call.start()}><CallIcon /></button>
  );
}

/** Opens his booking page over this one. Without JavaScript, or for a page that can't be shown here, it is a plain link. */
export function BookButton() {
  const { openBooking } = useStage();
  return person.booking && (
    <a className="btn dark" href={person.booking} target="_blank" rel="noreferrer" onClick={(event) => {
      if (newTab(event) || !bookingFrame(person.booking)) return;
      event.preventDefault();
      openBooking(centre(event));
    }}>
      Book a meeting <CalendarIcon />
    </a>
  );
}

/** Still a plain link to the file until JavaScript has loaded. */
export function ResumeButton() {
  const { openResume } = useStage();
  return (
    <a className="btn" href="/resume.pdf" onClick={(event) => {
      if (newTab(event)) return;
      event.preventDefault();
      openResume(centre(event));
    }}>
      Download resume <DownloadIcon />
    </a>
  );
}
