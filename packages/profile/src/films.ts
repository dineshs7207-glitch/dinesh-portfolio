import { answerIds } from './answers';
import type { AnswerId } from './lines';

/** Which subject an answer belongs to, whatever words he used for it this time. */
export const answerIdOf = (text: string) => answerIds.get(text);

/** Films are in apps/web/public/films. Every one starts and ends in the pose of still.jpg. */
export const idleFilm = 'idle.mp4';

/**
 * The big picture on the home page. He never moves his lips there, because nobody can hear him: these are the quiet
 * moments of his films, one expression each, with something he has done in between. Add new films of him here.
 */
export interface Moment {
  film?: string;
  from?: number;
  to?: number;
  /** Below 1 is slow motion. */
  rate?: number;
  /** Or a picture of something he has done. */
  show?: 'badges' | 'cafe' | 'degrees' | 'numbers';
}
export const heroMoments: Moment[] = [
  { film: 'idle.mp4' },
  { show: 'badges' },
  { film: 'contact.mp4', from: 4.95, to: 6.1, rate: 0.5 },
  { show: 'cafe' },
  { film: 'thanks.mp4', from: 9, to: 10.9, rate: 0.6 },
  { show: 'degrees' },
  { film: 'strengths.mp4', from: 13.15, to: 14, rate: 0.45 },
  { show: 'numbers' },
];

/** Shot with a moving camera or a second one. The player moves the camera on the others. */
const ownCamera = new Set<AnswerId>(['team', 'contact', 'stack', 'projects', 'site', 'fallback', 'thanks', 'how-are-you', 'hello', 'testing', 'backend']);
export const hasOwnCamera = (id: AnswerId) => ownCamera.has(id);
