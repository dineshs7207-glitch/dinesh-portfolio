import type { CSSProperties } from 'react';

/** Five stars filled to the level, with the number beside them. */
export function Rating({ name, level, row = 0, bar }: { name: string; level: number; row?: number; bar?: boolean }) {
  return (
    <span className="rating" style={{ '--level': `${level}%`, '--row': row } as CSSProperties}>
      <span>{name}</span>
      <span className="stars" aria-hidden="true" />
      <span className="level">{level}<span className="unseen"> out of 100</span></span>
      {bar && <i aria-hidden="true" />}
    </span>
  );
}
