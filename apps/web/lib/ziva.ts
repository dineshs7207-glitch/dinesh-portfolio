import { calledIn, wantsMeeting, type Called } from '@portfolio/profile';
import type { Mood, Shape } from '@/components/admin/Holo';
import { ask, problem } from './admin';
import { BLOCKED, closeMic, createRecognition, hearingWent, NO_SPEECH, openMic, prepareToListen, settled, startHearing, transcript, type Recognition } from './recognition';

export type Language = 'en' | 'te' | 'hi' | 'es';
export type Page = 'city' | 'overview' | 'portfolio' | 'visitors' | 'security' | 'office' | 'vault' | 'computers' | 'ziva' | 'site';
export const languages: [Language, string, string][] = [['en', 'English', 'en'], ['te', 'తెలుగు', 'te-IN'], ['hi', 'हिन्दी', 'hi-IN'], ['es', 'Español', 'es']];
export const addresses: Record<Page, string> = { city: '/admin', overview: '/admin/today', portfolio: '/admin/portfolio', visitors: '/admin/visitors', security: '/admin/security', office: '/admin/office', vault: '/admin/vault', computers: '/admin/computers', ziva: '/admin/ziva', site: '/' };
/** What she turns into while she shows a page. */
const shapes: Partial<Record<Page, Shape>> = { portfolio: '</>', visitors: 'globe', security: 'padlock', vault: 'padlock', overview: 'Hi' };

/** Something that can be pressed on the laptop. Its place is a part of the screen, from 0 to 1. */
export interface Mark { n: number; name: string; x: number; y: number; w: number; h: number }
export type Who = Called;
export type Bot = Exclude<Who, 'ziva'>;
/** How much higher each of them sounds than Ziva. */
const PITCH: Record<Bot, number> = { mercury: 1.34, earth: 1.42, mars: 1.24, jupiter: 1.16, venus: 1.38, saturn: 1.28, uranus: 1.4, neptune: 1.18, pluto: 1.5 };
export const nameOf = (who: Who) => who.replace(/^./, (letter) => letter.toUpperCase());
/** `who`: the bot that said it. Without one it was Ziva, or the owner. */
export interface Line { role: 'user' | 'assistant'; content: string; who?: Bot | null }
export interface Job { id: string; bot: Bot; task: string; state: 'waiting' | 'running' | 'done' | 'failed'; result: string | null; web: boolean }
interface Work { running: boolean; ready: boolean; jobs: Job[] }
export interface Note { id: string; note: string }
interface Self { name: string; language: Language; awakeBefore: boolean; voice: boolean; messages: Line[]; notes: Note[] }
type Step = { mood?: Mood; say?: string; language?: Language; open?: Page; place?: string; marks?: Mark[]; browse?: Who | null; show?: Shape; by?: Bot; to?: Bot | null; meeting?: boolean; working?: true; sleep?: true; failed?: true };
type Doing = 'asleep' | 'quiet' | 'listening' | 'thinking' | 'talking';

export interface Ziva {
  doing: Doing; mood: Mood; shape?: Shape; language: Language; name: string; awakeBefore: boolean; messages: Line[]; notes: Note[];
  /** The sentence she is saying, and the words she is hearing. */
  saying: string; hearing: string; problem: string;
  /** She is showing a page she was asked for. */
  guiding: boolean; muted: boolean; loaded: boolean; link?: string;
  /** How often she has felt something, so that a second joke makes her laugh again. */
  beat: number;
  /** Whether the big Ziva of this page is in view, if it has one. Then the small one stays away. */
  stage?: boolean;
  /** The numbers on the laptop's screen, until something else is done there. */
  marks: Mark[];
  /** Whose browser is open over the page. */
  browse?: Who;
  /** The bot on the line, and whoever is speaking right now. */
  partner?: Bot; speaker?: Bot;
  /** The team is in the meeting room. Since which message. */
  meeting?: number;
  /** She may be called by name. `near`: the microphone is open for that right now. */
  byName: boolean; near: boolean;
  jobs: Job[];
  /** Where in the city she takes the owner. */
  going?: { place?: string; at: number };
}

/** After this many silences in a row she stops listening, so that a forgotten page doesn't keep the microphone. */
const SILENCES = 5;
const MUTED = 'ziva-muted';
const BY_NAME = 'ziva-by-name';
/** So many times in a row the ears may fail before it is given up. */
const TRIES = 5;
const WORK_MS = 4000;

/** One Ziva for the whole admin. She lives outside the pages, so that she goes on talking while they change. */
class Assistant {
  private now: Ziva = { doing: 'asleep', mood: 'resting', language: 'en', name: '', awakeBefore: true, messages: [], notes: [], saying: '', hearing: '', problem: '', guiding: false, muted: false, loaded: false, beat: 0, marks: [], byName: false, near: false, jobs: [] };
  private readonly listeners = new Set<() => void>();
  private audio?: AudioContext;
  private meter?: AnalyserNode;
  private samples = new Uint8Array(256);
  private source?: AudioBufferSourceNode;
  private recognition?: Recognition;
  private asked?: AbortController;
  /** Goes up when she is interrupted. Whatever still runs for an older turn does nothing more. */
  private turn = 0;
  private silences = 0;
  private ownVoice = false;
  /** The owner talks to her, rather than typing: after an answer she listens again. */
  private spoken = false;
  /** Listens for a name, and for nothing else. */
  private ears?: Recognition;
  private earsAt?: ReturnType<typeof setTimeout>;
  private failures = 0;
  /** The page was tapped, so it may listen and make a sound. */
  private touched = false;
  private chosen?: Promise<unknown>;
  /** Somebody else needs the microphone, or she is about to use it herself. */
  private hushed = false;
  private opening = false;
  private work?: ReturnType<typeof setTimeout>;
  private back = false;
  go: (page: Page) => void = () => undefined;
  page: () => Page | undefined = () => undefined;
  /** The laptop's screen is on this page. A browser over it goes first. */
  laptop = false;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  read = () => this.now;
  onStage = (stage?: boolean) => {
    if (stage !== this.now.stage) this.set({ stage });
  };
  mark = (marks: Mark[]) => this.set({ marks });
  browse = (browse?: Who) => this.set({ browse, marks: [] });
  private set(change: Partial<Ziva>) {
    this.now = { ...this.now, ...change };
    this.listeners.forEach((listener) => listener());
    if ('doing' in change || 'byName' in change) this.attendSoon();
  }

  /* Called by name */

  /** Has to be called in a tap. */
  callable(byName: boolean) {
    localStorage.setItem(BY_NAME, byName ? '1' : '0');
    this.failures = 0;
    this.set({ byName, problem: '' });
    if (byName) this.touch();
  }
  hush(hushed: boolean) {
    this.hushed = hushed;
    if (hushed) this.unlisten();
    this.attendSoon();
  }
  private touch = () => {
    this.touched = true;
    window.removeEventListener('pointerup', this.touch);
    window.removeEventListener('keydown', this.touch);
    this.wakeAudio();
    this.attendSoon();
  };
  private unlisten() {
    const { ears } = this;
    this.ears = undefined;
    ears?.abort();
    if (this.now.near) this.set({ near: false });
  }
  private attendSoon() {
    clearTimeout(this.earsAt);
    this.earsAt = setTimeout(() => void this.attend(), Math.min(8000, 250 * 2 ** this.failures));
  }
  private wants = () => this.now.byName && this.touched && !this.hushed && !this.opening && !document.hidden && (this.now.doing === 'asleep' || this.now.doing === 'quiet');
  /** Opens the ears for a name when nobody talks, and closes them when somebody does. */
  private async attend() {
    if (!this.wants()) {
      if (!this.ears) return;
      this.unlisten();
      if (document.hidden || !this.now.byName) closeMic();
      return;
    }
    if (this.ears) return;
    await this.chosen;
    const ears = createRecognition(true);
    if (!ears) return this.set({ byName: false, problem: NO_SPEECH });
    this.ears = ears;
    let blocked = false;
    try {
      await openMic();
    } catch (error) {
      blocked = (error as Error).name === 'NotAllowedError';
    }
    if (this.ears !== ears) return;
    if (blocked) {
      this.ears = undefined;
      return this.set({ byName: false, problem: BLOCKED });
    }
    ears.lang = this.tongue();
    let after = 0;
    let failed = '';
    ears.onresult = ({ results }) => {
      if (this.ears !== ears) return;
      const all = Array.from(results).slice(after);
      if (!settled(all)) return;
      after = results.length;
      this.failures = 0;
      hearingWent('well');
      this.overhear(transcript(all));
    };
    ears.onerror = ({ error }) => {
      failed = error;
      hearingWent(error);
    };
    ears.onend = () => {
      if (this.ears !== ears) return;
      this.ears = undefined;
      if (failed === 'not-allowed' || failed === 'service-not-allowed') return this.set({ byName: false, near: false, problem: BLOCKED });
      if (failed && failed !== 'no-speech' && failed !== 'aborted' && ++this.failures > TRIES) return this.set({ byName: false, near: false, problem: NO_SPEECH });
      this.attendSoon();
    };
    try {
      startHearing(ears);
      this.set({ near: true });
    } catch {
      this.ears = undefined;
      this.failures++;
      this.attendSoon();
    }
  }
  /** Whatever is said without a name in front goes nowhere. */
  private overhear(said: string) {
    const call = calledIn(said);
    if (!call && !wantsMeeting(said)) return;
    this.unlisten();
    if (call?.who[0] === 'ziva' && !call.rest) {
      if (this.now.doing === 'asleep') return void this.wake();
      this.spoken = true;
      this.set({ partner: undefined });
      return void this.listen();
    }
    void this.tell(said, true);
  }

  /* What the team is working on */

  private async follow() {
    clearTimeout(this.work);
    try {
      const { running, ready, jobs } = await ask<Work>('ziva/jobs');
      this.back = ready;
      this.set({ jobs });
      if (running || ready) this.work = setTimeout(() => void this.follow(), WORK_MS);
    } catch {
      this.work = setTimeout(() => void this.follow(), WORK_MS * 5);
      return;
    }
    // She doesn't cut in while somebody talks. Asleep, she tells it when she wakes up.
    if (this.back && !this.hushed && (this.now.doing === 'quiet' || (this.now.doing === 'listening' && !this.now.hearing))) this.tellBack();
  }
  private tellBack() {
    this.back = false;
    this.interrupt();
    void this.take('report', {});
  }

  async load() {
    if (this.now.loaded) return;
    try {
      this.know(await ask<Self>('ziva'));
      this.set({ muted: localStorage.getItem(MUTED) === '1', byName: localStorage.getItem(BY_NAME) === '1' });
      if (!this.touched) {
        window.addEventListener('pointerup', this.touch);
        window.addEventListener('keydown', this.touch);
      }
      document.addEventListener('visibilitychange', () => this.attendSoon());
      void this.follow();
    } catch (error) {
      this.set({ problem: problem(error) });
    }
  }
  private know({ name, language, awakeBefore, voice, messages, notes }: Self) {
    this.ownVoice = voice;
    this.set({ name, language, awakeBefore, messages, notes, loaded: true });
  }

  /** Needs a tap: only then may a page make a sound. */
  private wakeAudio() {
    this.audio ??= new AudioContext();
    void this.audio.resume().catch(() => undefined);
    // Chrome on a phone beeps each time it begins to listen. Our own ears don't, but they only know English.
    this.chosen ??= prepareToListen(this.now.language === 'en' && /Android/.test(navigator.userAgent)).catch(() => undefined);
    if (!this.meter) {
      this.meter = this.audio.createAnalyser();
      this.meter.fftSize = 256;
      this.meter.connect(this.audio.destination);
    }
  }
  level = () => {
    if (!this.source) return this.now.saying ? 0.25 + 0.25 * Math.sin(performance.now() / 70) * Math.sin(performance.now() / 190) : 0;
    this.meter!.getByteTimeDomainData(this.samples);
    let sum = 0;
    for (const sample of this.samples) sum += (sample - 128) ** 2;
    return Math.min(1, (Math.sqrt(sum / this.samples.length) / 128) * 4.5);
  };

  async wake(spoken = true) {
    if (this.now.doing !== 'asleep') return;
    this.wakeAudio();
    this.unlisten();
    this.set({ doing: 'thinking', mood: 'awake' });
    const { turn } = this;
    await this.chosen;
    this.spoken = spoken && !!createRecognition(false);
    if (this.spoken) await openMic().catch(() => undefined); // asks for the microphone before she speaks, not in the middle
    if (turn !== this.turn) return; // sent back to sleep meanwhile
    this.set({ awakeBefore: true });
    await this.take('wake', {});
  }
  sleep() {
    this.interrupt();
    this.spoken = false;
    closeMic();
    this.set({ doing: 'asleep', mood: 'resting', guiding: false, shape: undefined, hearing: '', link: undefined, partner: undefined, meeting: undefined });
  }

  /** The one button: talk to her, or stop her. */
  tap() {
    this.wakeAudio();
    if (this.now.doing === 'asleep') return void this.wake();
    if (this.now.doing === 'listening') return this.pause();
    this.interrupt();
    this.spoken = true;
    void this.listen();
  }
  private pause() {
    this.interrupt();
    this.spoken = false;
    closeMic();
    this.set({ doing: 'quiet', mood: 'happy' });
  }

  /** `spoken`: she listens for an answer afterwards, also when it began with a button. */
  async tell(text: string, spoken = this.now.doing !== 'asleep' && this.spoken) {
    if (!text.trim()) return;
    this.wakeAudio();
    this.interrupt();
    this.spoken = spoken;
    if (this.now.doing === 'asleep') this.set({ awakeBefore: true });
    this.set({ messages: [...this.now.messages, { role: 'user', content: text.trim() }], hearing: '', link: undefined });
    await this.take('say', { text: text.trim(), page: this.page(), to: this.now.partner, meeting: this.now.meeting !== undefined, ...(this.now.browse ? { screen: 'browser', who: this.now.browse } : this.laptop && { screen: 'laptop' }) });
  }

  interrupt() {
    this.turn++;
    this.asked?.abort();
    this.asked = undefined;
    const { recognition } = this;
    this.recognition = undefined;
    recognition?.abort();
    this.source?.stop();
    this.source = undefined;
    window.speechSynthesis?.cancel();
    if (this.now.doing !== 'asleep') this.set({ doing: 'quiet', saying: '', speaker: undefined, guiding: false, shape: undefined });
  }

  /** Follows what the server sends, step by step. Her sentences are fetched as sound ahead of time and heard in order. */
  private async take(path: 'wake' | 'say' | 'report', body: object) {
    const turn = ++this.turn;
    const mine = () => turn === this.turn;
    const asked = (this.asked = new AbortController());
    this.set({ doing: 'thinking', mood: path === 'say' ? 'thinking' : 'awake', saying: '', problem: '', marks: [] });
    let line = Promise.resolve();
    let ready: Promise<unknown> = Promise.resolve();
    let sleep = false;
    let first = true;
    let before: Bot | undefined;
    const then = (act: () => void | Promise<void>) => {
      line = line.then(() => (mine() ? act() : undefined));
    };
    try {
      const response = await fetch(`/api/admin/ziva/${path}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: asked.signal,
        body: JSON.stringify({ ...body, zone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      if (response.status === 401) return location.assign('/adminlogin');
      if (!response.ok || !response.body) throw new Error('I could not reach my own head. Try again in a minute.');
      for await (const step of stepsIn(response.body)) {
        if (!mine()) return;
        if (step.failed) throw new Error('Something went wrong. Please say it again.');
        if (step.sleep) sleep = true;
        if (step.open) this.open(step.open, step.place);
        if (step.browse !== undefined) this.browse(step.browse ?? undefined);
        if (step.show) this.set({ shape: step.show });
        if (step.marks) this.set({ marks: step.marks });
        const { mood, say, language, by, to } = step;
        if (to) this.set({ partner: to });
        else if (to === null) then(() => this.set({ partner: undefined }));
        if (step.meeting) this.set({ meeting: Math.max(0, this.now.messages.length - 1) });
        else if (step.meeting === false) then(() => this.set({ meeting: undefined }));
        if (step.working) void this.follow();
        if (say && language) {
          const sound = ready.then(() => (mine() && !this.now.muted ? this.soundOf(say, language, by) : undefined));
          ready = sound;
          const opening = first || by !== before;
          first = false;
          before = by;
          then(async () => {
            const heard = await sound;
            if (!mine()) return;
            const { messages } = this.now;
            const grown = opening ? [...messages, { role: 'assistant' as const, content: say, who: by }] : [...messages.slice(0, -1), { ...messages.at(-1)!, content: `${messages.at(-1)!.content} ${say}` }];
            this.set({ doing: 'talking', saying: say, speaker: by, messages: grown });
            await this.voice(say, language, heard, by);
          });
        } else if (language) this.set({ language });
        if (mood === 'thinking' && first) this.set({ mood });
        else if (mood) then(() => this.set({ mood, beat: this.now.beat + 1 }));
      }
      await line;
    } catch (error) {
      if (!mine()) return;
      await line;
      this.set({ problem: error instanceof TypeError ? 'No connection. Check your internet and try again.' : problem(error), mood: 'sad' });
    }
    if (!mine()) return;
    this.set({ saying: '', speaker: undefined, guiding: false, shape: undefined, doing: 'quiet' });
    if (sleep) return this.sleep();
    if (path === 'say') void ask<Self>('ziva').then(({ name, notes }) => this.set({ name, notes })).catch(() => undefined);
    if (this.back) return this.tellBack();
    if (this.spoken) void this.listen();
  }

  private open(page: Page, place?: string) {
    if (page === 'site') {
      // Without a tap a browser may refuse a new window, so then it becomes a button.
      if (!window.open('/', '_blank', 'noopener')) this.set({ link: '/' });
      return;
    }
    // In the middle she would stand in front of the laptop's screen, or of her own team.
    this.set({ guiding: this.now.meeting === undefined && page !== 'city' && page !== 'ziva' && page !== 'computers', shape: shapes[page] });
    if (page === 'city') this.set({ going: { place, at: Date.now() } });
    this.go(page);
  }

  private async soundOf(text: string, language: Language, by?: Bot) {
    // There is no real Telugu voice on the server, so a device that has one goes first.
    if (!this.ownVoice || (language === 'te' && voiceFor('te'))) return;
    try {
      const response = await fetch('/api/admin/ziva/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: text.slice(0, 400), language, ...(by && { speed: Number((1.06 / PITCH[by]).toFixed(2)) }) }), signal: this.asked?.signal });
      if (response.ok) return await this.audio?.decodeAudioData(await response.arrayBuffer());
    } catch {
      /* the browser's voice speaks instead */
    }
  }

  private async voice(text: string, language: Language, sound?: AudioBuffer, by?: Bot) {
    const turn = this.turn;
    if (this.now.muted) return pause(Math.min(6000, 700 + text.length * 45), () => turn !== this.turn);
    if (sound && this.audio && this.meter) {
      const source = this.audio.createBufferSource();
      source.buffer = sound;
      // Small robots have high voices. It was spoken slower, so that this does not make it fast.
      const pitch = by ? PITCH[by] : 1;
      source.playbackRate.value = pitch;
      source.connect(this.meter);
      this.source = source;
      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        source.start();
        // A phone can suspend the sound without telling anybody.
        setTimeout(resolve, (sound.duration / pitch) * 1000 + 1500);
      });
      if (this.source === source) this.source = undefined;
      return;
    }
    const voice = voiceFor(language);
    if (!voice) return pause(Math.min(6000, 700 + text.length * 45), () => turn !== this.turn);
    await new Promise<void>((resolve) => {
      const words = new SpeechSynthesisUtterance(text);
      words.voice = voice;
      words.lang = voice.lang;
      words.rate = 0.95;
      words.pitch = by ? 1.1 * PITCH[by] : 1.08;
      words.onend = words.onerror = () => resolve();
      speechSynthesis.speak(words);
      setTimeout(resolve, 2500 + text.length * 130);
    });
  }

  private tongue() {
    const [, , tag] = languages.find(([id]) => id === this.now.language)!;
    return navigator.languages.find((own) => own.toLowerCase().startsWith(`${this.now.language}-`)) ?? (tag === 'en' ? 'en-US' : tag === 'es' ? 'es-US' : tag);
  }
  private async listen() {
    const turn = ++this.turn;
    this.opening = true;
    this.unlisten();
    await this.chosen;
    const recognition = turn === this.turn ? createRecognition(false) : undefined;
    if (recognition === null) {
      this.opening = false;
      this.spoken = false;
      return this.set({ problem: NO_SPEECH, doing: 'quiet' });
    }
    if (recognition) await openMic().catch(() => undefined);
    this.opening = false;
    if (!recognition || turn !== this.turn) return this.attendSoon();
    recognition.lang = this.tongue();
    let heard = '';
    let failed = '';
    recognition.onresult = ({ results }) => {
      if (this.recognition !== recognition) return;
      heard = Array.from(results, (result) => result[0].transcript.trim()).join(' ').trim();
      this.set({ hearing: heard });
    };
    recognition.onerror = ({ error }) => {
      failed = error;
      hearingWent(error);
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.recognition = undefined;
      if (heard) {
        this.silences = 0;
        hearingWent('well');
        return void this.tell(heard);
      }
      if (failed === 'not-allowed' || failed === 'service-not-allowed') {
        this.pause();
        return this.set({ problem: BLOCKED });
      }
      if (++this.silences >= SILENCES || (failed && failed !== 'no-speech' && failed !== 'aborted' && this.silences > 1)) {
        this.silences = 0;
        return this.pause();
      }
      setTimeout(() => turn === this.turn && void this.listen(), 250);
    };
    this.recognition = recognition;
    this.set({ doing: 'listening', hearing: '', problem: '', mood: this.now.mood === 'thinking' ? 'happy' : this.now.mood });
    try {
      startHearing(recognition);
    } catch {
      this.pause();
    }
  }

  mute(muted: boolean) {
    localStorage.setItem(MUTED, muted ? '1' : '0');
    this.set({ muted });
    if (muted) {
      this.source?.stop();
      window.speechSynthesis?.cancel();
    }
  }
  async change(what: () => Promise<Self>) {
    try {
      this.know(await what());
    } catch (error) {
      this.set({ problem: problem(error) });
    }
  }
  speakIn = (language: Language) => {
    this.chosen = undefined;
    this.unlisten();
    this.wakeAudio();
    this.attendSoon();
    return this.change(() => ask<Self>('ziva', 'PUT', { language }));
  };
  dropNote = (id: string) => this.change(() => ask<Self>(`ziva/notes/${id}`, 'DELETE'));
  clear = () => {
    if (this.now.meeting !== undefined) this.set({ meeting: 0 });
    return this.change(() => ask<Self>('ziva/messages', 'DELETE'));
  };
}

async function* stepsIn(body: ReadableStream<Uint8Array>): AsyncGenerator<Step> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    rest += decoder.decode(value, { stream: true });
    const lines = rest.split('\n');
    rest = lines.pop()!;
    for (const line of lines) if (line) yield JSON.parse(line) as Step;
  }
}
const pause = (ms: number, over: () => boolean) =>
  new Promise<void>((resolve) => {
    const end = Date.now() + ms;
    const look = () => (over() || Date.now() >= end ? resolve() : void setTimeout(look, 60));
    look();
  });
/** A woman's voice on this device, if one can be told by its name. */
const WOMEN = /female|zira|aria|jenny|samantha|karen|moira|tessa|sonia|libby|natasha|neerja|heera|kalpana|swara|lekha|shruti|m[oó]nica|paulina|helena|sabina|elvira|dalia|google us english|google हिन्दी|google español/i;
function voiceFor(language: Language) {
  const all = (window.speechSynthesis?.getVoices() ?? []).filter(({ lang }) => lang.toLowerCase().replace('_', '-').startsWith(language));
  return all.find(({ name }) => WOMEN.test(name)) ?? all[0];
}

export const ziva = new Assistant();
