'use client';
import { addressOf, answerIdOf, commandOf, moodOf, placeFor, projects, wantsToGo, type Place } from '@portfolio/profile';
import { face } from '@/lib/face';
import { player } from '@/lib/player';
import { useCall } from '@/lib/use-call';
import { useConversation } from '@/lib/use-conversation';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { AskPopup } from './AskPopup';
import { CallWindow } from './CallWindow';
import { ResumeDialog } from './ResumeDialog';

export interface Point {
  x: number;
  y: number;
}

/** The middle of what was clicked, so that panels and colour can grow out of it. */
export function centre(event: MouseEvent<HTMLElement>): Point {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

interface Stage {
  conversation: ReturnType<typeof useConversation>;
  call: ReturnType<typeof useCall>;
  /** Sends a typed message. The answer is written, never spoken. */
  type(text: string): void;
  go(href: string, from: Point): void;
  /** Opens a project or a section, from wherever the visitor is. */
  visit(place: Place, from: Point): void;
  /** The project he is running for the visitor. `run` changes every time, so that asking twice shows it twice. */
  tour: { project: string; run: number } | null;
  startTour(project: string): void;
  endTour(): void;
  openAsk(from: Point, question?: string): void;
  openResume(from: Point): void;
}

const StageContext = createContext<Stage | null>(null);
export const useStage = () => useContext(StageContext)!;

const middle = (): Point => ({ x: innerWidth / 2, y: innerHeight / 2 });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.65,0,.2,1)';

/** Everything that outlives a page: the conversation, the call, the popups and the blue wash between pages. */
export function StageProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const conversation = useConversation();
  const { ask, interrupt } = conversation;
  const [popup, setPopup] = useState<{ name: 'ask' | 'resume' | null; from?: Point }>({ name: null });
  const [heading, setHeading] = useState<string | null>(null);
  const wash = useRef<HTMLDivElement>(null);
  const arrived = useRef<(() => void) | null>(null);

  useEffect(() => {
    arrived.current?.();
  }, [path]);

  const go = useCallback(
    async (href: string, { x, y }: Point) => {
      if (arrived.current) return;
      const arrival = new Promise<void>((resolve) => {
        arrived.current = resolve;
        setTimeout(resolve, 8000); // never leave the page covered
      });
      setHeading(href);
      setPopup({ name: null });
      const cover = wash.current!;
      const moving = !calm();
      if (moving) {
        cover.hidden = false;
        const grow = [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150vmax at ${x}px ${y}px)` }];
        await cover.animate(grow, { duration: 650, easing: EASE, fill: 'forwards' }).finished;
      }
      router.push(href);
      await arrival;
      arrived.current = null;
      setHeading(null);
      if (moving) {
        const lift = [{ transform: 'none', borderRadius: '0' }, { transform: 'translateY(-101%)', borderRadius: '0 0 50% 50% / 0 0 18% 18%' }];
        await cover.animate(lift, { duration: 750, easing: EASE, fill: 'forwards' }).finished;
        cover.hidden = true;
        cover.getAnimations().forEach((animation) => animation.cancel());
      }
    },
    [router],
  );

  const here = useRef(path);
  useEffect(() => {
    here.current = path;
  }, [path]);

  const [tour, setTour] = useState<Stage['tour']>(null);
  const runs = useRef(0);
  const startTour = useCallback((project: string) => setTour({ project, run: ++runs.current }), []);
  const endTour = useCallback(() => setTour(null), []);

  const visit = useCallback(
    async (place: Place, from: Point) => {
      const address = addressOf(place);
      if (here.current !== '/') {
        await go(address, from);
        if (place.tour) startTour(place.project!);
        return;
      }
      setPopup((now) => ({ ...now, name: null }));
      if (place.tour) startTour(place.project!);
      else endTour();
      if (window.location.pathname + window.location.search !== address) window.history[place.project || place.detail ? 'pushState' : 'replaceState'](null, '', address);
      // Once an open project has closed, the page can scroll again.
      if (place.section) setTimeout(() => document.getElementById(place.section!)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }), 120);
    },
    [endTour, go, startTour],
  );

  /**
   * On a call he shows what he talks about. From the room he finishes his answer first, because there he fills the
   * screen; in the portfolio the page moves as he starts, unless it is still on its way.
   */
  const shown = useRef(false);
  const guide = useCallback(
    (answer: string, question: string, moment: 'begins' | 'said') => {
      if (moment === 'begins') shown.current = false;
      const place = placeFor(answerIdOf(answer), question);
      const inRoom = here.current === '/talk';
      if (!place || shown.current || (moment === 'begins' && (inRoom || arrived.current))) return;
      if (inRoom && !place.project && !wantsToGo(question)) return;
      shown.current = true;
      void visit(place, middle());
    },
    [visit],
  );

  /** Short instructions such as "go back" or "next project". True when he did it, so nothing needs asking or saying. */
  const obey = useCallback(
    (text: string) => {
      const command = commandOf(text);
      if (!command) return false;
      if (command === 'resume') setPopup({ name: 'resume', from: middle() });
      else if (command === 'talk') {
        if (here.current === '/talk') return false;
        void go('/talk', middle());
      } else if (command === 'home') {
        if (here.current === '/') {
          window.history.replaceState(null, '', '/');
          setTimeout(() => scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }), 120);
        } else void go('/', middle());
      } else {
        if (here.current !== '/') return false;
        const query = new URLSearchParams(window.location.search);
        const at = projects.findIndex(({ id }) => id === query.get('project'));
        if (command === 'back') {
          if (!query.size) return false;
          window.history.replaceState(null, '', '/');
        } else if (command === 'next' || command === 'previous') {
          const step = command === 'next' ? 1 : projects.length - 1;
          window.history.replaceState(null, '', `/?project=${projects[at < 0 ? 0 : (at + step) % projects.length].id}`);
        } else {
          const by = innerHeight * (command === 'down' ? 0.75 : -0.75);
          (document.querySelector('.layer[data-open=true] .readme') ?? window).scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
        }
        endTour();
      }
      return true;
    },
    [endTour, go],
  );
  const call = useCall(ask, interrupt, guide, obey);

  const { live, jumpIn, problem } = call;
  // Called from the header, a call that can't start says why where the visitor can type instead.
  useEffect(() => {
    if (problem && here.current !== '/talk') setPopup({ name: 'ask', from: middle() });
  }, [problem]);

  const typed = useRef(0);
  const type = useCallback(
    (text: string) => {
      const turn = ++typed.current;
      if (live) jumpIn();
      player.stop();
      if (obey(text)) return void setPopup((now) => (now.name === 'ask' ? { ...now, name: null } : now));
      const mood = moodOf(text);
      let reacted: Promise<void> = mood ? face.show(mood) : Promise.resolve();
      if (live) return void ask(text);
      // He answers on screen too, without a sound unless the visitor asks for it.
      void ask(text, (answer, finished) => {
        if (!finished) return;
        if (!mood && answerIdOf(answer) === 'fallback') reacted = face.show('shrug');
        void reacted.then(() => turn === typed.current && player.play(answer, { sound: false }));
        // Asked to show a project working, he goes there and starts, once there was time to read his reply.
        const place = placeFor(answerIdOf(answer), text);
        if (place?.tour) setTimeout(() => turn === typed.current && void visit(place, middle()), 1600);
      });
    },
    [ask, jumpIn, live, obey, visit],
  );

  const openAsk = (from: Point, question?: string) => {
    setPopup({ name: 'ask', from });
    if (question) type(question);
  };
  const openResume = (from: Point) => setPopup({ name: 'resume', from });
  const close = () => setPopup((now) => ({ ...now, name: null }));

  const away = path !== '/talk' || (heading !== null && heading !== '/talk');
  return (
    <StageContext value={{ conversation, call, type, go, visit, tour, startTour, endTour, openAsk, openResume }}>
      <div id="page">{children}</div>
      <div id="wash" ref={wash} hidden aria-hidden="true" />
      <AskPopup open={popup.name === 'ask'} from={popup.from} onClose={close} />
      <ResumeDialog open={popup.name === 'resume'} from={popup.from} onClose={close} />
      {away && call.status !== 'idle' && <CallWindow />}
    </StageContext>
  );
}
