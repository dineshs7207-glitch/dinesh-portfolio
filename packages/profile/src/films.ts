import { answerIds } from './answers';
import type { AnswerId } from './lines';

/** Which subject an answer belongs to, whatever words he used for it this time. */
export const answerIdOf = (text: string) => answerIds.get(text);

/** Films are in apps/web/public/films. Every one starts and ends in the pose of still.jpg. */
export const idleFilm = 'idle.mp4';

/** Shot with a moving camera or a second one. The player moves the camera on the others. */
const ownCamera = new Set<AnswerId>(['team', 'contact', 'stack', 'projects', 'site', 'fallback', 'thanks', 'how-are-you', 'hello', 'testing', 'backend']);
export const hasOwnCamera = (id: AnswerId) => ownCamera.has(id);
