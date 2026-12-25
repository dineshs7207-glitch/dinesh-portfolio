import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AppConfig } from '../config';

const KEEP = 120_000;
const MOST = 60;

/** Turns his sentences into sound. Only sentences he has just said can be asked for, so nobody can put words in his mouth. */
@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private readonly lines = new Map<string, Promise<Buffer | undefined>>();
  /** One at a time: the sentence that is needed first should not have to share the processor. */
  private last: Promise<unknown> = Promise.resolve();

  constructor(private readonly config: AppConfig) {}

  /** Starts on a sentence and gives the name it can be heard by. */
  prepare(text: string): string | undefined {
    if (!this.config.voiceUrl || this.lines.size >= MOST) return;
    const id = randomUUID();
    const sound = this.last.then(() => this.speak(text));
    this.last = sound;
    this.lines.set(id, sound);
    setTimeout(() => this.lines.delete(id), KEEP).unref();
    return id;
  }

  hear(id: string) {
    return this.lines.get(id);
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
