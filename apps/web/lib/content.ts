import { applyContent, type Content } from '@portfolio/profile';
import { connection } from 'next/server';
import { cache } from 'react';
import { API } from './api';

let last: Content = {};

/** What the owner changed, fresh for every page view, so an edit is on the site at once. While the API is away, the last known version stays. */
export const loadContent = cache(async (): Promise<Content> => {
  await connection();
  try {
    const response = await fetch(`${API}/content`, { cache: 'no-store', signal: AbortSignal.timeout(1500) });
    if (response.ok) last = ((await response.json()) as { content: Content }).content;
  } catch {
    // Without it, the facts in the code are still a complete site.
  }
  applyContent(last);
  return last;
});
