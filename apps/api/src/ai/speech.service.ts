import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { inviteFor, isSpoken, lineOf, oftenSaid, projects, sayAgain, sentencesIn, thinking } from '@portfolio/profile';
import { randomUUID } from 'node:crypto';
import { AppConfig } from '../config';

const KEEP = 120_000;
const MOST = 60;
const TRY_AGAIN = 20_000;
/** Prepared lines stay, so that they are there at once the next time. Together no more than this. */
const MOST_BYTES = 60_000_000;

/** Turns his sentences into sound. Only sentences he has just said can be asked for, so nobody can put words in his mouth. */
@Injectable()
export class SpeechService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SpeechService.name);
  private readonly lines = new Map<string, Promise<Buffer | undefined>>();
  /** What he says while he thinks. Made once, so that it is there at once. */
  private readonly fillers = new Map<string, { text: string; sound: Buffer }>();
  /** One at a time: the sentence that is needed first should not have to share the processor. */
  private readonly prepared = new Map<string, Promise<Buffer | undefined>>();
  private bytes = 0;
  private last: Promise<unknown> = Promise.resolve();

  constructor(private readonly config: AppConfig) {}

  onApplicationBootstrap() {
    if (this.config.voiceUrl) void this.practise();
  }

  private async practise() {
    const known = new Set([...this.fillers.values()].map(({ text }) => text));
    for (const text of Object.values(thinking).flat()) {
      if (known.has(text)) continue;
      const sound = await this.speak(text);
      if (!sound) return void setTimeout(() => void this.practise(), TRY_AGAIN).unref(); // the voice is still starting
      this.fillers.set(randomUUID(), { text, sound });
    }
    // Both ways he may be asked for them: a whole line, or sentence by sentence in an answer.
    for (const id of [...oftenSaid, ...projects.map((project) => inviteFor(project.id))]) {
      const line = sayAgain(id);
      const { whole, rest } = sentencesIn(line);
      for (const sentence of id.startsWith('did-') ? [line] : [...whole, rest.trim()].filter(Boolean)) await this.line(sentence);
    }
  }

  whileThinking() {
    return [...this.fillers].map(([say, { text }]) => ({ text, say }));
  }

  /** Starts on a sentence and gives the name it can be heard by. */
  prepare(text: string, often = false): string | undefined {
    if (!this.config.voiceUrl || this.lines.size >= MOST) return;
    const id = randomUUID();
    const sound = often ? this.line(text) : this.last.then(() => this.speak(text));
    if (!often) this.last = sound;
    this.lines.set(id, sound);
    setTimeout(() => this.lines.delete(id), KEEP).unref();
    return id;
  }

  /** One of the lines written for him that was never filmed. He says those the same way every time. */
  async known(key: string) {
    const text = lineOf(key);
    if (text && this.config.voiceUrl && !isSpoken(text)) return this.line(text);
  }
  private line(text: string): Promise<Buffer | undefined> {
    const known = this.prepared.get(text);
    if (known) return known;
    const sound = this.last.then(() => this.speak(text));
    this.last = sound;
    this.prepared.set(text, sound);
    void sound.then((made) => {
      if (!made || this.bytes + made.length > MOST_BYTES) this.prepared.delete(text);
      else this.bytes += made.length;
    });
    return sound;
  }

  async hear(id: string) {
    return this.fillers.get(id)?.sound ?? this.lines.get(id);
  }

  private async speak(text: string) {
    try {
      const response = await fetch(`${this.config.voiceUrl}/tts`, {
        method: 'POST',
        body: new URLSearchParams({ text: text.replace(/ē/g, 'ee') }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(String(response.status));
      return withLength(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      this.logger.warn(`No sound: ${(error as Error).message}`);
    }
  }
}

/** A streamed WAV says it is endless, which some browsers refuse. Now that it is complete, its real length goes in. */
function withLength(wav: Buffer) {
  const data = wav.indexOf('data', 12, 'latin1');
  if (wav.toString('latin1', 0, 4) !== 'RIFF' || data < 0) throw new Error('not a WAV file');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.writeUInt32LE(wav.length - data - 8, data + 4);
  return wav;
}
