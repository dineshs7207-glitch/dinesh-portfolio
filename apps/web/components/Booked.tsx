'use client';
import { useEffect, useRef, type CSSProperties } from 'react';
import { clockOf, type Booked as Booking } from '@/lib/booking';
import { OpenIcon } from './icons';

const LEAVES = 4;
const SPARKS = 34;

function Leaf({ day, className, at = 0 }: { day: Date; className: string; at?: number }) {
  return (
    <div className={className} style={{ '--i': at } as CSSProperties}>
      <span>{day.toLocaleDateString('en-US', { month: 'long' })}</span>
      <b>{day.getDate()}</b>
      <small>{day.toLocaleDateString('en-US', { weekday: 'long' })}</small>
    </div>
  );
}

/** The calendar turns its leaves until the day of the meeting, and a stamp of light lands on it. */
export function Booked({ booking, name, email, onClose }: { booking: Booking; name: string; email: string; onClose: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  const start = new Date(booking.start);
  const end = new Date(start.getTime() + booking.minutes * 60_000);
  const leaves = Array.from({ length: LEAVES }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() - LEAVES + i));
  return (
    <div className="booked">
      <div className="almanac" aria-hidden="true">
        <Leaf className="leaf" day={start} />
        {leaves.map((day, i) => <Leaf key={i} className="leaf turning" day={day} at={i} />)}
        <i className="halo" />
        <svg className="stamp" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" /><path pathLength="1" d="m20 33 8.500 8.500L45 24.500" /></svg>
        {Array.from({ length: SPARKS }, (_, i) => <i key={i} className="spark" style={{ '--turn': `${(i * 360) / SPARKS + (i % 3) * 7}deg`, '--far': `${130 + ((i * 53) % 150)}px`, '--size': `${11 + ((i * 5) % 13)}px`, '--wait': `${(i % 5) * 45}ms`, '--tint': ['#f0b440', '#4a5fae', '#ffd98a', '#8fa6f0', '#17213f'][i % 5] } as CSSProperties} />)}
      </div>
      <h2 ref={title} tabIndex={-1}>You&apos;re booked, {name.trim().split(/\s+/)[0]}</h2>
      <p className="when"><span>{start.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })},</span> <span>{clockOf(start)} to {clockOf(end)}</span></p>
      <p>The invitation with the video link is on its way to <b>{email}</b>. See you then.</p>
      <div className="row">
        <button type="button" className="btn dark" onClick={onClose}>Done</button>
        {booking.meet && <a className="btn" href={booking.meet} target="_blank" rel="noreferrer">Video link <OpenIcon /></a>}
      </div>
    </div>
  );
}
