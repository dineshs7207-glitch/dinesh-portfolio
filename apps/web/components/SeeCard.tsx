'use client';
import type { ReactNode } from 'react';
import { centre, type Point } from './Stage';
import { RightIcon } from './icons';

/** Where the open detail was tapped, so that it can grow out of the card and shrink back into it. */
export const origin: { from?: Point; pushed: boolean } = { pushed: false };

/** A card that opens its detail. The open one is in the address, so it can be shared and the back button closes it. */
export function SeeCard({ id, children }: { id: string; children: ReactNode }) {
  return (
    <button type="button" className="see-card glass" onClick={(event) => {
      origin.from = centre(event);
      origin.pushed = true;
      window.history.pushState(null, '', `/portfolio?see=${id}`);
    }}>
      <span>{children}</span>
      <span className="round go" aria-hidden="true"><RightIcon /></span>
    </button>
  );
}
