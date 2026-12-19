import type { House } from "./houses";
import {
  channels,
  loadLevels,
  type Channel,
  type Levels,
  type Place,
} from "./rules";

type SoundName = keyof typeof SOUND_FILES;
type Background = "theme" | "wind" | "hearth";
type Effect = Exclude<SoundName, Background>;

// Trim in dB relative to each recording. The quiet floor and snow recordings
// need more gain than the close-up wand and harp.
const trim: Record<Effect, number> = {
  wand: -15,
  bell: 16,
  snow: 6,
  floor: 10,
  pages: -9,
  star: -4,
  lift: -15,
  seal: -14,
  fireworks: 16,
  "voice-wing": 0,
  "voice-grove": 0,
  "voice-star": 0,
  "voice-tide": 0,
};

const bellFundamental = 2033;

function gain(db: number) {
  return 10 ** (db / 20);
}

async function decode(ctx: BaseAudioContext, name: SoundName, url: string) {
  const binary = atob(url.slice(url.indexOf(",") + 1));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const buffer = await ctx.decodeAudioData(bytes.buffer);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    // Soften the isolated pops in the fire and the closing book.
    if (name === "hearth" || name === "pages") {
      const knee = name === "hearth" ? 0.085 : 0.43;
      for (let i = 0; i < samples.length; i++) {
        samples[i] = knee * Math.tanh(samples[i] / knee);
      }
    }
    if (name === "wind" || name === "hearth" || name === "theme") {
      // The ambience is looped. Round the MP3 boundaries to avoid clicks.
      const edge = Math.floor(buffer.sampleRate * 0.012);
      for (let i = 0; i < edge; i++) {
        samples[i] *= i / edge;
        samples[samples.length - 1 - i] *= i / edge;
      }
    }
  }
  return buffer;
}

// A dry sound and a single stereo return keep early reflections intelligible.
// The main theme and looping ambience are already mixed and bypass this bus.
function echoes(master: GainNode) {
  const ctx = master.context;
  const convolution = ctx.createConvolver();
  const rolloff = ctx.createBiquadFilter();
  rolloff.type = "lowpass";
  rolloff.frequency.value = 4760;
  rolloff.Q.value = 0.1;
  const sampleRate = ctx.sampleRate;
  const impulse = ctx.createBuffer(2, Math.ceil(sampleRate * 1.12), sampleRate);
  for (let ear = 0; ear < 2; ear++) {
    const response = impulse.getChannelData(ear);
    let seed = 8129 + ear * 734;
    for (let i = 0; i < response.length; i++) {
      const dt = i / sampleRate;
      if (dt < 0.043) {
        continue;
      }
      seed = (seed * 16807) % 2147483647;
      const noise = seed / 1073741824 - 1;
      response[i] = 0.028 * noise * Math.exp(-dt * 5.96);
    }
    const early =
      ear === 0 ? [0.027, 0.043, 0.073, 0.085] : [0.031, 0.039, 0.064, 0.092];
    for (const [index, delay] of early.entries()) {
      response[Math.round(delay * sampleRate)] = 0.71 * Math.pow(0.64, index);
    }
  }
  convolution.normalize = false;
  convolution.buffer = impulse;
  rolloff.connect(convolution).connect(master);
  return rolloff;
}

export class Music {
  constructor(
    private recording?: OfflineAudioContext,
    private clock?: () => number,
  ) {}

  private master?: GainNode;
  private levels = loadLevels();
  private buses?: Record<Channel, GainNode>;

  setLevels(levels: Levels) {
    this.levels = { ...levels };
    if (!this.buses) {
      return;
    }
    for (const channel of channels) {
      const amount = this.levels[channel] / 100;
      this.buses[channel].gain.setTargetAtTime(
        amount * amount,
        this.now,
        0.026,
      );
    }
  }
  private reflection?: BiquadFilterNode;
  private wingPressure?: AudioParam;
  private edgePressure?: AudioParam;
  private glideLevel = 0;
  private strokeLevel = 0;
  private buffers = new Map<SoundName, AudioBuffer>();
  private ambience = new Map<Background, AudioParam>();
  private lastPlayed = new Map<Effect, number>();
  private place?: Place | "cottage";
  private muted = false;
  private paused = false;
  private step = 0;
  private windLevel = -1;
  private levitation?: GainNode;
  private voice?: AudioBufferSourceNode;

  async prepare() {
    // Decode before the first gesture without opening the speakers.
    const decoder = this.recording ?? new OfflineAudioContext(1, 1, 44100);
    await Promise.all(
      Object.entries(SOUND_FILES).map(async ([id, url]) => {
        const name = id as SoundName;
        const buffer = await decode(decoder, name, url);
        this.buffers.set(name, buffer);
      }),
    );
  }

  private get now() {
    return this.clock?.() ?? this.master?.context.currentTime ?? 0;
  }

  unlock() {
    if (!this.master && this.buffers.size) {
      const ctx = this.recording ?? new AudioContext();
      this.master = ctx.createGain();
      this.master.gain.value = this.muted || this.paused ? 0 : 1;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -6;
      compressor.knee.value = 6;
      compressor.ratio.value = 10;
      this.master.connect(compressor).connect(ctx.destination);
      // Keep relative levels between rooms and route reverberation through
      // the same volume control as its dry source.
      this.buses = {
        score: ctx.createGain(),
        environment: ctx.createGain(),
        effects: ctx.createGain(),
      };
      for (const channel of channels) {
        const bus = this.buses[channel];
        bus.gain.value = (this.levels[channel] / 100) ** 2;
        bus.connect(this.master);
      }
      this.reflection = echoes(this.buses.effects);
      this.loop("theme");
      this.loop("wind");
      this.loop("hearth");
    }
    const ctx = this.master?.context;
    if (ctx && ctx instanceof AudioContext && ctx.state === "suspended") {
      void ctx.resume();
    }
  }

  private loop(name: Background) {
    const buffer = this.buffers.get(name);
    if (!this.master || !this.buses || !buffer) {
      return;
    }
    const ctx = this.master.context;
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    level.gain.value = 0;
    this.ambience.set(name, level.gain);
    source.buffer = buffer;
    source.loop = true;
    source
      .connect(level)
      .connect(name === "theme" ? this.buses.score : this.buses.environment);
    if (name === "wind") {
      const gust = ctx.createBiquadFilter();
      gust.type = "bandpass";
      gust.frequency.value = 387;
      gust.Q.value = 0.52;
      const pressure = ctx.createGain();
      this.wingPressure = pressure.gain;
      pressure.gain.value = 0;
      source.connect(gust).connect(pressure).connect(this.buses.environment);
      // A thin band of the wind recording follows the speed of the runner
      // over the ice. It belongs to the same channel as normal footsteps.
      const blade = ctx.createBiquadFilter();
      blade.type = "bandpass";
      blade.frequency.value = 2239;
      blade.Q.value = 0.73;
      const skate = ctx.createGain();
      skate.gain.value = 0;
      this.edgePressure = skate.gain;
      source.connect(blade).connect(skate).connect(this.buses.effects);
    }
    source.start(this.now);
  }

  private fadeMaster() {
    this.master?.gain.setTargetAtTime(
      this.muted || this.paused ? 0 : 1,
      this.now,
      0.025,
    );
  }

  mute(value: boolean) {
    this.muted = value;
    this.fadeMaster();
  }

  pause(value: boolean) {
    if (this.paused !== value) {
      this.paused = value;
      this.fadeMaster();
    }
  }

  announce(house: House) {
    this.stopCall();
    this.voice = this.play(`voice-${house.id}`);
  }
  stopCall() {
    this.voice?.stop();
    this.voice = undefined;
  }

  play(name: Effect, rate = 1, offsetDb = 0, pan = 0) {
    const buffer = this.buffers.get(name);
    if (!buffer || !this.master || !this.buses || this.muted) {
      return;
    }
    const at = this.now;
    const last = this.lastPlayed.get(name) ?? -Infinity;
    if (at - last < (name === "bell" ? 0.045 : 0.095)) {
      return;
    }
    this.lastPlayed.set(name, at);
    const ctx = this.master.context;
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    level.gain.setValueAtTime(gain(trim[name] + offsetDb), at);
    if (name === "bell") {
      // The unfiltered upper partials overpower the note and can mask the next strike.
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = bellFundamental * rate * 1.1;
      tone.Q.value = 3;
      source.connect(tone).connect(level);
      level.gain.setTargetAtTime(0, at + 0.25, 0.22);
    } else {
      source.connect(level);
    }
    if (pan !== 0) {
      const panNode = ctx.createStereoPanner();
      panNode.pan.value = pan;
      level.connect(panNode).connect(this.buses.effects);
    } else {
      level.connect(this.buses.effects);
    }
    if (this.place && this.place !== "yard" && this.reflection) {
      const wet = ctx.createGain();
      wet.gain.value = {
        hall: 0.226,
        bells: 0.137,
        stars: 0.208,
        cottage: 0.075,
      }[this.place];
      level.connect(wet).connect(this.reflection);
    }
    source.start(at);
    if (name === "bell") {
      source.stop(at + 1.65);
    }
    if (name === "lift") {
      this.release();
      this.levitation = level;
    }
    return source;
  }

  release() {
    this.levitation?.gain.setTargetAtTime(0, this.now, 0.06);
    this.levitation = undefined;
  }

  bell(index: number) {
    // The handbell's lower partial is 2033 Hz. Tune it to G4, B4 and D5.
    const frequency = [392, 493.88, 587.33][index];
    this.play("bell", frequency / bellFundamental, 0, (index - 1) * 0.43);
  }

  book(index: number) {
    this.play("pages", [1, 1.1, 0.96, 1.05, 0.9][index]);
  }

  update({
    place,
    footfall,
    landed = false,
    airspeed = 0,
    cottage = false,
    downstroke = 0,
    ice = false,
    snowy = place === "yard" && !cottage,
    glide = 0,
  }: {
    place: Place;
    footfall: boolean;
    landed?: boolean;
    airspeed?: number;
    cottage?: boolean;
    downstroke?: number;
    ice?: boolean;
    snowy?: boolean;
    glide?: number;
  }) {
    if (!this.master) {
      return;
    }
    const setting = cottage ? "cottage" : place;
    if (setting !== this.place) {
      this.place = setting;
      const at = this.now;
      const score = place === "bells" ? -32 : -14;
      this.ambience.get("theme")?.setTargetAtTime(gain(score), at, 0.22);
      this.ambience
        .get("hearth")
        ?.setTargetAtTime(
          cottage ? 1.52 : place === "hall" ? 1.2 : 0,
          at,
          0.32,
        );
    }
    const roomWind = { yard: 2, hall: 0, stars: 0.35, bells: 0.75 };
    const wind = cottage
      ? 0.12
      : roomWind[place] + Math.round(airspeed * 8) * 0.28;
    if (this.windLevel !== wind) {
      this.ambience.get("wind")?.setTargetAtTime(wind, this.now, 0.38);
      this.windLevel = wind;
    }
    const pressure = Math.round(12 * downstroke) * 0.413;
    if (pressure !== this.strokeLevel) {
      this.strokeLevel = pressure;
      this.wingPressure?.setTargetAtTime(
        pressure,
        this.now,
        pressure ? 0.048 : 0.156,
      );
    }
    const sliding = ice ? Math.round(glide * 12) / 12 : 0;
    if (this.glideLevel !== sliding) {
      this.edgePressure?.setTargetAtTime(sliding * 2.7, this.now, 0.083);
      this.glideLevel = sliding;
    }
    if (landed) {
      this.play(snowy ? "snow" : "floor", ice ? 1.05 : 0.84, ice ? -2 : 0);
    } else if (footfall) {
      const rate = [0.96, 1.08, 1.01, 1.05, 0.92, 1.03][this.step % 6];
      this.play(
        snowy ? "snow" : "floor",
        ice ? rate * 1.24 : rate,
        (this.step % 2 ? -2.25 : -0.75) - (ice ? 2.16 + 4.4 * glide : 0),
        this.step % 2 ? 0.113 : -0.113,
      );
      this.step++;
    }
  }
}
