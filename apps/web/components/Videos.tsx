'use client';
import { channel, person, videos, type Video } from '@portfolio/profile';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { AskButton, CallButton, GoLink } from './actions';
import { ChannelLink } from './ChannelLink';
import { LeftIcon, RightIcon, YouTubeMark } from './icons';
import { MeLink } from './MeLink';
import { Pager, usePages } from './Pager';
import { useVideos } from './use-videos';
import { VideoSheet } from './VideoSheet';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const STEPS: [number, string][] = [[31_536_000, 'year'], [2_592_000, 'month'], [604_800, 'week'], [86_400, 'day'], [3600, 'hour'], [60, 'minute']];
const ago = (at: string) => {
  const past = Math.max(60, (Date.now() - Date.parse(at)) / 1000);
  const [size, name] = STEPS.find(([step]) => past >= step)!;
  const count = Math.floor(past / size);
  return `${count} ${name}${count > 1 ? 's' : ''} ago`;
};
/** "1.2K views, 3 days ago" */
export const seen = ({ views, at }: Video) => [views && `${compact.format(views)} view${views === 1 ? '' : 's'}`, ago(at)].filter(Boolean).join(' · ');

export function Thumb({ video, sizes, first }: { video: Video; sizes: string; first?: boolean }) {
  const [size, setSize] = useState<'maxresdefault' | 'hqdefault' | undefined>('maxresdefault');
  return (
    <span className="thumb" data-short={video.short}>
      {size && <Image src={`https://i.ytimg.com/vi/${video.id}/${size}.jpg`} alt="" fill sizes={sizes} priority={first} onError={() => setSize(size === 'hqdefault' ? undefined : 'hqdefault')} />}
      <i className="tap"><YouTubeMark /></i>
      {video.short ? <em>Short</em> : video.seconds ? <em>{clock(video.seconds)}</em> : null}
    </span>
  );
}

function Card({ video, open, sizes, first }: { video: Video; open: (id: string) => void; sizes: string; first?: boolean }) {
  return (
    <article className="clip" data-video={video.id}>
      <Thumb video={video} sizes={sizes} first={first} />
      <div>
        <Image src="/channel/avatar.jpg" alt="" width={40} height={40} />
        <span>
          <h3><button type="button" onClick={() => open(video.id)} aria-label={`Play: ${video.title}`}>{video.title}</button></h3>
          <small>{person.name}</small>
          <small suppressHydrationWarning>{seen(video)}</small>
        </span>
      </div>
    </article>
  );
}

/** On the home page: the newest ones, and the way to all of them. */
export function Videos() {
  const { video, open, close, swap, step } = useVideos();
  return (
    <>
      <div className="work-head">
        <h2>On my YouTube</h2>
        <GoLink href="/videos" className="btn">View all videos <RightIcon /></GoLink>
      </div>
      <div className="tube glass">
        <div className="channel">
          <Image src="/channel/avatar.jpg" alt="" width={64} height={64} />
          <p><b>{person.name}</b>{channel.handle}</p>
          <ChannelLink />
        </div>
        <ul className="clips">{videos.slice(0, 3).map((item) => <li key={item.id}><Card video={item} open={open} sizes="(max-width: 860px) 92vw, 380px" /></li>)}</ul>
      </div>
      <VideoSheet video={video} onClose={close} onStep={step} onPick={swap} />
    </>
  );
}

const TABS: [name: string, fits: (video: Video) => boolean][] = [['All', () => true], ['Videos', ({ short }) => !short], ['Shorts', ({ short }) => short]];

/** The page with all of them, laid out the way a channel is. */
export function AllVideos() {
  const { video, open, close, swap, step } = useVideos();
  const [tab, setTab] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const list = videos.filter(TABS[tab][1]);
  const { shown, reset, ...pages } = usePages(list, top);
  return (
    <>
      <nav className="nav glass" aria-label="Videos">
        <GoLink className="btn back" href="/#videos"><LeftIcon /> Back to portfolio</GoLink>
        <MeLink />
        <CallButton />
        <AskButton className="btn dark">Let&apos;s talk</AskButton>
      </nav>
      <main className="tube-page">
        <header className="glass">
          <Image className="cover" src="/channel/cover.jpg" alt="" width={2000} height={645} sizes="(max-width: 1240px) 100vw, 1200px" priority />
          <div className="channel">
            <Image src="/channel/avatar.jpg" alt="" width={148} height={148} priority />
            <div>
              <h1>{person.name}</h1>
              <p><b>{channel.handle}</b> · {videos.length} videos</p>
              <p>{channel.about}</p>
              <div className="row">
                <ChannelLink url={`${person.youtube}?sub_confirmation=1`} className="btn tube-btn red">Subscribe</ChannelLink>
                <ChannelLink>Visit my channel</ChannelLink>
              </div>
            </div>
          </div>
          <div className="tube-tabs" role="group" aria-label="Show">
            {TABS.map(([name, fits], i) => <button type="button" key={name} aria-pressed={i === tab} aria-label={name} onClick={() => (setTab(i), reset())}>{name}<i aria-hidden="true">{videos.filter(fits).length}</i></button>)}
          </div>
        </header>
        <div ref={top} className="page-top" />
        {shown.length ? <ul className="clips" data-shorts={tab === 2} data-few={shown.length < 3}>{shown.map((item, i) => <li key={item.id} style={{ animationDelay: `${i * 70}ms` }}><Card video={item} open={open} first={i < 2} sizes={tab === 2 ? '(max-width: 860px) 46vw, 300px' : '(max-width: 860px) 92vw, 590px'} /></li>)}</ul>
          : <p className="none">Nothing here yet.</p>}
        <Pager {...pages} label="Pages of videos" />
      </main>
      <VideoSheet video={video} onClose={close} onStep={step} onPick={swap} />
    </>
  );
}
