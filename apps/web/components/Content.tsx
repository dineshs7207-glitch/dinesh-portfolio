'use client';
import { applyContent, type Content as Edits } from '@portfolio/profile';
import type { ReactNode } from 'react';

/** Gives the browser the same facts as the server, before anything inside is drawn. */
export function Content({ content, children }: { content: Edits; children: ReactNode }) {
  applyContent(content);
  return children;
}
