export class Music {
  private ctx?: AudioContext | OfflineAudioContext;
  constructor(
    private recording?: OfflineAudioContext,
    private clock?: () => number,
  ) {}
  private master?: GainNode;
  private nextNote = 0;
  private beat = 0;
  private lastStep = 0;
  muted = false;

  unlock() {
    if (!this.ctx) {
      const ctx = (this.ctx = this.recording ?? new AudioContext());
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.46;
      this.master.connect(ctx.destination);
      const delay = ctx.createDelay();
      const feedback = ctx.createGain();
      feedback.gain.value = 0.18;
      delay.delayTime.value = 0.34;
      this.master.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      feedback.connect(ctx.destination);
    }
    if (!this.recording && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }
  mute(value: boolean) {
    this.muted = value;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(
        value ? 0 : 0.46,
        this.ctx.currentTime,
        0.04,
      );
    }
  }
  private tone(
    hz: number,
    duration: number,
    volume: number,
    wait = 0,
    attack = 0.011,
    type: OscillatorType = "sine",
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) {
      return;
    }
    const at = (this.clock?.() ?? ctx.currentTime) + wait;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(at);
    osc.stop(at + duration + 0.01);
  }
  bell(index: number) {
    const pitch = [392, 493.88, 587.33][index];
    for (const [ratio, amp, time] of [
      [1, 0.49, 2.25],
      [2.003, 0.2, 1.62],
      [2.76, 0.11, 0.73],
      [4.12, 0.08, 0.54],
    ]) {
      this.tone(pitch * ratio, time, amp);
    }
  }
  spark(key = 0) {
    [1, 1.5, 2.5].forEach((ratio, i) =>
      this.tone((523.25 + key * 65.4) * ratio, 0.52, 0.157, i * 0.064),
    );
  }
  miss() {
    this.tone(261, 0.5, 0.18);
    this.tone(196, 0.7, 0.19, 0.15);
  }
  fanfare() {
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98].forEach((hz, i) =>
      this.tone(hz, 1.66, 0.25, i * 0.124),
    );
    this.tone(196, 3.4, 0.15, 0.57, 0.45, "triangle");
  }
  update(walking: boolean, snow: boolean, quiet: boolean) {
    const ctx = this.ctx;
    if (!ctx || this.muted) {
      return;
    }
    const now = this.clock?.() ?? ctx.currentTime;
    if (walking && now > this.lastStep + 0.28) {
      this.lastStep = now;
      const buffer = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * 0.136),
        ctx.sampleRate,
      );
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() - 0.5) * Math.exp((-i * 5) / data.length);
      }
      const step = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      filter.frequency.value = snow ? 1560 : 620;
      filter.type = "lowpass";
      step.buffer = buffer;
      step.connect(filter);
      filter.connect(this.master!);
      step.start(now);
    }
    if (quiet || now < this.nextNote) {
      return;
    }
    this.nextNote = now + 0.443;
    const notes = [
      7, 12, 14, 15, 19, 0, 14, 0, 3, 10, 12, 14, 17, 0, 15, 10, 5, 12, 14, 15,
      20, 19, 17, 0, 3, 10, 15, 14, 12, 7, 0, 0,
    ];
    const base = 220;
    const key = notes[this.beat % 32];
    if (key) {
      this.tone(base * 2 ** (key / 12), 1.85, 0.057, 0, 0.033);
    }
    if (this.beat % 8 === 0) {
      const low = base * 2 ** ([-12, -17, -19, -14][(this.beat / 8) % 4] / 12);
      this.tone(low, 4.7, 0.089, 0, 0.45, "triangle");
      this.tone(1.5 * low, 3.64, 0.045, 0, 0.6);
    }
    this.beat++;
  }
}
