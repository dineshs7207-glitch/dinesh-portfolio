'use client';
import { addressOf, answerIdOf, commandOf, feelingOf, moodOf, placeFor, projects, sayAgain, sectionAsked, walks, wantsToGo, type Place } from '@portfolio/profile';
import { face } from '@/lib/face';
import { player } from '@/lib/player';
import { press, slide } from '@/lib/press';
import { useCall } from '@/lib/use-call';
import { heard, useConversation } from '@/lib/use-conversation';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { AskPopup } from './AskPopup';
import { CallWindow } from './CallWindow';
import { ResumeDialog } from './ResumeDialog';
import { Telling } from './Telling';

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
  const { ask, interrupt, reset } = conversation;
  const [popup, setPopup] = useState<{ name: 'ask' | 'resume' | null; from?: Point }>({ name: null });
  const [heading, setHeading] = useState<string | null>(null);
  const wash = useRef<HTMLDivElement>(null);
  const arrived = useRef<(() => void) | null>(null);
  const [showing, setShowing] = useState<{ text: string; at: number; of: number } | null>(null);
  const said = useRef<string[]>([]);
  useEffect(() => {
    said.current = conversation.messages.filter(({ role }) => role === 'assistant').map(({ content }) => content);
  }, [conversation.messages]);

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

  /** What he still has to go through when the visitor wants to hear all of something. */
  const agenda = useRef<{ stops: string[]; at: number; saying?: string; waiting: boolean } | null>(null);
  const plan = useCallback((walk: string) => (agenda.current = { stops: walks[walk], at: 0, waiting: false }), []);
  const restStop = useCallback(() => {
    if (agenda.current) agenda.current.waiting = true;
    setShowing(null);
  }, []);
  const nextStop = useCallback((spoken = true) => {
    const now = agenda.current;
    if (!now || now.waiting) return;
    if (now.at === now.stops.length) return void (agenda.current = null);
    const text = sayAgain(now.stops[now.at++], [...said.current, ...heard], spoken);
    heard.push(text);
    now.saying = text;
    return text;
  }, []);
  /** The same without a call: each stop stays for as long as it takes to read. */
  const walkOn = useCallback(() => {
    const now = agenda.current;
    const text = nextStop(false);
    if (!now || !text) return setShowing(null);
    setShowing({ text, at: now.at, of: now.stops.length });
    const place = placeFor(answerIdOf(text));
    if (place) void visit(place, middle());
  }, [nextStop, visit]);
  useEffect(() => {
    if (!showing) return;
    const timer = setTimeout(walkOn, 3200 + showing.text.length * 52);
    return () => clearTimeout(timer);
  }, [showing, walkOn]);

  /**
   * On a call he shows what he talks about. From the room he finishes his answer first, because there he fills the
   * screen; in the portfolio the page moves as he starts, unless it is still on its way.
   */
  const shown = useRef(false);
  const guide = useCallback(
    (answer: string, question: string, moment: 'begins' | 'said') => {
      if (moment === 'begins') shown.current = false;
      const id = answerIdOf(answer);
      const feeling = feelingOf(answer);
      if (moment === 'begins') window.dispatchEvent(new CustomEvent('feel', { detail: feeling }));
      else if (feeling === 'funny') void face.show('laugh');
      const walking = agenda.current?.saying === answer;
      if (moment === 'begins' && id && walks[id]) plan(id);
      const place = placeFor(id, question);
      const inRoom = here.current === '/talk';
      if (!place || shown.current || (moment === 'begins' && ((inRoom && !walking) || arrived.current))) return;
      if (inRoom && !place.project && !walking && !/^(go|at)-/.test(id ?? '') && !wantsToGo(question) && !sectionAsked(question)) return;
      shown.current = true;
      void visit(place, middle());
    },
    [plan, visit],
  );

  /** Short instructions such as "go back" or "next project". True when he did it, so nothing needs asking or saying. */
  const callRef = useRef<ReturnType<typeof useCall>>(null);
  const obey = useCallback(
    (text: string) => {
      const command = commandOf(text);
      const behavior = calm() ? 'auto' : 'smooth';
      const walk = agenda.current;
      if (!command) {
        restStop(); // a question comes first. "Continue" picks the walk up again.
        return false;
      }
      switch (command.do) {
        case 'stop':
          restStop();
          endTour();
          player.stop();
          return true;
        case 'continue':
          if (!walk || walk.at >= walk.stops.length) return false;
          walk.waiting = false;
          if (!callRef.current?.live) walkOn();
          return true;
        case 'resume': setPopup({ name: 'resume', from: middle() }); return true;
        case 'call':
          if (callRef.current?.live) return false;
          void callRef.current?.start();
          return true;
        case 'hang-up':
          if (!callRef.current?.live) return false;
          callRef.current.end();
          return true;
        case 'mute':
          if (!callRef.current?.live || callRef.current.muted) return false;
          callRef.current.toggleMute();
          return true;
        case 'bigger':
        case 'smaller':
          window.dispatchEvent(new CustomEvent('call-size', { detail: command.do === 'bigger' ? 1.35 : 1 / 1.35 }));
          return true;
        case 'clear': reset(); return true;
        case 'press':
          return press(command.what);
        case 'amount': return slide(command.value);
        case 'talk':
          if (here.current === '/talk') return false;
          void go('/talk', middle());
          return true;
      }
      if (command.do === 'elephant' || command.do === 'elephant-stop' || command.do === 'home' || command.do === 'bottom') {
        const act = () => {
          if (command.do === 'elephant' || command.do === 'elephant-stop') return void window.dispatchEvent(new CustomEvent('elephant', { detail: command.do === 'elephant' }));
          window.history.replaceState(null, '', '/');
          setTimeout(() => scrollTo({ top: command.do === 'home' ? 0 : document.querySelector('#contact')!.getBoundingClientRect().bottom + scrollY - innerHeight + 40, behavior }), 120);
        };
        if (here.current === '/') act();
        else void go('/', middle()).then(act);
      } else if (command.do === 'next' && walk && walk.at < walk.stops.length) {
        walk.waiting = false;
        if (!callRef.current?.live) walkOn();
        return true;
      } else {
        if (here.current !== '/') return false;
        const query = new URLSearchParams(window.location.search);
        if (command.do === 'back') {
          if (popupOpen.current) setPopup((now) => ({ ...now, name: null }));
          else if (query.size) window.history.replaceState(null, '', '/');
          else return false;
        } else if (command.do === 'next' || command.do === 'previous') {
          const forward = command.do === 'next';
          if (query.has('see')) document.querySelector<HTMLElement>(`.detail [aria-label=${forward ? 'Next' : 'Previous'}]`)?.click();
          else {
            const at = projects.findIndex(({ id }) => id === query.get('project'));
            window.history.replaceState(null, '', `/?project=${projects[at < 0 ? 0 : (at + (forward ? 1 : projects.length - 1)) % projects.length].id}`);
          }
        } else {
          const by = innerHeight * (command.do === 'down' ? 0.75 : -0.75);
          (document.querySelector('.layer[data-open=true] :is(.readme,.detail-body)') ?? window).scrollBy({ top: by, behavior });
        }
        endTour();
      }
      restStop();
      return true;
    },
    [endTour, go, reset, restStop, walkOn],
  );
  const popupOpen = useRef(false);
  useEffect(() => {
    popupOpen.current = popup.name !== null;
  }, [popup.name]);
  const call = useCall(ask, interrupt, guide, obey, nextStop, restStop);
  useEffect(() => {
    callRef.current = call;
  });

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
        window.dispatchEvent(new CustomEvent('feel', { detail: feelingOf(answer) }));
        if (!mood && answerIdOf(answer) === 'fallback') reacted = face.show('shrug');
        void reacted.then(() => void (turn === typed.current && player.play(answer, { sound: false })));
        // Asked to show a project working, he goes there and starts, once there was time to read his reply.
        const place = placeFor(answerIdOf(answer), text);
        const id = answerIdOf(answer) ?? '';
        if (walks[id]) {
          plan(id);
          setTimeout(() => void (turn === typed.current && walkOn()), 1800);
        } else if (place && !place.tour && (/^(go|at)-/.test(id) || sectionAsked(text))) {
          setTimeout(() => turn === typed.current && void visit(place, middle()), 1100);
        }
        if (place?.tour) setTimeout(() => turn === typed.current && void visit(place, middle()), 1600);
      });
    },
    [ask, jumpIn, live, obey, plan, visit, walkOn],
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
      {showing && !call.live && <Telling text={showing.text} at={showing.at} of={showing.of} onNext={walkOn} onEnd={restStop} />}
      {away && call.status !== 'idle' && <CallWindow />}
    </StageContext>
  );
}
