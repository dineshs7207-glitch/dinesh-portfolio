'use client';
import { channel, person, videos, type Video } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { player } from '@/lib/player';
import { ChannelLink } from './ChannelLink';
import { CloseIcon, LeftIcon, OpenIcon, RightIcon, YouTubeMark } from './icons';
import { Layer } from './Layer';
import { useStage } from './Stage';
import { seen, Thumb } from './Videos';

interface Props {
  video?: Video;
  onClose: () => void;
  onStep: (by: number) => void;
  onPick: (id: string) => void;
}

/** A video plays over the page, with the others beside it. On a call it starts without sound, so that he still hears the visitor. */
export function VideoSheet({ video, onClose, onStep, onPick }: Props) {
  const { call } = useStage();
  const [shown, setShown] = useState(video); // kept while the sheet goes away
  const [quiet, setQuiet] = useState(call.live);
  if (video && video !== shown) {
    setShown(video);
    setQuiet(call.live);
  }
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!video) return;
    body.current?.scrollTo(0, 0);
    if (!call.live) player.stop(); // two voices at once are one too many
  }, [video]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Layer open={!!video} onClose={onClose} label={shown?.title ?? 'Video'} className="watch">
      {shown && (
        <>
          <header>
            <span><YouTubeMark /> {person.name}</span>
            <button type="button" className="round" aria-label="Previous video" onClick={() => onStep(-1)}><LeftIcon /></button>
            <button type="button" className="round" aria-label="Next video" onClick={() => onStep(1)}><RightIcon /></button>
            <button type="button" className="round" aria-label="Close video" onClick={onClose}><CloseIcon /></button>
          </header>
          <div className="watching" ref={body}>
            <div className="playing">
              <div className="screen" data-short={shown.short}>
                {video && <iframe key={video.id} title={video.title} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0${quiet ? '&mute=1' : ''}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
              </div>
              {quiet && <p className="hint">It plays without sound, so that I can still hear you. Tap the speaker on the video to hear it.</p>}
              <h2>{shown.title}</h2>
              <div className="channel">
                <Image src="/channel/avatar.jpg" alt="" width={48} height={48} />
                <p><b>{person.name}</b>{channel.handle}</p>
                <ChannelLink url={`${person.youtube}?sub_confirmation=1`} className="btn tube-btn red">Subscribe</ChannelLink>
              </div>
              <p className="meta"><span>{seen(shown)}</span><a href={`https://www.youtube.com/${shown.short ? 'shorts/' : 'watch?v='}${shown.id}`} target="_blank" rel="noreferrer">Watch on YouTube <OpenIcon /></a></p>
            </div>
            {videos.length > 1 && (
              <aside aria-label="Up next">
                <h3>Up next</h3>
                <ul>{videos.filter(({ id }) => id !== shown.id).slice(0, 12).map((item) => (
                  <li key={item.id}><button type="button" aria-label={`Play: ${item.title}`} onClick={() => onPick(item.id)}><Thumb video={item} sizes="180px" /><span><b>{item.title}</b><small>{seen(item)}</small></span></button></li>
                ))}</ul>
              </aside>
            )}
          </div>
        </>
      )}
    </Layer>
  );
}
