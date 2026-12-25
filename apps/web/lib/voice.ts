import { lineKey, partsOf } from '@portfolio/profile';

/** Lines that were written for him but never filmed: his voice for them comes from the server, once for each line. */
const sounds = new Map<string, Promise<Blob | undefined>>();

/** The sound of a line, or nothing when it was filmed or there is no voice. Calling it early makes it ready in time. */
export function voiceOf(text: string): Promise<Blob | undefined> {
  const known = sounds.get(text);
  if (known) return known;
  const key = lineKey(text);
  if (!key || partsOf(text).some(({ film }) => film)) return Promise.resolve(undefined);
  const sound = fetch(`/api/interviews/speech/line/${key.replace('#', '.')}`)
    .then((response) => (response.status === 200 ? response.blob() : undefined))
    .catch(() => undefined);
  sounds.set(text, sound);
  void sound.then((made) => made ?? sounds.delete(text));
  return sound;
}
