'use client';
import { certifications, isOriginal, jobs, projects, websites } from '@portfolio/profile';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { calm } from '@/lib/calm';
import { small } from '@/lib/town/small';
import { ISLAND, planOf, type AreaId, type Spot } from '@/lib/town/plan';
import type { Town as City } from '@/lib/town/scene';
import { AskButton, CallButton, GoLink } from './actions';
import { Details } from './Details';
import { CloseIcon, GitHubMark, GmailMark, InstagramMark, LeftIcon, LinkedInMark, MapIcon, PlusIcon, ResizeIcon, RightIcon, XMark, YouTubeMark } from './icons';
import { MeLink } from './MeLink';
import { ProjectSheet } from './ProjectSheet';
import { origin } from './SeeCard';
import { centre, useStage } from './Stage';
import { useProjects } from './use-projects';
import { pictureOf } from './Work';

const MARKS: Record<string, () => ReactNode> = { gmail: GmailMark, linkedin: LinkedInMark, github: GitHubMark, x: XMark, instagram: InstagramMark, youtube: YouTubeMark };

/** The portfolio as a small city: every project, job, skill and link is a building. The panel beside it does the same without a mouse. */
export function Town() {
  const { go, openAsk, openResume, openBooking } = useStage();
  const router = useRouter();
  const areas = useMemo(planOf, []);
  const work = useProjects();
  const sites = useProjects(websites, 'website');
  const see = useSearchParams().get('see');
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const eye = useRef<SVGGElement>(null);
  const city = useRef<City | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'none'>('loading');
  const [area, setArea] = useState<AreaId | null>(null);
  const [said, setSaid] = useState<{ n: number; text: string; x: number; z: number } | null>(null);
  const bubble = useRef(said);
  useEffect(() => void (bubble.current = said), [said]);
  const now = areas.find(({ id }) => id === area);

  const visit = useCallback((to: AreaId | null) => {
    setArea(to);
    city.current?.fly(to);
    window.history.replaceState(null, '', to ? `/city#${to}` : '/city');
  }, []);

  useEffect(() => {
    let gone = false;
    const picture = (src?: string, wide?: number) => src && small(src, wide);
    const pictures = {
      ...Object.fromEntries([...projects, ...websites].map((it) => [it.id, picture('image' in it.try ? it.try.image : pictureOf(it))])),
      ...Object.fromEntries(jobs.map(({ logo }) => [`at-${logo}`, isOriginal('jobs', logo) && logo !== '7conserve' ? picture(`/logos/${logo}.webp`, 256) : undefined])),
      // An empty one still makes a balloon.
      ...Object.fromEntries(certifications.map((item) => [item.id, picture(item.image ?? (isOriginal('certifications', item.id) ? `/badges/${item.id}.webp` : undefined), 256) ?? ''])),
      cinema: picture('/channel/cover.jpg', 640),
    };
    let near: AreaId | null | undefined;
    void import('@/lib/town/scene').then(({ openTown }) => {
      if (gone) return;
      try {
        city.current = openTown({
          canvas: canvas.current!, areas, pictures, calm: calm(),
          onFrame: (spot, at, x, z) => {
            if (at !== near) setArea((near = at));
            for (const label of labels.current?.children ?? []) {
              const { x: lx, y, z: lz } = (label as HTMLElement).dataset;
              const [left, top, front] = spot(Number(lx), Number(y), Number(lz));
              (label as HTMLElement).style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) translate(-50%,-100%)`;
              (label as HTMLElement).toggleAttribute('data-off', !front);
            }
            eye.current?.setAttribute('transform', `translate(${x} ${z})`);
          },
          onPick: (to, id, close) => {
            if (!close || !id) return visit(to);
            // The button of the place does it, so a building and its button never differ.
            labels.current?.querySelector<HTMLElement>(`[data-pin="${id}"]`)?.click();
          },
          onHover: (id) => labels.current?.querySelectorAll('[data-pin]').forEach((label) => label.toggleAttribute('data-hot', label.getAttribute('data-pin') === id)),
          onBot: (n, x, z) => {
            const block = areas[n % areas.length];
            const lines = [`Beep! ${block.name}: ${block.line}`, 'Hello! Tap a building to look inside.', 'I keep the streets clean. Dinesh keeps the code clean.', 'Lost? Ask the hologram in the middle.'];
            setSaid({ n, text: lines[n % lines.length], x, z });
          },
        });
      } catch {
        return setState('none'); // no 3D on this device: the list beside it still leads everywhere
      }
      const box = panel.current!.getBoundingClientRect();
      const side = innerWidth > 860;
      city.current.cover(side ? box.right : 0, side ? 0 : innerHeight - box.top);
      const start = location.hash.slice(1) as AreaId;
      const asked = areas.some(({ id }) => id === start) ? start : null;
      city.current.fly(asked);
      setState('ready');
    }).catch(() => setState('none'));
    return () => {
      gone = true;
      city.current?.close();
      city.current = null;
    };
  }, [areas, visit]);

  // Orders by voice: "show me your experience" goes to that part of the city.
  useEffect(() => {
    const onGo = (event: Event) => visit((event as CustomEvent<AreaId | null>).detail);
    window.addEventListener('town', onGo);
    return () => window.removeEventListener('town', onGo);
  }, [visit]);
  useEffect(() => {
    const onSize = () => {
      const box = panel.current?.getBoundingClientRect();
      if (box) city.current?.cover(innerWidth > 860 ? box.right : 0, innerWidth > 860 ? 0 : innerHeight - box.top);
    };
    window.addEventListener('resize', onSize);
    return () => window.removeEventListener('resize', onSize);
  }, []);
  const open = !!(work.project || sites.project || see);
  useEffect(() => city.current?.rest(open), [open, state]);
  useEffect(() => router.prefetch('/'), [router]);
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), 4200);
    return () => clearTimeout(timer);
  }, [said]);

  /** The same button for a building and for its line in the panel. */
  const place = (spot: Spot, className: string, children: ReactNode, more: Record<string, unknown> = {}) => {
    const { opens } = spot;
    if (typeof opens === 'object' && 'href' in opens) return <a key={spot.id} className={className} href={opens.href} {...(!opens.href.startsWith('mailto:') && { target: '_blank', rel: 'noreferrer' })} {...more}>{children}</a>;
    const act = (event: MouseEvent<HTMLElement>) => {
      if (opens === 'talk') openAsk(centre(event));
      else if (opens === 'resume') openResume(centre(event));
      else if (opens === 'booking') openBooking(centre(event));
      else if ('project' in opens) work.open(opens.project);
      else if ('website' in opens) sites.open(opens.website);
      else if ('go' in opens) void go(opens.go);
      else if ('see' in opens) {
        origin.from = centre(event);
        origin.pushed = true;
        window.history.pushState(null, '', `/city?see=${opens.see}`);
      }
    };
    return <button key={spot.id} type="button" className={className} onClick={act} {...more}>{children}</button>;
  };
  const mark = ({ id }: Spot) => { const Mark = MARKS[id]; return Mark && <Mark />; };
  const top = (id: AreaId, i: number) => ({ projects: 14, experience: Math.max(7, 17 - i * 2.4) + 5, skills: 6, me: 17.500, education: i < certifications.length ? 13.500 : 9.500, websites: 9, contact: 10, videos: 15.5 })[id];

  return (
    <div id="site" className="town" data-state={state}>
      <canvas ref={canvas} tabIndex={0} aria-label="My portfolio as a city. Drag to move around, pinch or scroll to zoom. The list beside it leads to the same places." />
      <div className="signs" ref={labels}>
        {areas.map((block) => (
          <button key={block.id} type="button" tabIndex={-1} aria-hidden="true" className="sign" data-x={block.x} data-y={block.id === 'me' ? 18 : 15} data-z={block.z - 4} data-shown={area !== block.id} style={{ '--at': block.colour } as React.CSSProperties} onClick={() => visit(block.id)}>{block.name}</button>
        ))}
        {areas.flatMap((block) => block.spots.map((spot, i) => place(spot, 'sign pin', <>{mark(spot)}{spot.label}</>, { tabIndex: -1, 'aria-hidden': true, 'data-pin': spot.id, 'data-x': spot.x, 'data-y': top(block.id, i) * (block.id === 'me' ? 1 : spot.size), 'data-z': spot.z, 'data-shown': area === block.id, style: { '--at': spot.colour } })))}
        {said && <span className="sign beep" role="status" data-x={said.x} data-y={6} data-z={said.z} data-shown="true">{said.text}</span>}
      </div>

      <div className="town-top">
        <nav className="nav glass" aria-label="City">
          <GoLink className="btn back" href="/"><LeftIcon /> Back to portfolio</GoLink>
          <MeLink />
          <CallButton />
          <AskButton className="btn dark">Let&apos;s talk</AskButton>
        </nav>
      </div>

      <aside className="guide glass" ref={panel} aria-label="Map of the city">
        <svg className="minimap" viewBox={`${ISLAND.x - ISLAND.w / 2 - 4} ${ISLAND.z - ISLAND.d / 2 - 4} ${ISLAND.w + 8} ${ISLAND.d + 8}`} aria-hidden="true">
          <rect className="coast" x={ISLAND.x - ISLAND.w / 2 - 2} y={ISLAND.z - ISLAND.d / 2 - 2} width={ISLAND.w + 4} height={ISLAND.d + 4} rx="9" />
          {areas.map((block) => (
            <g key={block.id} data-on={area === block.id} style={{ '--at': block.colour } as React.CSSProperties} onClick={() => visit(block.id)}>
              <rect x={block.x - block.w / 2} y={block.z - block.d / 2} width={block.w} height={block.d} rx="4" />
              {block.spots.map((spot) => <circle key={spot.id} cx={spot.x} cy={spot.z} r={2.300} />)}
            </g>
          ))}
          <g ref={eye} className="eye"><circle r="5.500" /><circle r="2.200" /></g>
        </svg>
        <div className="guide-head">
          <h1>{now ? now.name : 'My portfolio, as a city'}</h1>
          <p>{now ? now.line : 'Tap a place to fly there. Drag to look around.'}</p>
          {now && <button type="button" className="round" aria-label="See the whole city" onClick={() => visit(null)}><CloseIcon /></button>}
        </div>
        <ul className="stops" key={area ?? 'all'}>
          {now && <li className="all"><button type="button" className="stop" onClick={() => visit(null)}><LeftIcon /><span><b>All places</b>Whole city</span></button></li>}
          {now
            ? now.spots.map((spot) => <li key={spot.id}>{place(spot, 'stop', <><i style={{ background: spot.colour }} data-mark={!!MARKS[spot.id]}>{mark(spot)}</i><span><b>{spot.label}</b>{spot.note}</span></>)}</li>)
            : areas.map((block) => <li key={block.id}><button type="button" className="stop" onClick={() => visit(block.id)}><i style={{ background: block.colour }} /><span><b>{block.name}</b>{block.spots.length === 1 ? block.spots[0].label : `${block.spots.length} places`}</span><RightIcon /></button></li>)}
        </ul>
      </aside>

      {state === 'ready' && (
        <div className="town-tools glass" role="group" aria-label="View">
          <button type="button" aria-label="Zoom in" onClick={() => city.current?.zoom(0.7)}><PlusIcon /></button>
          <button type="button" aria-label="Zoom out" onClick={() => city.current?.zoom(1.4)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
          <button type="button" aria-label="Turn the city" onClick={() => city.current?.turn(0.55)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500v4.500h-4.500" /></svg></button>
          <button type="button" aria-label="Whole city" onClick={() => visit(null)}><ResizeIcon /></button>
        </div>
      )}
      {state !== 'ready' && <p className="town-wait" role="status"><MapIcon />{state === 'loading' ? 'Building the city…' : 'This device can’t draw the city. The list leads to the same places.'}</p>}
      <ProjectSheet project={work.project} onClose={work.close} onStep={work.step} />
      <ProjectSheet project={sites.project} onClose={sites.close} onStep={websites.length > 1 ? sites.step : undefined} sample />
      <Details />
    </div>
  );
}
