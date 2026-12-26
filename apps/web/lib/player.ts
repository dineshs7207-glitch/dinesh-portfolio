import { hasOwnCamera, idleFilm, partsOf, type Part } from '@portfolio/profile';
import { lipsFor, talkingFilm, type Piece } from './lips';

const FADE = 260;
/** A moment of nothing, played from the visitor's tap so that phones let his voice through later. */
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

interface Options {
  sound: boolean;
  onStart?: () => void;
  onSentence?: (sentence: string) => void;
}

const sentences = (text: string) => text.match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map((s) => s.trim()) ?? [text];

/**
 * Dinesh on film. There is one of him, whichever picture he is shown in, so an answer carries on
 * while a call moves from the full screen to the small window.
 * Every film begins and ends in the pose of the photo, so any two can follow each other.
 */
class Player {
  private box?: HTMLDivElement;
  private videos: HTMLVideoElement[] = [];
  private front?: HTMLVideoElement;
  private readonly slots: HTMLElement[] = [];
  private idles = 0;
  private run = 0;
  private finish?: () => void;
  private silent = false;
  private sound = false;
  private from = 0;
  private readonly listeners = new Set<() => void>();

  /** How loud he is, from 0 to 1, remembered for the next visit. */
  volume = 1;
  readVolume = () => this.volume;
  private levels() {
    for (const media of [...this.videos, this.voice]) {
      if (!media) continue;
      media.volume = this.volume; // an iPhone ignores this and only knows its own buttons
      if (this.volume === 0) media.muted = true;
    }
    if (this.volume > 0) {
      if (this.voice) this.voice.muted = false;
      if (this.front && this.finish && this.sound) this.front.muted = false;
    }
  }
  setVolume(volume: number) {
    this.volume = Math.round(Math.max(0, Math.min(1, volume)) * 100) / 100;
    try {
      localStorage.setItem('volume', String(this.volume));
    } catch {
      /* private window */
    }
    this.levels();
    this.listeners.forEach((listener) => listener());
  }

  /** He stops in the middle of a word, and goes on from there. */
  private held?: Promise<void>;
  private free?: () => void;
  private talking?: HTMLMediaElement;
  hold() {
    this.held ??= new Promise((resolve) => (this.free = resolve));
    const media = this.hush ? this.voice : this.finish ? this.front : undefined;
    if (!media || media.paused) return;
    media.pause();
    this.talking = media;
    if (this.mimic) this.idle();
  }
  release() {
    this.free?.();
    this.held = this.free = undefined;
    const media = this.talking;
    this.talking = undefined;
    if (media && (this.hush || this.finish)) void media.play().then(() => this.mimic?.()).catch(() => undefined);
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  /** True while an answer plays that the visitor could choose to hear. */
  isSilent = () => this.silent;
  private setSilent(silent: boolean) {
    this.silent = silent;
    this.listeners.forEach((listener) => listener());
  }

  /** Shows him in `slot` until the returned function is called. The latest slot wins. */
  mount(slot: HTMLElement) {
    this.build();
    this.slots.push(slot);
    this.place();
    if (!this.finish && (!this.front || this.front.paused)) {
      if (this.mimic) this.mimic();
      else this.idle();
    }
    return () => {
      this.slots.splice(this.slots.indexOf(slot), 1);
      this.place();
    };
  }

  private build() {
    if (this.box) return;
    this.box = document.createElement('div');
    this.box.className = 'film';
    this.videos = [0, 1].map(() => {
      const video = document.createElement('video');
      video.playsInline = true;
      video.muted = true;
      video.preload = 'auto';
      video.disableRemotePlayback = true;
      this.box!.append(video);
      return video;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || this.finish) return;
      if (this.mimic) this.mimic();
      else this.idle();
    });
  }

  private place() {
    const slot = this.slots.at(-1);
    if (!slot) {
      if (this.silent) this.stop();
      const talks = Boolean(this.finish ?? this.mimic);
      if (talks) document.body.append(this.box!); // between two pictures he keeps talking, out of sight
      else this.box!.remove();
      this.box!.hidden = talks;
      return;
    }
    this.box!.hidden = false;
    if (this.box!.parentElement === slot) return;
    const playing = this.front && !this.front.paused;
    slot.append(this.box!);
    if (playing) void this.front!.play().catch(() => undefined); // moving a video pauses it
  }

  /** Browsers only allow sound that began with a tap, so call this from the tap itself. */
  unlock() {
    this.build();
    this.voice ??= new Audio();
    this.learn();
    try {
      this.volume = Number(localStorage.getItem('volume') ?? 1) || 1; // he is never silent when a call begins
    } catch {
      /* private window */
    }
    this.voice.src = SILENCE;
    void this.voice.play().catch(() => undefined);
    for (const video of this.videos) {
      video.muted = false;
      void video.play().catch(() => undefined);
      video.muted = true;
      if (video !== this.front) video.pause();
    }
    this.levels();
  }

  /** The camera glides to a new framing. It never jumps: that looked like a bad connection. */
  private frame(video: HTMLVideoElement, zoom: number, x = 50, seconds = 5) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void (video.style.transform = '');
    video.style.setProperty('--move', `${seconds}s`);
    // Moved rather than given another origin, because an origin can't glide.
    video.style.transform = `translateX(${((50 - x) * (zoom - 1)).toFixed(2)}%) scale(${zoom})`;
  }
  /** The next film begins with the framing the one on show has this moment, so that only he changes and not the picture. */
  private follow(next: HTMLVideoElement) {
    const now = this.front && getComputedStyle(this.front).transform;
    next.style.setProperty('--move', '0s');
    next.style.transform = now && now !== 'none' ? now : '';
    void next.offsetWidth; // without this the browser would glide there from the old framing
  }

  /** Loads a film behind the one on show, then fades to it. */
  private async show(file: string, sound: boolean, live: () => boolean, from = 0) {
    const next = this.videos.find((video) => video !== this.front)!;
    const before = this.front;
    next.src = `/films/${file}`;
    next.muted = !sound || this.volume === 0;
    next.volume = this.volume;
    next.currentTime = from;
    await next.play();
    if (from && next.currentTime < from - 0.2) next.currentTime = from;
    if (!live()) {
      if (next !== this.front) next.pause();
      return null;
    }
    this.follow(next);
    this.front = next;
    next.dataset.on = 'true';
    if (before) {
      delete before.dataset.on;
      before.muted = true;
      setTimeout(() => this.front !== before && before.pause(), FADE);
    }
    return next;
  }

  private idle() {
    if (!this.slots.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return this.rest();
    const run = ++this.run;
    const live = () => run === this.run;
    void this.show(idleFilm, false, live)
      .then((video) => {
        if (!video) return;
        const drift = [[1.05, 50], [1, 50], [1.08, 42], [1.03, 58]][this.idles++ % 4];
        this.frame(video, drift[0], drift[1], 8);
        video.onended = () => live() && this.idle();
      })
      .catch(() => live() && this.rest());
  }

  /** The film in which he only talks, kept at hand during a call so that any moment of it is there at once. */
  private talkative = talkingFilm;
  private learnt = false;
  private learn() {
    if (this.learnt) return;
    this.learnt = true;
    fetch(talkingFilm)
      .then((response) => (response.ok ? response.blob() : Promise.reject(new Error())))
      .then((film) => (this.talkative = URL.createObjectURL(film)))
      .catch(() => (this.learnt = false));
  }

  /** Puts a piece of that film behind the one on show, ready to begin. */
  private async cue(at: number) {
    const next = this.videos.find((video) => video !== this.front)!;
    if (next.src !== new URL(this.talkative, location.href).href) next.src = this.talkative;
    next.onended = next.ontimeupdate = next.onerror = null;
    next.muted = true;
    next.pause();
    await new Promise<void>((resolve) => {
      const ready = () => (next.removeEventListener('seeked', ready), resolve());
      next.addEventListener('seeked', ready);
      setTimeout(ready, 900);
      next.currentTime = at;
    });
    return next;
  }

  /** His face for a voice that was never filmed: his mouth opens and closes with the sound. */
  private async mime(voice: HTMLAudioElement, pieces: Piece[], ready?: () => void) {
    if (!this.slots.length) return ready?.();
    const run = ++this.run;
    const live = () => run === this.run;
    for (const [i, { start, at }] of pieces.entries()) {
      if (i + 1 < pieces.length && voice.currentTime > pieces[i + 1].start - 0.1) continue; // he is past that already
      const next = await this.cue(at + Math.max(0, voice.currentTime - start));
      ready?.();
      while (live() && (voice.paused || voice.currentTime < start - 0.04)) await new Promise((resolve) => setTimeout(resolve, 12));
      if (!live()) return;
      const late = voice.currentTime - start + at - next.currentTime;
      if (late > 0.12) next.currentTime += late;
      const before = this.front;
      this.follow(next);
      this.front = next;
      next.dataset.on = 'true';
      this.frame(next, i % 2 ? 1.03 : 1.08, i % 4 === 1 ? 48 : 51, 6);
      void next.play().catch(() => undefined);
      if (before && before !== next) {
        delete before.dataset.on;
        await new Promise((resolve) => setTimeout(resolve, FADE)); // it is still fading, so it cannot be the next one yet
        if (!live()) return;
        before.pause();
      }
    }
  }
  /** Goes on with it from where the voice is now. */
  private mimic?: () => void;

  /** Back to the photo underneath. */
  private rest() {
    if (!this.front) return;
    delete this.front.dataset.on;
    this.front.pause();
    this.front = undefined;
  }

  /** Plays every part of an answer that was filmed, one after another. */
  async play(text: string, options: Options) {
    this.sound = options.sound;
    const turn = ++this.turn;
    for (const part of partsOf(text)) {
      if (turn !== this.turn) return;
      if (part.film) await this.say(part, { ...options, sound: this.sound });
    }
  }
  private turn = 0;

  /** Resolves with true when the part has been said or stopped, false when there is no film of it. */
  async say({ text, film, from = 0, to }: Part, { sound, onStart, onSentence }: Options): Promise<boolean> {
    this.finishNow();
    const still = !sound && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!film || still || (!sound && !this.slots.length)) return false;
    this.build();
    const run = ++this.run;
    const live = () => run === this.run;
    const ended = new Promise<void>((resolve) => (this.finish = resolve));
    if (this.held) await this.held;
    if (!live() || !this.finish) return true;
    let video: HTMLVideoElement | null;
    try {
      video = await this.show(`${film}.mp4`, sound, live, from);
    } catch {
      if (!live()) return true;
      this.finish = undefined;
      this.idle();
      return false;
    }
    if (!video) return true; // stopped while it was loading
    this.from = from;
    onStart?.();
    this.setSilent(!sound);

    const parts = sentences(text);
    let shown = -1;
    video.ontimeupdate = () => {
      if (!live() || !video.duration) return;
      if (to && video.currentTime >= to) return this.done();
      let at = (Math.max(0, video.currentTime - from) / ((to ?? video.duration) - from)) * text.length;
      let i = 0;
      while (i < parts.length - 1 && at > parts[i].length) at -= parts[i++].length;
      if (i === shown) return;
      onSentence?.(parts[(shown = i)]);
      if (hasOwnCamera(film)) return this.frame(video, 1, 50, 1.5);
      // In slowly while he starts, then a little closer or further away with every sentence.
      if (i % 2) this.frame(video, 1.15, i % 4 === 1 ? 47 : 53);
      else this.frame(video, i ? 1.03 : 1.08);
    };
    video.onended = video.onerror = () => live() && this.done();
    await ended;
    return true;
  }

  /** Says something nobody has filmed: his voice, with his mouth moving to it. */
  async speak(sound: Blob, onStart: () => void, onTime?: (share: number) => void): Promise<boolean> {
    this.finishNow();
    const voice = (this.voice ??= new Audio());
    const run = ++this.spoken;
    this.hush?.();
    const address = URL.createObjectURL(sound);
    voice.pause();
    voice.src = address;
    voice.ontimeupdate = () => run === this.spoken && voice.duration && onTime?.(voice.currentTime / voice.duration);
    let hushed = false as boolean;
    const ended = new Promise<boolean>((resolve) => {
      this.hush = () => {
        hushed = true;
        this.hush = undefined;
        if (run === this.spoken) voice.pause();
        if (this.mimic) {
          this.mimic = undefined;
          this.idle();
        }
        resolve(true);
      };
      voice.onended = () => this.hush?.();
      voice.onerror = () => (this.hush?.(), resolve(false));
    });
    this.build();
    const pieces = await lipsFor(sound);
    if (!hushed && pieces?.length) {
      this.mimic = () => void this.mime(voice, pieces);
      // His mouth and his voice begin together, but nobody waits long for a picture.
      await Promise.race([new Promise<void>((resolve) => void this.mime(voice, pieces, resolve)), new Promise((resolve) => setTimeout(resolve, 450))]);
    }
    if (this.held) await this.held;
    if (hushed) return ended;
    voice.volume = this.volume;
    voice.muted = this.volume === 0;
    try {
      await voice.play();
      onStart();
    } catch {
      if (this.hush) return this.hush(), false;
    }
    return ended.finally(() => URL.revokeObjectURL(address));
  }
  private voice?: HTMLAudioElement;
  private spoken = 0;
  private hush?: () => void;

  private done() {
    const finish = this.finish;
    this.finish = undefined;
    this.setSilent(false);
    this.idle();
    finish?.();
  }

  stop() {
    this.turn++;
    this.hush?.();
    this.finishNow();
  }
  private finishNow() {
    if (this.finish) this.done();
  }

  /** Starts a silent answer again, with its sound. */
  hear() {
    if (!this.silent || !this.front) return;
    this.sound = true;
    this.front.currentTime = this.from;
    this.front.muted = false;
    this.setSilent(false);
  }
}

export const player = new Player();
