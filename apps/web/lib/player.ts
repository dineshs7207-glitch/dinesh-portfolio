import { idleFilms, takesOf } from '@portfolio/profile';

const FADE = 260;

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
  private readonly last = new Map<string, string>();
  private run = 0;
  private finish?: () => void;
  private silent = false;
  private readonly listeners = new Set<() => void>();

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
    if (!this.finish && (!this.front || this.front.paused)) this.idle();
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
      if (!document.hidden && !this.finish) this.idle();
    });
  }

  private place() {
    const slot = this.slots.at(-1);
    if (!slot) {
      if (this.silent) this.stop();
      if (this.finish) document.body.append(this.box!); // between two pictures he keeps talking, out of sight
      else this.box!.remove();
      this.box!.hidden = Boolean(this.finish);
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
    for (const video of this.videos) {
      video.muted = false;
      void video.play().catch(() => undefined);
      video.muted = true;
      if (video !== this.front) video.pause();
    }
  }

  /** Never the same film twice in a row when there is another. */
  private pick(key: string, takes: string[]) {
    const fresh = takes.filter((take) => take !== this.last.get(key));
    const take = (fresh.length ? fresh : takes)[Math.floor(Math.random() * (fresh.length || takes.length))];
    this.last.set(key, take);
    return take;
  }

  /** Loads a film behind the one on show, then fades to it. */
  private async show(file: string, sound: boolean, live: () => boolean) {
    const next = this.videos.find((video) => video !== this.front)!;
    const before = this.front;
    next.src = `/films/${file}`;
    next.muted = !sound;
    next.currentTime = 0;
    await next.play();
    if (!live()) {
      if (next !== this.front) next.pause();
      return null;
    }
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
    if (!idleFilms.length || !this.slots.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return this.rest();
    const run = ++this.run;
    const live = () => run === this.run;
    void this.show(this.pick('idle', idleFilms), false, live)
      .then((video) => {
        if (video) video.onended = () => live() && this.idle();
      })
      .catch(() => live() && this.rest());
  }

  /** Back to the photo underneath. */
  private rest() {
    if (!this.front) return;
    delete this.front.dataset.on;
    this.front.pause();
    this.front = undefined;
  }

  /** Resolves with true when the answer has been said or stopped, false when there is no film of it. */
  async play(text: string, { sound, onStart, onSentence }: Options): Promise<boolean> {
    this.stop();
    const takes = takesOf(text);
    const still = !sound && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!takes.length || still || (!sound && !this.slots.length)) return false;
    this.build();
    const run = ++this.run;
    const live = () => run === this.run;
    const ended = new Promise<void>((resolve) => (this.finish = resolve));
    let video: HTMLVideoElement | null;
    try {
      video = await this.show(this.pick(text, takes), sound, live);
    } catch {
      if (!live()) return true;
      this.finish = undefined;
      this.idle();
      return false;
    }
    if (!video) return true; // stopped while it was loading
    onStart?.();
    this.setSilent(!sound);

    const parts = sentences(text);
    let shown = -1;
    video.ontimeupdate = () => {
      if (!live() || !video.duration) return;
      let at = (video.currentTime / video.duration) * text.length;
      let i = 0;
      while (i < parts.length - 1 && at > parts[i].length) at -= parts[i++].length;
      if (i !== shown) onSentence?.(parts[(shown = i)]);
    };
    video.onended = video.onerror = () => live() && this.done();
    await ended;
    return true;
  }

  private done() {
    const finish = this.finish;
    this.finish = undefined;
    this.setSilent(false);
    this.idle();
    finish?.();
  }

  stop() {
    if (this.finish) this.done();
  }

  /** Starts a silent answer again from the top, with its sound. */
  hear() {
    if (!this.silent || !this.front) return;
    this.front.currentTime = 0;
    this.front.muted = false;
    this.setSilent(false);
  }
}

export const player = new Player();
