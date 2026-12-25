import { wantsToWatch } from '@portfolio/profile';

/** The card in the middle of the deck, when the deck is on the screen. "all" is the one that leads to every project. */
export function cardInFront(): string | undefined {
  const card = document.querySelector<HTMLElement>('main .deck li[data-active=true] [data-project]');
  const box = card?.getBoundingClientRect();
  return box && box.top < innerHeight * 0.75 && box.bottom > innerHeight * 0.25 ? card!.dataset.project : undefined;
}

export const lately: {
  /** The last project that was open, so that "next" goes on from there. */
  project?: string;
  /** The one he is opening. It counts as open while its page is still on the way, and he doesn't introduce it twice. */
  opening?: string;
  /** What he talked about last, for "take me there". */
  about?: string;
  /** What he said last, when that was part of showing the visitor around. The server only knows what was asked and answered. */
  said?: string;
} = {};

/** What "this" can mean when nothing is open. */
export function pointedAt(question: string): string | undefined {
  if (!wantsToWatch(question) && !/\b(this|that|the) (one|project|app|website)\b|\b(explain|about|open|into|see) (this|that|it)\b/i.test(question)) return;
  const card = cardInFront();
  return card === 'all' ? undefined : card;
}
