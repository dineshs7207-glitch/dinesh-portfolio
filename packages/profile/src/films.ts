import { person } from './facts';
import { ABOUT_ME } from './answers';

/** Dinesh on film. Files are in apps/web/public/films and every one starts and ends in the pose of still.jpg. */
export const idleFilms = ['idle-1.mp4'];

/** Word for word what each film says, with its takes. Change the words and the film must be made again. */
export const answerFilms: { text: string; takes: string[] }[] = [
  { text: person.callGreeting, takes: ['greeting-1.mp4'] },
  { text: ABOUT_ME, takes: ['about-1.mp4'] },
];

/** The takes for exactly these words, so an answer can never be mouthed wrongly. */
export const takesOf = (text: string) => answerFilms.find((film) => film.text === text)?.takes ?? [];
