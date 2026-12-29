'use client';
import { applyContent, applyVideos, type Content as Edits, type Video } from '@portfolio/profile';
import type { ReactNode } from 'react';

/** Gives the browser the same facts as the server, before anything inside is drawn. */
export function Content({ content, videos, children }: { content: Edits; videos?: Video[]; children: ReactNode }) {
  applyContent(content);
  if (videos) applyVideos(videos);
  return children;
}
