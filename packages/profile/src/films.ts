import { answerText, type AnswerId } from './answers';
import script from './answers.json';

const ids = new Map<string, AnswerId>(script.map(({ id, text }) => [text, id]));

/** Which filmed answer has exactly these words. An answer is only ever played with its own film. */
export const answerIdOf = (text: string) => ids.get(text);

/** Films are in apps/web/public/films. Every one starts and ends in the pose of still.jpg. */
export const idleFilm = 'idle.mp4';

/** Shot with a moving camera or a second one. The player moves the camera on the others. */
const ownCamera = new Set<AnswerId>(['team', 'contact', 'stack', 'projects', 'site', 'fallback', 'thanks', 'how-are-you', 'hello', 'testing', 'backend']);
export const hasOwnCamera = (id: AnswerId) => ownCamera.has(id);

export const callGreeting = answerText('greeting')!;
