'use client';
import { useState, type RefObject } from 'react';
import { calm } from '@/lib/calm';
import { LeftIcon, RightIcon } from './icons';

/** A few on a page while there are few, more once there are many. */
const sizeFor = (count: number) => (count > 24 ? 12 : count > 12 ? 6 : count > 4 ? 4 : 2);

/** One page of a list, with `least` or more on it. `turn` goes to another one and brings its first card into view. */
export function usePages<T>(list: T[], top: RefObject<HTMLElement | null>, least = 2) {
  const size = Math.max(least, sizeFor(list.length));
  const pages = Math.max(1, Math.ceil(list.length / size));
  const [wanted, setPage] = useState(1);
  const page = Math.min(wanted, pages);
  const turn = (to: number) => {
    setPage(to);
    top.current?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  };
  return { page, pages, shown: list.slice((page - 1) * size, page * size), turn, reset: () => setPage(1) };
}

export function Pager({ page, pages, turn, label }: { page: number; pages: number; turn: (to: number) => void; label: string }) {
  if (pages < 2) return null;
  return (
    <nav className="pager glass" aria-label={label}>
      <button type="button" className="round" aria-label="Previous page" disabled={page === 1} onClick={() => turn(page - 1)}><LeftIcon /></button>
      {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) < 3).map((n, i, all) => (
        <span key={n} data-gap={i > 0 && n - all[i - 1] > 1}><button type="button" aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onClick={() => turn(n)}>{n}</button></span>
      ))}
      <button type="button" className="round" aria-label="Next page" disabled={page === pages} onClick={() => turn(page + 1)}><RightIcon /></button>
    </nav>
  );
}
