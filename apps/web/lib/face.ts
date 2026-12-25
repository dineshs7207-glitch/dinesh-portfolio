import type { Mood } from '@portfolio/profile';

export type Act = Mood | 'dance' | 'snack' | 'sing';

/** What he gets up to on a call when nobody is talking. None comes back before all of them have been seen. */
export const ANTICS: { act: Act; line: string }[] = [
  { act: 'dance', line: 'Nobody talking? Then this is my song.' },
  { act: 'snack', line: 'Quick, nobody is looking.' },
  { act: 'sing', line: 'La la la. Is this microphone on?' },
  { act: 'shrug', line: 'Did I say something wrong?' },
  { act: 'sweat', line: 'This silence feels like a production release.' },
  { act: 'laugh', line: 'Sorry, I just remembered a bug from 2021.' },
  { act: 'shock', line: 'Wait, are you still there?' },
  { act: 'dance', line: 'I do weddings too. Not well.' },
  { act: 'snack', line: 'It is a very small cookie. It hardly counts.' },
  { act: 'sing', line: 'This next one is called "Waiting for input".' },
  { act: 'laugh', line: 'You have a very good listening face.' },
  { act: 'shrug', line: 'We can also just sit here. It is a nice sofa.' },
  { act: 'sweat', line: 'Is it me, or is the server room warm today?' },
  { act: 'dance', line: 'My code review of this dance: needs changes.' },
];
export const PAUSED = [
  'It went quiet, so I paused the call. Carry on whenever you like.',
  'I will wait here with the microphone off. Press carry on when you are back.',
  'Taking a short break until you need me.',
  'Paused, so nobody is listening to your kitchen. Carry on when you like.',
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
