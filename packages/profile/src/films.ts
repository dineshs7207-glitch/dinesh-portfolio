import { answerText, type AnswerId } from './answers';
import script from './answers.json';
import { shows } from './tours';

const films = new Map<string, AnswerId>(script.map(({ id, text }) => [text, id]));
const ids = new Map<string, AnswerId>([...films, ...shows.map(({ id, text }): [string, AnswerId] => [text, id])]);

/** Which known answer has exactly these words. */
export const answerIdOf = (text: string) => ids.get(text);
/** The same, for answers that were filmed. An answer is only ever played with its own film. */
export const filmOf = (text: string) => films.get(text);

/** Films are in apps/web/public/films. Every one starts and ends in the pose of still.jpg. */
export const idleFilm = 'idle.mp4';

/** What he does in the big picture on the home page, one after another. Real films of him only. */
export const heroFilms = ['idle.mp4', 'how-are-you.mp4', 'idle.mp4', 'strengths.mp4', 'idle.mp4', 'thanks.mp4'];

/** Shot with a moving camera or a second one. The player moves the camera on the others. */
const ownCamera = new Set<AnswerId>(['team', 'contact', 'stack', 'projects', 'site', 'fallback', 'thanks', 'how-are-you', 'hello', 'testing', 'backend']);
export const hasOwnCamera = (id: AnswerId) => ownCamera.has(id);

export const callGreeting = answerText('greeting')!;
