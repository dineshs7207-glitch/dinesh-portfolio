'use client';
import { person } from '@portfolio/profile';
import { bookingFrame } from '@/lib/booking';
import { CloseIcon, OpenIcon } from './icons';
import { Layer } from './Layer';
import type { Point } from './Stage';

/** His Google Calendar booking page, without leaving the site. Google takes the booking and puts it in his calendar. */
export function BookingDialog({ open, from, onClose }: { open: boolean; from?: Point; onClose: () => void }) {
  return (
    <Layer open={open} from={from} onClose={onClose} label="Book a meeting" className="booking">
      <header>
        <h2>Book a meeting</h2>
        <a className="round" href={person.booking} target="_blank" rel="noreferrer" aria-label="Open the booking page in a new tab" title="Open in a new tab"><OpenIcon /></a>
        <button type="button" className="round" aria-label="Close booking" onClick={onClose}><CloseIcon /></button>
      </header>
      <div className="booking-page">
        <p>Opening the calendar. If nothing shows, use the arrow above to open it in a new tab.</p>
        <iframe src={bookingFrame(person.booking)} title="Pick a time to meet" onLoad={({ currentTarget }) => (currentTarget.style.background = '#fff')} />
      </div>
    </Layer>
  );
}
