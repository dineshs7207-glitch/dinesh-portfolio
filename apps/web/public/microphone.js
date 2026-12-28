/** Hands on what the microphone hears, about 25 times a second. */
registerProcessor('microphone', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.piece = new Float32Array(Math.round(sampleRate / 25));
    this.at = 0;
  }
  process([[sound]]) {
    if (sound) for (const value of sound) {
      this.piece[this.at++] = value;
      if (this.at < this.piece.length) continue;
      this.port.postMessage(this.piece);
      this.at = 0;
    }
    return true;
  }
});
