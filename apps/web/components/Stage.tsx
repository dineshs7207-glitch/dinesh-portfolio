'use client';
import { addressOf, ALL_PROJECTS, CITY, answerIdOf, askedBack, feelingOf, inviteFor, moodOf, orderIn, placeFor, projects, sayAgain, sectionAsked, stepsIn, VIDEOS, videos, walkFor, walks, wantsToGo, wishIn, type Place } from '@portfolio/profile';
import { face } from '@/lib/face';
import { player } from '@/lib/player';
import { cardInFront, lately, pointedAt } from '@/lib/at-hand';
import { press, pressNamed, slide } from '@/lib/press';
import { brake, changePace, glideTo, glideToElement, halt, justScrolled, pageEnd, scroll } from '@/lib/scroller';
import { conjure } from '@/lib/conjure';
import { travel } from '@/lib/travel';
import { voiceOf } from '@/lib/voice';
import { useCall } from '@/lib/use-call';
import { heard, useConversation } from '@/lib/use-conversation';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { AskPopup } from './AskPopup';
import { BookingDialog } from './BookingDialog';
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
  go(href: string): void;
  /** Opens a project or a section, from wherever the visitor is. */
  visit(place: Place): void;
  /** The project he is running for the visitor. `run` changes every time, so that asking twice shows it twice. */
  tour: { project: string; run: number } | null;
  startTour(project: string): void;
  endTour(): void;
  openAsk(from: Point, question?: string): void;
  openResume(from: Point): void;
  openBooking(from: Point): void;
}

const StageContext = createContext<Stage | null>(null);
export const useStage = () => useContext(StageContext)!;

const middle = (): Point => ({ x: innerWidth / 2, y: innerHeight / 2 });

/** Brings the part of an open project he is talking about into view, once the project is there. */
function showPart(part: string, tries = 25) {
  const page = document.querySelector('.layer.project[data-open=true] .readme');
  const element = page?.querySelector(`[data-part=${part}]`);
  if (!page || !element) return void (tries && setTimeout(() => showPart(part, tries - 1), 80));
  if (!element.getClientRects().length) document.querySelector<HTMLElement>('.layer.project[data-open=true] .tabs button')?.click(); // a phone shows the model instead
  setTimeout(() => (part === 'about' ? glideTo(() => 0, page) : glideToElement(element, page)), 60);
}

/** How a visitor would ask for each part of the home page. */
const PARTS: Record<string, string> = { work: 'show me your work', experience: 'show me your experience', skills: 'show me your skills', videos: 'show me your videos', education: 'show me your education', contact: 'show me your contact details' };

/** Everything that outlives a page: the conversation, the call, and the popups. */
export function StageProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const conversation = useConversation();
  const { ask, interrupt, reset } = conversation;
  const [popup, setPopup] = useState<{ name: 'ask' | 'resume' | 'booking' | null; from?: Point }>({ name: null });
  const [heading, setHeading] = useState<string | null>(null);
  const arrived = useRef<(() => void) | null>(null);
  const [showing, setShowing] = useState<{ text: string; at: number; of: number } | null>(null);
  const said = useRef<string[]>([]);
  useEffect(() => {
    said.current = conversation.messages.filter(({ role }) => role === 'assistant').map(({ content }) => content);
  }, [conversation.messages]);

  useEffect(() => {
    arrived.current?.();
  }, [path]);

  useEffect(() => {
    for (const page of ['/', '/talk', ALL_PROJECTS, VIDEOS, CITY]) router.prefetch(page); // so that there is nothing to wait for
  }, [router]);
  const go = useCallback(
    async (href: string) => {
      if (arrived.current) return;
      const arrival = new Promise<void>((resolve) => {
        arrived.current = resolve;
        setTimeout(resolve, 8000); // never leave the visitor waiting on a picture of the last page
      });
      const change = async () => {
        setHeading(href);
        setPopup({ name: null });
        router.push(href);
        await arrival;
        arrived.current = null;
        setHeading(null);
      };
      await (/project=|website=|video=/.test(href) ? conjure(change) : travel(href.startsWith('/talk') ? "Let's talk" : href.startsWith(ALL_PROJECTS) ? 'Projects' : href.startsWith(VIDEOS) ? 'Videos' : href.startsWith(CITY) ? 'City' : 'Portfolio', change));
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

  /** Where he is on his way to: the address changes a moment later, once the magic has begun. Asked again meanwhile, it opens only once. */
  const under = useRef('');
  const visit = useCallback(
    async (place: Place) => {
      halt();
      const address = addressOf(place, here.current);
      const where = window.location.pathname + window.location.search;
      const query = new URLSearchParams(window.location.search);
      if (place.project) lately.opening = place.project;
      // In the city every part has a block of its own, so he flies there instead of leaving.
      if (here.current === CITY && place.section && !place.detail) {
        if (window.location.search) window.history.replaceState(null, '', CITY);
        return void window.dispatchEvent(new CustomEvent('town', { detail: place.section === 'work' ? 'projects' : place.section }));
      }
      if (address.split(/[?#]/)[0] !== here.current) {
        await go(address);
        if (place.tour) startTour(place.project!);
        if (place.part) showPart(place.part);
        return;
      }
      setPopup((now) => ({ ...now, name: null }));
      if (place.tour) startTour(place.project!);
      else endTour();
      if (where !== address && under.current !== address) {
        under.current = address;
        const change = () => window.history[place.project || place.detail || place.video ? 'pushState' : 'replaceState'](null, '', address);
        if ((place.project && place.project !== query.get('project')) || (place.video && place.video !== query.get('video'))) await conjure(change).finally(() => (under.current = ''));
        else (change(), (under.current = ''));
      }
      if (place.part) showPart(place.part);
      // Once an open project has closed, the page can scroll again.
      const section = place.section && document.getElementById(place.section);
      if (section) setTimeout(() => glideToElement(section), 120);
    },
    [endTour, go, startTour],
  );

  /** What he still has to go through when the visitor wants to hear all of something. */
  const agenda = useRef<{ walk: string; stops: string[]; at: number; saying?: string; waiting: boolean; ahead?: string } | null>(null);
  const plan = useCallback((walk: string) => (agenda.current = { walk, stops: walks[walk], at: 0, waiting: false }), []);
  const restStop = useCallback(() => {
    if (agenda.current) agenda.current.waiting = true;
    setShowing(null);
  }, []);
  /** A project the visitor has opened by hand during a call. */
  const opened = useRef<string | undefined>(undefined);
  /** "Okay, going back." */
  const toSay = useRef<string | undefined>(undefined);
  const nextStop = useCallback((spoken = true) => {
    if (toSay.current) {
      const text = sayAgain(toSay.current, [...said.current, ...heard], spoken);
      toSay.current = undefined;
      heard.push(text);
      return (lately.said = text);
    }
    const project = opened.current;
    opened.current = undefined;
    if (project && new URLSearchParams(window.location.search).get('project') === project) {
      const text = sayAgain(inviteFor(project), [...said.current, ...heard], spoken);
      heard.push(text);
      return (lately.said = text);
    }
    const now = agenda.current;
    if (!now || now.waiting) return;
    if (now.at === now.stops.length) return void (agenda.current = null);
    const text = now.ahead ?? sayAgain(now.stops[now.at], [...said.current, ...heard], spoken);
    now.at++;
    heard.push(text);
    lately.said = now.saying = text;
    // While he says this one, the next is made ready.
    now.ahead = now.at < now.stops.length ? sayAgain(now.stops[now.at], [...said.current, ...heard], spoken) : undefined;
    if (spoken && now.ahead) void voiceOf(now.ahead);
    return text;
  }, []);
  /** The same without a call: each stop stays for as long as it takes to read. */
  const walkOn = useCallback(() => {
    const now = agenda.current;
    const text = nextStop(false);
    if (!now || !text) return setShowing(null);
    setShowing({ text, at: now.at, of: now.stops.length });
    const place = placeFor(answerIdOf(text));
    if (place) void visit(place);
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
      if (place) lately.about = id;
      const inRoom = here.current === '/talk';
      if (!place || shown.current || (moment === 'begins' && ((inRoom && !walking) || arrived.current))) return;
      if (inRoom && !place.project && !walking && !/^(go|at|open|through)-/.test(id ?? '') && !wantsToGo(question) && !sectionAsked(question)) return;
      shown.current = true;
      void visit(place);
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
      const steps = stepsIn(text);
      if (steps) {
        setTimeout(() => obeyRef.current?.(steps[1]), 1500); // once it is open
        return obeyRef.current?.(steps[0]) ?? false;
      }
      const order = orderIn(text);
      const live = !!callRef.current?.live;
      const walk = agenda.current;
      const path = here.current;
      const query = new URLSearchParams(window.location.search);
      const show = (place: Place) => void visit(place);
      const lastSaid = lately.said ?? said.current.at(-1);
      const toldTo = (id: string) => void (live && id && (toSay.current = id));

      if (!order) {
        const wish = wishIn(text);
        // "Show my own", "open the pipeline": something on the screen with that name.
        const named = wish.trim().match(/^(?:(?:ok|okay|please|now|can you|could you)[ ,]+)*(?:go|show|open|see|view|switch|take me)(?: me)?(?: (?:to|only|just))*(?: (?:the|my|your))? (.+?)[.!?]*$/i)?.[1];
        const section = sectionAsked(wish);
        if (named && !section && named.split(' ').length < 6 && (pressNamed(named) || pressNamed(named.replace(/ (page|tab|section|screen|button)$/i, '')))) return true;
        halt();
        restStop(); // a question comes first. "Continue" picks the walk up again.
        // On a call the page moves at once, and he talks once it is on its way.
        const place = live && section && path !== '/talk' ? placeFor(section) : undefined;
        if (place) show(place);
        return section && wish !== text ? wish : false;
      }

      const { command, words } = order;
      const talkingTo = live ? words : true; // on a call he says something about where they have arrived
      if (!/^(scroll|faster|slower|stop|nod|volume|mute|unmute|hold)$/.test(command.do)) halt();
      switch (command.do) {
        case 'nod':
          // After "all of them, or one?" it is a yes.
          if (!live || askedBack(lastSaid)) return false;
          window.dispatchEvent(new CustomEvent('feel', { detail: 'yes' }));
          return true;
        case 'stop':
          brake();
          restStop();
          endTour();
          player.stop();
          return true;
        case 'continue':
          if (!walk || walk.at >= walk.stops.length) return askedBack(lastSaid) ? false : justScrolled() ? (scroll('on'), true) : false;
          walk.waiting = false;
          if (!live) walkOn();
          return true;
        case 'faster':
        case 'slower':
          return changePace(command.do === 'faster');
        case 'there': {
          const place = placeFor(lately.about ?? answerIdOf(lastSaid ?? ''));
          if (!place) return false;
          show(place);
          return true;
        }
        case 'resume': setPopup({ name: 'resume', from: middle() }); toldTo('did-resume'); return true;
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
        case 'unmute':
          if (!live || !callRef.current!.muted) return false;
          callRef.current!.toggleMute();
          return true;
        case 'hold':
          if (!live) return false;
          callRef.current!.hold();
          return true;
        case 'volume':
          if (!live) return false;
          player.setVolume(command.to ?? Math.max(0.1, player.volume + command.by!));
          toldTo(player.volume === 0 ? '' : (command.by ?? 1) < 0 ? 'did-quieter' : command.by && player.volume === 1 ? 'did-loudest' : 'did-louder');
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
          if (path === '/talk') void go('/').then(act);
          else act();
          return true;
        }
        case 'talk':
          if (path === '/talk') return false;
          void go('/talk');
          return true;
      }

      restStop();
      // In the middle of one project, "the next project" is not the next thing about this one.
      if (command.do === 'next' && walk && walk.at < walk.stops.length && !(walk.walk.startsWith('through-') && /\bproject\b/i.test(words))) {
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
          return talkingTo;
        case 'videos':
          if (path === VIDEOS) window.history.replaceState(null, '', path);
          else show({ label: '', videos: true });
          return live ? 'show me your videos' : true;
        case 'city':
          toldTo('did-city');
          if (path === CITY) window.dispatchEvent(new CustomEvent('town', { detail: null }));
          else void go(CITY);
          break;
        case 'channel':
          // A voice may not open a new tab, so he shows the button that does.
          toldTo('did-channel');
          void (path === VIDEOS && !query.has('video') ? Promise.resolve() : go(VIDEOS)).then(() => {
            glideTo(() => 0);
            const button = document.querySelector<HTMLElement>('main .tube-btn:not(.red)');
            button?.setAttribute('data-look-here', '');
            setTimeout(() => button?.removeAttribute('data-look-here'), 9000);
          });
          break;
        case 'play-video': {
          const kind = videos.filter(({ short }) => !/\bshorts?\b/.test(words.toLowerCase()) || short);
          const latest = (/\bfirst\b/.test(words.toLowerCase()) ? kind.at(-1) : kind[0]) ?? videos[0];
          if (!latest) return false;
          show({ label: '', video: latest.id });
          toldTo('did-play');
          break;
        }
        case 'section': {
          if (path !== '/' || query.has('project')) return false;
          const parts = [...document.querySelectorAll<HTMLElement>('main section[id]')];
          const at = parts.findLastIndex((part) => part.getBoundingClientRect().top < window.innerHeight * 0.45);
          const to = parts[at + command.way];
          if (!to) glideTo(command.way > 0 ? pageEnd : () => 0);
          else if (to.id === 'videos' || to.id === 'websites') {
            show({ label: '', section: to.id });
            toldTo(`here-${to.id}`);
          } else {
            const wish = PARTS[to.id];
            show(placeFor(sectionAsked(wish))!);
            return live ? wish : true; // on a call he says where they have arrived
          }
          break;
        }
        case 'open': {
          const offered = command.counted && walkFor(answerIdOf(lastSaid ?? ''));
          if (offered && offered !== 'walk-work') return false; // the second skill, not the second project
          const front = path === '/' ? cardInFront() : undefined;
          // By number: the cards that are on the page, in the order they have on this visit.
          const card = path === '/' && command.at !== undefined ? document.querySelectorAll<HTMLElement>('#work .deck [data-project]')[command.at]?.dataset.project : undefined;
          if (card && card !== 'all' && card !== command.project) {
            show({ label: '', project: card });
            return live ? 'open this project' : true;
          }
          const id = command.project ?? query.get('project') ?? front ?? lately.project;
          if (!id) return false; // which one? He asks.
          if (id === 'all') show({ label: '', all: true });
          else show({ label: '', project: id });
          return talkingTo;
        }
        case 'home':
          toldTo('did-home');
          if (path !== '/') void go('/');
          else {
            window.history.replaceState(null, '', '/');
            setTimeout(() => glideTo(() => 0), 60);
          }
          break;
        case 'top':
        case 'bottom': {
          if (path === '/talk') return false;
          const layer = document.querySelector('.layer[data-open=true] :is(.readme,.detail-body)');
          if (layer) glideTo(() => (command.do === 'top' ? 0 : layer.scrollHeight), layer);
          else if (command.do === 'top') glideTo(() => 0);
          else glideTo(pageEnd);
          break;
        }
        case 'scroll':
          if (command.bare && !justScrolled()) return false; // "more" of what he was telling
          if (path === '/talk') void go('/').then(() => scroll(command.by, command.way));
          else scroll(command.by, command.way, command.inside, command.pace);
          return true; // a running demo goes on
        case 'shots':
        case 'ad':
          if (command.do === 'ad' && !query.has('project') && /\bvideo\b/i.test(words) && (path === VIDEOS || query.has('video'))) return obeyRef.current?.('play the latest video') ?? false;
          if (!query.has('project')) {
            const id = pointedAt('this project') ?? lately.project;
            if (!id || path === '/talk') return false;
            show({ label: '', project: id });
            setTimeout(() => window.dispatchEvent(new Event(command.do)), 900);
          } else window.dispatchEvent(new Event(command.do));
          if (command.do === 'shots') toldTo('did-shots');
          return true;
        case 'back':
          if (popupOpen.current) setPopup((now) => ({ ...now, name: null }));
          else if (gallery) turn('Close screenshots');
          else if (query.size) window.history.replaceState(null, '', path);
          else if (path === ALL_PROJECTS) void go('/#work');
          else if (path === VIDEOS) void go('/#videos');
          else if (path === '/talk' || path === CITY) void go('/');
          else return false;
          toldTo('did-back');
          break;
        case 'next':
        case 'previous': {
          const forward = command.do === 'next';
          if (gallery) turn(`${forward ? 'Next' : 'Previous'} screenshot`);
          else if (query.has('video')) document.querySelector<HTMLElement>(`.watch [aria-label="${forward ? 'Next' : 'Previous'} video"]`)?.click();
          else if (query.has('see')) document.querySelector<HTMLElement>(`.detail [aria-label=${forward ? 'Next' : 'Previous'}]`)?.click();
          else if (!query.has('project') && document.querySelector('.pager') && (/\bpage\b/i.test(words) || path === VIDEOS)) turn(`${forward ? 'Next' : 'Previous'} page`);
          else if (/\b(video|short)\b/i.test(words)) return obeyRef.current?.('play the latest video') ?? false;
          else {
            const front = query.has('project') || path !== '/' ? undefined : cardInFront();
            if (front === 'all' && forward) return show({ label: '', all: true }), true;
            if (front) return document.querySelector<HTMLElement>(`main [aria-label="${forward ? 'Next' : 'Previous'} card"]`)?.click(), true;
            const at = projects.findIndex(({ id }) => id === (query.get('project') ?? lately.project));
            const id = projects[at < 0 ? 0 : (at + (forward ? 1 : projects.length - 1)) % projects.length].id;
            if (query.has('project')) {
              lately.opening = id;
              endTour();
              void conjure(() => window.history.replaceState(null, '', `${path}?project=${id}`));
            } else show({ label: '', project: id });
            return talkingTo; // on a call he says which one it is
          }
          break;
        }
      }
      endTour();
      return true;
    },
    [endTour, go, reset, restStop, visit, walkOn],
  );
  const obeyRef = useRef<typeof obey>(null);
  useEffect(() => {
    obeyRef.current = obey;
  }, [obey]);
  const popupOpen = useRef(false);
  useEffect(() => {
    popupOpen.current = popup.name !== null;
  }, [popup.name]);
  const call = useCall(ask, interrupt, guide, obey, nextStop, restStop);
  useEffect(() => {
    callRef.current = call;
  });

  // Opened by hand during a call: he introduces it as soon as it is his turn.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    const onOpened = ({ detail }: Event & { detail?: string }) => {
      clearInterval(timer);
      if (!callRef.current?.live || agenda.current?.waiting === false) return;
      opened.current = detail;
      timer = setInterval(() => (opened.current && callRef.current?.live ? callRef.current.speakUp() : clearInterval(timer)), 500);
    };
    window.addEventListener('opened', onOpened);
    return () => {
      clearInterval(timer);
      window.removeEventListener('opened', onOpened);
    };
  }, []);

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
          setTimeout(() => turn === typed.current && void visit(place), 1100);
        }
        if (place?.tour) setTimeout(() => turn === typed.current && void visit(place), 1600);
      });
    },
    [ask, jumpIn, live, obey, plan, visit, walkOn],
  );

  const openAsk = (from: Point, question?: string) => {
    setPopup({ name: 'ask', from });
    if (question) type(question);
  };
  const openResume = (from: Point) => setPopup({ name: 'resume', from });
  const openBooking = (from: Point) => setPopup({ name: 'booking', from });
  const close = () => setPopup((now) => ({ ...now, name: null }));

  const away = path !== '/talk' || (heading !== null && heading !== '/talk');
  return (
    <StageContext value={{ conversation, call, type, go, visit, tour, startTour, endTour, openAsk, openResume, openBooking }}>
      <div id="page">{children}</div>
      <AskPopup open={popup.name === 'ask'} from={popup.from} onClose={close} />
      <ResumeDialog open={popup.name === 'resume'} from={popup.from} onClose={close} />
      <BookingDialog open={popup.name === 'booking'} from={popup.from} onClose={close} />
      {showing && !call.live && <Telling text={showing.text} at={showing.at} of={showing.of} onNext={walkOn} onEnd={restStop} />}
      {away && call.status !== 'idle' && <CallWindow />}
    </StageContext>
  );
}
