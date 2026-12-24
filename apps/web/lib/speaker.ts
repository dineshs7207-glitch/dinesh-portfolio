/** Voices to use when the visitor's device has them, best first. Any English voice is the fallback. */
const PREFERRED = [/Prabhat/i, /Rishi/i, /Ravi/i, /Andrew/i, /Guy/i, /Daniel/i];

function pickVoice() {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  for (const name of PREFERRED) {
    const match = voices.find((v) => name.test(v.name));
    if (match) return match;
  }
  return voices.find((v) => v.default) ?? voices[0] ?? null;
}

/** Reads an answer aloud, sentence by sentence, while it is still arriving. */
export class Speaker {
  private said = 0;
  private text = '';
  private readonly queue = new Set<() => void>();
  private waiting: (() => void)[] = [];

  constructor(private readonly onStart: (sentence: string) => void) {}

  /** Browsers only allow speech that began with a tap, so call this from the tap itself. */
  unlock() {
    if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
  }

  /** `answer` is the whole text so far. Speaks the sentences that are complete. */
  feed(answer: string, finished: boolean) {
    if (!answer.startsWith(this.text)) this.said = 0; // an error message replaced the answer
    this.text = finished ? '' : answer;
    const rest = answer.slice(this.said);
    const ready = finished ? rest : (rest.match(/^[\s\S]*[.!?](?=\s)/)?.[0] ?? '');
    this.said = finished ? 0 : this.said + ready.length;
    for (const sentence of ready.match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/g) ?? []) if (sentence.trim()) this.speak(sentence.trim());
  }

  private speak(sentence: string) {
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(sentence);
    let watchdog: ReturnType<typeof setTimeout>;
    const done = () => {
      clearTimeout(watchdog);
      if (this.queue.delete(done) && !this.queue.size) this.settle();
    };
    // Some browsers never report the end of a sentence. Without this the call would wait for ever.
    const guard = () => (watchdog = setTimeout(done, 4000 + sentence.length * 130));
    utterance.voice = pickVoice();
    utterance.lang = utterance.voice?.lang ?? 'en-US';
    utterance.onstart = () => {
      clearTimeout(watchdog);
      guard();
      if (this.queue.has(done)) this.onStart(sentence);
    };
    utterance.onend = utterance.onerror = done;
    this.queue.add(done);
    if (this.queue.size === 1) guard();
    speechSynthesis.speak(utterance);
  }

  private settle() {
    const waiting = this.waiting;
    this.waiting = [];
    waiting.forEach((resolve) => resolve());
  }

  /** Resolves when everything has been said, or when it is stopped. */
  quiet() {
    return this.queue.size ? new Promise<void>((resolve) => this.waiting.push(resolve)) : Promise.resolve();
  }

  stop() {
    this.said = 0;
    this.text = '';
    this.queue.clear();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.settle();
  }
}
