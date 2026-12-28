import type { Recognition, Results } from './recognition';

/** What the server expects. */
const RATE = 16_000;
const ADDRESS = '/api/interviews/hearing';
/** Seconds. */
const BEFORE = 0.4; // kept from before he noticed that somebody speaks, or the first letter is lost
const PAUSE = 0.55; // so much silence ends a piece of a sentence
const VOICED = 0.12; // shorter than that is a click or a cough
const LONGEST = 20;
const EVERY = 0.6; // how often the words so far are fetched

type Listener = (sound: Float32Array, rate: number) => void;

/** The visitor's microphone. During a call it stays open, because some browsers go deaf when it is opened again and again. */
class Microphone {
  private context?: AudioContext;
  private stream?: MediaStream;
  private opening?: Promise<void>;
  private readonly listeners = new Set<Listener>();
  /** Open for a whole call, and not only for one sentence. */
  kept = false;

  /** Safari only lets sound be worked with when it was woken by a tap, so this has to be called in one. */
  wake() {
    this.context ??= new AudioContext();
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
  }

  open(): Promise<void> {
    this.wake();
    const alive = this.stream?.getAudioTracks().some(({ readyState }) => readyState === 'live');
    if (!alive) this.opening = undefined;
    return (this.opening ??= this.connect().catch((error) => {
      this.opening = undefined;
      throw error;
    }));
  }

  private async connect() {
    const context = this.context!;
    // Without his own voice from the speaker, so that he can be interrupted on a phone too.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (this.context !== context) return stream.getTracks().forEach((track) => track.stop()); // hung up meanwhile
    this.stream = stream;
    await context.audioWorklet.addModule('/microphone.js');
    const ear = new AudioWorkletNode(context, 'microphone', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    ear.port.onmessage = ({ data }: MessageEvent<Float32Array>) => this.listeners.forEach((listen) => listen(data, context.sampleRate));
    context.createMediaStreamSource(stream).connect(ear);
    ear.connect(context.destination); // it plays nothing, but Safari only runs what leads to the speaker
    await context.resume().catch(() => undefined);
  }

  listen(listener: Listener) {
    this.listeners.add(listener);
    this.rest(false);
  }
  unlisten(listener: Listener) {
    this.listeners.delete(listener);
    if (!this.kept && !this.listeners.size) this.close();
  }
  /** Muted or paused: nothing is heard, and the browser shows it. */
  rest(resting: boolean) {
    this.stream?.getAudioTracks().forEach((track) => (track.enabled = !resting));
  }

  close() {
    this.kept = false;
    this.stream?.getTracks().forEach((track) => track.stop());
    void this.context?.close().catch(() => undefined);
    this.stream = this.context = this.opening = undefined;
  }
}
export const microphone = new Microphone();

const loudness = (sound: Float32Array) => Math.sqrt(sound.reduce((sum, value) => sum + value * value, 0) / sound.length);

/** 16-bit sound at the rate the server wants. Each new value is the average of the ones it stands for. */
export function packed(pieces: Float32Array[], rate: number): Int16Array<ArrayBuffer> {
  const whole = new Float32Array(pieces.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const piece of pieces) {
    whole.set(piece, at);
    at += piece.length;
  }
  const step = rate / RATE;
  const out = new Int16Array(Math.floor(whole.length / step));
  for (let i = 0; i < out.length; i++) {
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = from; j < to; j++) sum += whole[j];
    out[i] = Math.max(-1, Math.min(1, sum / (to - from))) * 0x7fff;
  }
  return out;
}

/** Listens like the browser's own speech recognition, but in every browser: the words are found on our own server. */
export class ServerRecognition implements Recognition {
  lang = 'en-US';
  interimResults = true;
  maxAlternatives = 1;
  continuous = false;
  onresult: Recognition['onresult'] = null;
  onerror: Recognition['onerror'] = null;
  onend: Recognition['onend'] = null;
  onspeechstart: Recognition['onspeechstart'] = null;

  private on = false;
  /** Pieces that are finished, in the order they were said. */
  private readonly said: string[] = [];
  private now = '';
  private sound: Float32Array[] = [];
  private length = 0; // seconds in `sound`
  private speaking = false;
  private voiced = 0;
  private silent = 0;
  private noise = 0.004; // how loud the room is when nobody speaks
  private asked = 0;
  private asking?: AbortController;
  private waiting = 0; // finished pieces whose words are on their way
  private told = 0;
  private misses = 0;

  start() {
    this.on = true;
    microphone.open().then(
      () => this.on && microphone.listen(this.hear),
      (error: Error) => this.fail(error.name === 'NotAllowedError' || error.name === 'SecurityError' ? 'not-allowed' : 'audio-capture'),
    );
  }
  stop() {
    if (this.speaking) this.finish(16_000);
    else this.end();
  }
  abort() {
    this.end();
  }

  private end() {
    if (!this.on) return;
    this.on = false;
    this.asking?.abort();
    microphone.unlisten(this.hear);
    this.onend?.();
  }
  private fail(error: string) {
    if (!this.on) return;
    this.onerror?.({ error });
    this.end();
  }

  private readonly hear: Listener = (sound, rate) => {
    const seconds = sound.length / rate;
    const loud = loudness(sound);
    const voice = loud > Math.max(0.007, this.noise * (this.speaking ? 2 : 2.8));
    // The room gets louder slowly and quieter at once.
    this.noise = loud < this.noise ? this.noise * 0.7 + loud * 0.3 : Math.min(0.05, this.noise * (voice ? 1.002 : 1.03));
    this.sound.push(sound);
    this.length += seconds;
    this.voiced = voice ? this.voiced + seconds : this.speaking ? this.voiced : 0;
    this.silent = voice ? 0 : this.silent + seconds;

    if (!this.speaking) {
      while (this.length - seconds > BEFORE + this.voiced) this.length -= this.sound.shift()!.length / rate;
      if (this.voiced < VOICED) return this.stillThere();
      this.speaking = true;
      this.asked = this.length;
      this.onspeechstart?.();
    }
    if (this.silent >= PAUSE || this.length >= LONGEST) return this.finish(rate);
    if (!this.asking && this.interimResults && this.length - this.asked >= Math.max(EVERY, this.length * 0.15)) {
      this.asked = this.length;
      const asking = (this.asking = new AbortController());
      void this.words(rate, asking.signal).then((text) => {
        if (this.asking !== asking) return;
        this.asking = undefined;
        if (text) this.tell((this.now = text));
      });
    }
    this.stillThere();
  };

  /** While they talk, or the words are on their way, whoever listens must not think that they have finished. */
  private stillThere() {
    if ((this.speaking && !this.silent) || this.waiting) if (Date.now() - this.told > 300 && (this.now || this.said.length)) this.tell(this.now);
  }

  private finish(rate: number) {
    this.asking?.abort();
    this.asking = undefined;
    const at = this.said.push(this.now) - 1;
    this.now = '';
    this.waiting++;
    const words = this.words(rate);
    this.speaking = false;
    this.sound = [];
    this.length = this.voiced = this.silent = 0;
    void words.then((text) => {
      this.waiting--;
      if (text !== undefined) this.said[at] = text;
      if (this.said.some(Boolean)) this.tell(this.now);
      if (!this.continuous && this.said[at] && !this.speaking && !this.waiting) this.end();
    });
  }

  private tell(now: string) {
    if (!this.on) return;
    this.told = Date.now();
    const results: Results = [
      ...this.said.filter(Boolean).map((transcript) => Object.assign([{ transcript }], { isFinal: !this.speaking && !this.waiting })),
      ...(now ? [Object.assign([{ transcript: now }], { isFinal: false })] : []),
    ];
    this.onresult?.({ results });
  }

  private async words(rate: number, signal?: AbortSignal): Promise<string | undefined> {
    try {
      const response = await fetch(ADDRESS, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: packed(this.sound, rate), signal: signal ?? AbortSignal.timeout(9000) });
      if (!response.ok) throw new Error(String(response.status));
      this.misses = 0;
      return ((await response.json()) as { text: string }).text;
    } catch {
      if (!signal && ++this.misses >= 2) this.fail('network');
    }
  }
}

let ready: Promise<boolean> | undefined;
/** Whether our server can listen. */
export const serverHears = () =>
  (ready ??= fetch(ADDRESS, { signal: AbortSignal.timeout(3000) })
    .then((response) => (response.ok ? (response.json() as Promise<{ ready: boolean }>) : { ready: false }))
    .then(({ ready: can }) => can, () => false)
    .then((can) => {
      if (!can) ready = undefined; // it may only be starting
      return can;
    }));
