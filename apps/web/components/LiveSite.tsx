'use client';
import type { App, Live } from '@portfolio/profile';
import { useEffect, useRef, useState } from 'react';
import { DesktopSizeIcon, OpenIcon, PhoneSizeIcon } from './icons';

const DESKTOP = 1280;
const PHONE = 390;

/** The real website or app, usable in place. While he shows it, a recording of it plays: another site can't be scrolled from here. The desktop view is laid out at full width and scaled down to fit. */
export function LiveSite({ site, title, film }: { site: Live | App; title: string; film: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [view, setView] = useState<'desktop' | 'phone' | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  const app = site.kind === 'app' ? site : undefined;
  const chosen = view ?? (app?.phone ? 'phone' : undefined) ?? (size && size.width < 560 ? 'phone' : 'desktop');
  const phone = chosen === 'phone';
  const width = phone ? Math.min(PHONE, size?.width ?? PHONE) : DESKTOP;
  const scale = !phone && size ? Math.min(1, size.width / DESKTOP) : 1;

  return (
    <div className="live" data-kind={site.kind}>
      <div className="toolbar">
        <span className="address">{site.url.replace(/^https:\/\/|\/$/g, '')}</span>
        <button type="button" className="round" aria-label="Desktop size" aria-pressed={!phone} onClick={() => setView('desktop')}><DesktopSizeIcon /></button>
        <button type="button" className="round" aria-label="Phone size" aria-pressed={phone} onClick={() => setView('phone')}><PhoneSizeIcon /></button>
        <a className="round" href={site.url} target="_blank" rel="noreferrer" aria-label={`Open the ${app ? 'app' : 'website'} in a new tab`}><OpenIcon /></a>
      </div>
      <div className="stage" ref={stage} data-view={chosen}>
        {!loaded && <p className="loading">{app ? 'Starting the app...' : 'Opening the live website...'}</p>}
        {size && (
          <iframe src={site.kind === 'app' ? site.src : site.embed ?? site.url} data-app={app && ''} title={`${title}, ${app ? 'the app' : 'live website'}`} onLoad={() => setLoaded(true)}
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads allow-modals"
            style={{ width, height: size.height / scale, transform: `scale(${scale})`, left: phone ? (size.width - width) / 2 : 0 }} />
        )}
        {site.kind === 'site' && film && <video className="walk" src={site.film} data-tour="film" muted playsInline preload="auto" aria-label={`A recorded walk through ${title}`} />}
      </div>
      {app && <p className="fine">{app.hint}</p>}
    </div>
  );
}
