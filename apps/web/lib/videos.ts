import { feeds, newestFirst, videos, videosIn, type Video } from '@portfolio/profile';

const FRESH_MS = 10 * 60_000;
const YOUTUBE = process.env.YOUTUBE_URL || 'https://www.youtube.com';
let last: Video[] = [...videos];
let readAt = 0;

async function read() {
  const lists = await Promise.all(feeds.map(async ({ short, list }) => {
    const response = await fetch(`${YOUTUBE}/feeds/videos.xml?playlist_id=${list}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    return response.ok ? videosIn(await response.text(), short) : last.filter((video) => video.short === short);
  }));
  if (lists.flat().length) last = newestFirst(lists.flat());
}

/** What is on his channel. Nobody waits for YouTube: they get the last known list, and the next visitor a fresh one. */
export function currentVideos(): Video[] {
  if (Date.now() - readAt > FRESH_MS) {
    readAt = Date.now();
    read().catch((error) => console.warn(`The videos could not be read: ${error instanceof Error ? error.message : error}`));
  }
  return last;
}
