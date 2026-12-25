import type { Mood } from '@portfolio/profile';

export type Act = Mood | 'dance' | 'snack' | 'sing';

/** What he gets up to on a call when nobody is talking. */
export const ANTICS: { act: Act; line: string }[] = [
  { act: 'dance', line: "Nobody talking? Then this is my song." },
  { act: 'snack', line: 'Quick, nobody is looking.' },
  { act: 'sing', line: 'La la la. Is this microphone on?' },
];

const LEAVE = 450;

interface Showing {
  act: Act;
  run: number;
  leaving: boolean;
}

/** The moments when he turns into his comic self and back, as in a film. One at a time, wherever he is shown. */
class Face {
  now: Showing | null = null;
  private run = 0;
  private end?: () => void;
  private readonly listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  read = () => this.now;
  private set(now: Showing | null) {
    this.now = now;
    this.listeners.forEach((listener) => listener());
  }

  /** Resolves when he is himself again. */
  show(act: Act, ms = 2100): Promise<void> {
    this.end?.();
    const run = ++this.run;
    this.set({ act, run, leaving: false });
    return new Promise((resolve) => {
      const timer = setTimeout(() => this.clear(), ms);
      this.end = () => {
        clearTimeout(timer);
        this.end = undefined;
        resolve();
      };
    });
  }

  clear() {
    if (!this.now || this.now.leaving) return;
    const { act, run } = this.now;
    this.set({ act, run, leaving: true });
    setTimeout(() => {
      if (run !== this.run) return;
      this.set(null);
      this.end?.();
    }, LEAVE);
  }
}

export const face = new Face();
