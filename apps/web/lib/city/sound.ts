/** The sound of the city, made here and now: a far hum, wind, birds by day and crickets at night. Silent until it is asked for. */
export class CitySound {
  private audio?: AudioContext;
  private all?: GainNode;
  private wind?: GainNode;
  private hum?: GainNode;
  private timer?: ReturnType<typeof setTimeout>;
  on = false;

  async toggle() {
    this.on = !this.on;
    if (!this.audio) this.make();
    const { audio, all } = this;
    if (!audio || !all) return this.on;
    if (this.on) await audio.resume();
    all.gain.setTargetAtTime(this.on ? 0.3 : 0, audio.currentTime, 0.4);
    clearTimeout(this.timer);
    if (this.on) this.sing(); else this.timer = setTimeout(() => void audio.suspend(), 1500);
    return this.on;
  }
  /** `near`: from 0, far above, to 1, on the street. */
  private near = 0;
  private hour = 12;
  hear(near: number, hour: number) {
    this.near = near;
    this.hour = hour;
    if (!this.audio || !this.on) return;
    const now = this.audio.currentTime;
    this.hum?.gain.setTargetAtTime(0.05 + near * 0.3, now, 0.8);
    this.wind?.gain.setTargetAtTime(0.16 - near * 0.12, now, 0.8);
  }
  private make() {
    const audio = (this.audio = new AudioContext());
    const all = (this.all = audio.createGain());
    all.gain.value = 0;
    all.connect(audio.destination);
    const long = audio.sampleRate * 4;
    const noise = audio.createBuffer(1, long, audio.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let n = 0; n < long; n++) data[n] = last = last * 0.985 + (Math.random() * 2 - 1) * 0.12;
    // The end runs into the beginning, so that it can go round without a click.
    const seam = audio.sampleRate / 4;
    for (let n = 0; n < seam; n++) data[long - seam + n] = data[long - seam + n] * (1 - n / seam) + data[n] * (n / seam);
    const layer = (type: BiquadFilterType, pitch: number, loud: number) => {
      const source = audio.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      source.loopStart = 0.25;
      const filter = audio.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = pitch;
      const gain = audio.createGain();
      gain.gain.value = loud;
      source.connect(filter).connect(gain).connect(all);
      source.start(0, 0.25);
      return gain;
    };
    this.hum = layer('lowpass', 210, 0.1);
    this.wind = layer('bandpass', 620, 0.12);
  }
  private sing() {
    const { audio, all } = this;
    if (!audio || !all || !this.on) return;
    const night = this.hour < 5.5 || this.hour > 19.5;
    const start = audio.currentTime + 0.05;
    const pitch = night ? 4200 : 1900 + Math.random() * 1500;
    const many = night ? 6 : 2 + Math.floor(Math.random() * 4);
    for (let n = 0; n < many; n++) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const at = start + n * (night ? 0.055 : 0.13);
      tone.frequency.setValueAtTime(pitch * (1 + Math.random() * 0.1), at);
      if (!night) tone.frequency.exponentialRampToValueAtTime(pitch * 1.35, at + 0.07);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime((night ? 0.012 : 0.035) * (0.4 + this.near * 0.6), at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + (night ? 0.045 : 0.1));
      tone.connect(gain).connect(all);
      tone.start(at);
      tone.stop(at + 0.12);
    }
    this.timer = setTimeout(() => this.sing(), night ? 900 + Math.random() * 900 : 1800 + Math.random() * 5000);
  }
  dispose() {
    this.on = false;
    clearTimeout(this.timer);
    void this.audio?.close();
  }
}
