'use client';
import { addressOf, ALL_PROJECTS, answerIdOf, feelingOf, moodOf, orderIn, placeFor, projects, sayAgain, sectionAsked, walkFor, walks, wantsToGo, wishIn, type Place } from '@portfolio/profile';
import { face } from '@/lib/face';
import { player } from '@/lib/player';
import { cardInFront, lately, pointedAt } from '@/lib/at-hand';
import { press, pressNamed, slide } from '@/lib/press';
import { halt, justScrolled, scroll } from '@/lib/scroller';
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

  const trips = useRef(0);
  const go = useCallback(
    async (href: string, { x, y }: Point) => {
      if (arrived.current) return;
      const trip = ++trips.current;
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
        if (trip !== trips.current) return; // the visitor is already on the way to the next page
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
      halt();
      const address = addressOf(place, here.current);
      const where = window.location.pathname + window.location.search;
      if (address.split(/[?#]/)[0] !== here.current) {
        await go(address, from);
        if (place.tour) startTour(place.project!);
        return;
      }
      setPopup((now) => ({ ...now, name: null }));
      if (place.tour) startTour(place.project!);
      else endTour();
      if (where !== address) window.history[place.project || place.detail ? 'pushState' : 'replaceState'](null, '', address);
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
    (answer: string, question: string, moment: 'begins' | 'said', about?: string) => {
      if (moment === 'begins') shown.current = false;
      const id = answerIdOf(answer) ?? about;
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

  /**
   * What the visitor tells him to do. True when it is done and nothing needs saying; words when he still has something
   * to say to them; false when it was no order, but a question.
   */
  const callRef = useRef<ReturnType<typeof useCall>>(null);
  const obey = useCallback(
    (text: string): boolean | string => {
      const order = orderIn(text);
      const live = !!callRef.current?.live;
      const behavior = calm() ? 'auto' : 'smooth';
      const walk = agenda.current;
      const path = here.current;
      const query = new URLSearchParams(window.location.search);
      const show = (place: Place) => void visit(place, middle());
      const top = (value: number) => setTimeout(() => scrollTo({ top: value, behavior }), 60);

      if (!order) {
        const wish = wishIn(text);
        // "Show my own", "open the pipeline": something on the screen with that name.
        const named = wish.trim().match(/^(?:(?:ok|okay|please|now|can you|could you)[ ,]+)*(?:go|show|open|see|view|switch|take me)(?: me)?(?: (?:to|only|just))*(?: (?:the|my|your))? (.+?)[.!?]*$/i)?.[1];
        const section = sectionAsked(wish);
        if (named && !section && named.split(' ').length < 6 && (pressNamed(named) || pressNamed(named.replace(/ (page|tab|section|screen|button)$/i, '')))) return true;
        restStop(); // a question comes first. "Continue" picks the walk up again.
        // On a call the page moves at once, and he talks once it is on its way.
        const place = live && section && path !== '/talk' ? placeFor(section) : undefined;
        if (place) show(place);
        return section && wish !== text ? wish : false;
      }

      const { command, words } = order;
      const talkingTo = live ? words : true; // on a call he says something about where they have arrived
      if (command.do !== 'scroll') halt();
      switch (command.do) {
        case 'nod':
          // After "all of them, or one?" it is a yes.
          if (!live || walkFor(answerIdOf(said.current.at(-1) ?? ''))) return false;
          window.dispatchEvent(new CustomEvent('feel', { detail: 'yes' }));
          return true;
        case 'stop':
          restStop();
          endTour();
          player.stop();
          return true;
        case 'continue':
          if (!walk || walk.at >= walk.stops.length) return justScrolled() ? (scroll('on'), true) : false;
          walk.waiting = false;
          if (!live) walkOn();
          return true;
        case 'resume': setPopup({ name: 'resume', from: middle() }); return true;
        case 'call':
          if (live) return false;
          void callRef.current?.start();
          return true;
        case 'hang-up':
          if (!live) return false;
          callRef.current!.end();
          return true;
        case 'mute':
          if (!live || callRef.current!.muted) return false;
          callRef.current!.toggleMute();
          return true;
        case 'bigger':
        case 'smaller':
          window.dispatchEvent(new CustomEvent('call-size', { detail: command.do === 'bigger' ? 1.35 : 1 / 1.35 }));
          return true;
        case 'clear': reset(); return true;
        case 'press': return press(command.what);
        case 'amount': return slide(command.value);
        case 'robot':
        case 'robot-stop': {
          const act = () => window.dispatchEvent(new CustomEvent('robot', { detail: command.do === 'robot' }));
          if (path === '/talk') void go('/', middle()).then(act);
          else act();
          return true;
        }
        case 'talk':
          if (path === '/talk') return false;
          void go('/talk', middle());
          return true;
      }

      restStop();
      if (command.do === 'next' && walk && walk.at < walk.stops.length) {
        walk.waiting = false;
        if (!live) walkOn();
        return true;
      }
      const gallery = document.querySelector<HTMLElement>('.layer.gallery[data-open=true]');
      const turn = (name: string) => (gallery ?? document).querySelector<HTMLElement>(`[aria-label="${name}"]`)?.click();
      switch (command.do) {
        case 'projects-all':
          if (path === ALL_PROJECTS) window.history.replaceState(null, '', path);
          else show({ label: '', all: true });
          break;
        case 'open': {
          const front = path === '/' ? cardInFront() : undefined;
          const id = command.project ?? query.get('project') ?? front ?? lately.project;
          if (!id) return false; // which one? He asks.
          if (id === 'all') show({ label: '', all: true });
          else show({ label: '', project: id });
          return id === 'all' ? true : talkingTo;
        }
        case 'home':
          if (path !== '/') void go('/', middle());
          else {
            window.history.replaceState(null, '', '/');
            top(0);
          }
          break;
        case 'top':
        case 'bottom': {
          if (path === '/talk') return false;
          const layer = document.querySelector('.layer[data-open=true] :is(.readme,.detail-body)');
          if (layer) layer.scrollTo({ top: command.do === 'top' ? 0 : layer.scrollHeight, behavior });
          else if (command.do === 'top') top(0);
          else top((document.querySelector('#contact') ?? document.querySelector('main'))!.getBoundingClientRect().bottom + scrollY - innerHeight + 40);
          break;
        }
        case 'scroll':
          if (command.bare && !justScrolled()) return false; // "more" of what he was telling
          if (path === '/talk') void go('/', middle());
          else scroll(command.by, command.way, command.inside);
          return true; // a running demo goes on
        case 'shots':
        case 'ad':
          if (!query.has('project')) {
            const id = pointedAt('this project') ?? lately.project;
            if (!id || path === '/talk') return false;
            show({ label: '', project: id });
            setTimeout(() => window.dispatchEvent(new Event(command.do)), 900);
          } else window.dispatchEvent(new Event(command.do));
          return true;
        case 'back':
          if (popupOpen.current) setPopup((now) => ({ ...now, name: null }));
          else if (gallery) turn('Close screenshots');
          else if (query.size) window.history.replaceState(null, '', path);
          else if (path === ALL_PROJECTS) void go('/#work', middle());
          else if (path === '/talk') void go('/', middle());
          else return false;
          break;
        case 'next':
        case 'previous': {
          const forward = command.do === 'next';
          if (gallery) turn(`${forward ? 'Next' : 'Previous'} screenshot`);
          else if (query.has('see')) document.querySelector<HTMLElement>(`.detail [aria-label=${forward ? 'Next' : 'Previous'}]`)?.click();
          else {
            const front = query.has('project') || path !== '/' ? undefined : cardInFront();
            if (front === 'all' && forward) return show({ label: '', all: true }), true;
            if (front) return document.querySelector<HTMLElement>(`main [aria-label="${forward ? 'Next' : 'Previous'} card"]`)?.click(), true;
            const at = projects.findIndex(({ id }) => id === (query.get('project') ?? lately.project));
            const id = projects[at < 0 ? 0 : (at + (forward ? 1 : projects.length - 1)) % projects.length].id;
            if (query.has('project')) window.history.replaceState(null, '', `${path}?project=${id}`);
            else show({ label: '', project: id });
          }
          break;
        }
      }
      endTour();
      return true;
    },
    [endTour, go, reset, restStop, visit, walkOn],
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
    (typedText: string) => {
      let text = typedText;
      const turn = ++typed.current;
      if (live) jumpIn();
      player.stop();
      const done = obey(text);
      if (done === true) return void setPopup((now) => (now.name === 'ask' ? { ...now, name: null } : now));
      if (done) text = done;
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
