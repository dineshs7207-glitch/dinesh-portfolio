import type { Mood, Shape } from '@/components/admin/Holo';
import { ask, problem } from './admin';
import { BLOCKED, closeMic, createRecognition, hearingWent, NO_SPEECH, openMic, startHearing, type Recognition } from './recognition';

export type Language = 'en' | 'te' | 'hi' | 'es';
export type Page = 'overview' | 'portfolio' | 'visitors' | 'security' | 'office' | 'vault' | 'computers' | 'ziva' | 'site';
export const languages: [Language, string, string][] = [['en', 'English', 'en'], ['te', 'తెలుగు', 'te-IN'], ['hi', 'हिन्दी', 'hi-IN'], ['es', 'Español', 'es']];
export const addresses: Record<Page, string> = { overview: '/admin', portfolio: '/admin/portfolio', visitors: '/admin/visitors', security: '/admin/security', office: '/admin/office', vault: '/admin/vault', computers: '/admin/computers', ziva: '/admin/ziva', site: '/' };
/** What she turns into while she shows a page. */
const shapes: Partial<Record<Page, Shape>> = { portfolio: '</>', visitors: 'globe', security: 'padlock', vault: 'padlock', overview: 'Hi' };

/** Something that can be pressed on the laptop. Its place is a part of the screen, from 0 to 1. */
export interface Mark { n: number; name: string; x: number; y: number; w: number; h: number }
export type Who = 'ziva' | 'mercury' | 'earth' | 'mars' | 'jupiter' | 'venus' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
export interface Line { role: 'user' | 'assistant'; content: string }
export interface Note { id: string; note: string }
interface Self { name: string; language: Language; awakeBefore: boolean; voice: boolean; messages: Line[]; notes: Note[] }
type Step = { mood?: Mood; say?: string; language?: Language; open?: Page; marks?: Mark[]; browse?: Who | null; show?: Shape; sleep?: true; failed?: true };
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
}

/** After this many silences in a row she stops listening, so that a forgotten page doesn't keep the microphone. */
const SILENCES = 5;
const MUTED = 'ziva-muted';

/** One Ziva for the whole admin. She lives outside the pages, so that she goes on talking while they change. */
class Assistant {
  private now: Ziva = { doing: 'asleep', mood: 'resting', language: 'en', name: '', awakeBefore: true, messages: [], notes: [], saying: '', hearing: '', problem: '', guiding: false, muted: false, loaded: false, beat: 0, marks: [] };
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
  }

  async load() {
    if (this.now.loaded) return;
    try {
      this.know(await ask<Self>('ziva'));
      this.set({ muted: localStorage.getItem(MUTED) === '1' });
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
    this.spoken = spoken && !!createRecognition(false);
    if (this.spoken) await openMic().catch(() => undefined); // asks for the microphone before she speaks, not in the middle
    this.set({ awakeBefore: true });
    await this.take('wake', {});
  }
  sleep() {
    this.interrupt();
    this.spoken = false;
    closeMic();
    this.set({ doing: 'asleep', mood: 'resting', guiding: false, shape: undefined, hearing: '', link: undefined });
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

  async tell(text: string) {
    if (!text.trim()) return;
    this.wakeAudio();
    this.interrupt();
    if (this.now.doing === 'asleep') this.spoken = false;
    this.set({ messages: [...this.now.messages, { role: 'user', content: text.trim() }], hearing: '', link: undefined });
    await this.take('say', { text: text.trim(), page: this.page(), ...(this.now.browse ? { screen: 'browser', who: this.now.browse } : this.laptop && { screen: 'laptop' }) });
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
    if (this.now.doing !== 'asleep') this.set({ doing: 'quiet', saying: '', guiding: false, shape: undefined });
  }

  /** Follows what the server sends, step by step. Her sentences are fetched as sound ahead of time and heard in order. */
  private async take(path: 'wake' | 'say', body: object) {
    const turn = ++this.turn;
    const mine = () => turn === this.turn;
    const asked = (this.asked = new AbortController());
    this.set({ doing: 'thinking', mood: path === 'wake' ? 'awake' : 'thinking', saying: '', problem: '', marks: [] });
    let line = Promise.resolve();
    let ready: Promise<unknown> = Promise.resolve();
    let sleep = false;
    let first = true;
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
        if (step.open) this.open(step.open);
        if (step.browse !== undefined) this.browse(step.browse ?? undefined);
        if (step.show) this.set({ shape: step.show });
        if (step.marks) this.set({ marks: step.marks });
        const { mood, say, language } = step;
        if (say && language) {
          const sound = ready.then(() => (mine() && !this.now.muted ? this.soundOf(say, language) : undefined));
          ready = sound;
          const opening = first;
          first = false;
          then(async () => {
            const heard = await sound;
            if (!mine()) return;
            const { messages } = this.now;
            const grown = opening ? [...messages, { role: 'assistant' as const, content: say }] : [...messages.slice(0, -1), { role: 'assistant' as const, content: `${messages.at(-1)!.content} ${say}` }];
            this.set({ doing: 'talking', saying: say, messages: grown });
            await this.voice(say, language, heard);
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
    this.set({ saying: '', guiding: false, shape: undefined, doing: 'quiet' });
    if (sleep) return this.sleep();
    if (path === 'say') void ask<Self>('ziva').then(({ name, notes }) => this.set({ name, notes })).catch(() => undefined);
    if (this.spoken) void this.listen();
  }

  private open(page: Page) {
    if (page === 'site') {
      // Without a tap a browser may refuse a new window, so then it becomes a button.
      if (!window.open('/', '_blank', 'noopener')) this.set({ link: '/' });
      return;
    }
    // In the middle she would stand in front of the laptop's screen.
    this.set({ guiding: page !== 'ziva' && page !== 'computers', shape: shapes[page] });
    this.go(page);
  }

  private async soundOf(text: string, language: Language) {
    // There is no real Telugu voice on the server, so a device that has one goes first.
    if (!this.ownVoice || (language === 'te' && voiceFor('te'))) return;
    try {
      const response = await fetch('/api/admin/ziva/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: text.slice(0, 400), language }), signal: this.asked?.signal });
      if (response.ok) return await this.audio?.decodeAudioData(await response.arrayBuffer());
    } catch {
      /* the browser's voice speaks instead */
    }
  }

  private async voice(text: string, language: Language, sound?: AudioBuffer) {
    const turn = this.turn;
    if (this.now.muted) return pause(Math.min(6000, 700 + text.length * 45), () => turn !== this.turn);
    if (sound && this.audio && this.meter) {
      const source = this.audio.createBufferSource();
      source.buffer = sound;
      source.connect(this.meter);
      this.source = source;
      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        source.start();
        // A phone can suspend the sound without telling anybody.
        setTimeout(resolve, sound.duration * 1000 + 1500);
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
      words.pitch = 1.08;
      words.onend = words.onerror = () => resolve();
      speechSynthesis.speak(words);
      setTimeout(resolve, 2500 + text.length * 130);
    });
  }

  private async listen() {
    const turn = ++this.turn;
    const recognition = createRecognition(false);
    if (!recognition) {
      this.spoken = false;
      return this.set({ problem: NO_SPEECH, doing: 'quiet' });
    }
    await openMic().catch(() => undefined);
    if (turn !== this.turn) return;
    const [, , tag] = languages.find(([id]) => id === this.now.language)!;
    recognition.lang = navigator.languages.find((own) => own.toLowerCase().startsWith(`${this.now.language}-`)) ?? (tag === 'en' ? 'en-US' : tag === 'es' ? 'es-US' : tag);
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
  speakIn = (language: Language) => this.change(() => ask<Self>('ziva', 'PUT', { language }));
  dropNote = (id: string) => this.change(() => ask<Self>(`ziva/notes/${id}`, 'DELETE'));
  clear = () => this.change(() => ask<Self>('ziva/messages', 'DELETE'));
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
