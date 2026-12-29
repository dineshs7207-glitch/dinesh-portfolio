/** His videos on YouTube. The site reads the list from the channel's public feed, so a new video is here by itself. */
export interface Video {
  id: string;
  title: string;
  /** When it was published. */
  at: string;
  short: boolean;
  views?: number;
  seconds?: number;
}

export const channel = { id: 'UC8skdM1cn582TCVPoEyC5HQ', handle: '@rdinesh89', about: 'Senior Full-Stack Engineer sharing AI engineering and full-stack production lessons.' };

/** Newest first. These are shown until the feed has been read, or when YouTube is away. */
export const videos: Video[] = [
  { id: 'JaElQ5yIzBc', title: 'This Week in Tech — Top 10 Tech Updates Every Monday | AI, Gadgets & Startups Explained Fast', at: '2026-12-29T02:50:37Z', short: false, seconds: 24 },
  { id: 'zH_9JeMdhuw', title: 'You Can Now Build an iPhone App… From Your iPhone 📱 Codex Cloud Live Previews!', at: '2026-12-28T23:17:41Z', short: true, seconds: 39 },
  { id: 'xNzMD_QpkOc', title: 'Grok 4.8 Just Made Every Other AI Look Slow 🤯 56.8 vs 34.4!', at: '2026-12-27T23:28:55Z', short: true, seconds: 41 },
];
const lengths = new Map(videos.map(({ id, seconds }) => [id, seconds]));
export const applyVideos = (list: Video[]) => void (list.length && videos.splice(0, videos.length, ...list));

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const plain = (text: string) => text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, name: string) => (name[0] === '#' ? String.fromCodePoint(Number(name[1].toLowerCase() === 'x' ? `0${name.slice(1)}` : name.slice(1))) : (ENTITIES[name] ?? all)));

/** YouTube has one feed for the long videos of a channel and one for its shorts. */
export const feeds = [{ short: false, list: `UULF${channel.id.slice(2)}` }, { short: true, list: `UUSH${channel.id.slice(2)}` }];
/** The videos in one of these feeds. */
export function videosIn(feed: string, short: boolean): Video[] {
  return [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, entry]) => {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const at = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    const views = entry.match(/<media:statistics views="(\d+)"/)?.[1];
    return id && title && at ? [{ id, title: plain(title).trim(), at, short, views: views ? Number(views) : undefined, seconds: lengths.get(id) }] : [];
  });
}
export const newestFirst = (list: Video[]) => [...list].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
