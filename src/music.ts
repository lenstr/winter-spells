import type { SoundName } from "../scripts/generate-sound";
import type { Place } from "./rules";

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

export class Music {
  constructor(
    private recording?: OfflineAudioContext,
    private clock?: () => number,
  ) {}

  private master?: GainNode;
  private buffers = new Map<SoundName, AudioBuffer>();
  private ambience = new Map<Background, AudioParam>();
  private lastPlayed = new Map<Effect, number>();
  private place?: Place;
  private muted = false;
  private paused = false;
  private step = 0;
  private windLevel = -1;
  private levitation?: GainNode;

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
    if (!this.master || !buffer) {
      return;
    }
    const ctx = this.master.context;
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    level.gain.value = 0;
    this.ambience.set(name, level.gain);
    source.buffer = buffer;
    source.loop = true;
    source.connect(level).connect(this.master);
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

  play(name: Effect, rate = 1, offsetDb = 0) {
    const buffer = this.buffers.get(name);
    if (!buffer || !this.master || this.muted) {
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
    level.connect(this.master);
    source.start(at);
    if (name === "bell") {
      source.stop(at + 1.65);
    }
    if (name === "lift") {
      this.release();
      this.levitation = level;
    }
  }

  release() {
    this.levitation?.gain.setTargetAtTime(0, this.now, 0.06);
    this.levitation = undefined;
  }

  bell(index: number) {
    // The handbell's lower partial is 2033 Hz. Tune it to G4, B4 and D5.
    const frequency = [392, 493.88, 587.33][index];
    this.play("bell", frequency / bellFundamental);
  }

  book(index: number) {
    this.play("pages", [1, 1.1, 0.96, 1.05, 0.9][index]);
  }

  update({
    place,
    footfall,
    airspeed = 0,
  }: {
    place: Place;
    footfall: boolean;
    airspeed?: number;
  }) {
    if (!this.master) {
      return;
    }
    if (place !== this.place) {
      this.place = place;
      const at = this.now;
      const score = place === "bells" ? -32 : -14;
      this.ambience.get("theme")?.setTargetAtTime(gain(score), at, 0.22);
      this.ambience
        .get("hearth")
        ?.setTargetAtTime(place === "hall" ? 1.2 : 0, at, 0.32);
    }
    const roomWind = { yard: 2, hall: 0, stars: 0.35, bells: 0.75 };
    const wind = roomWind[place] + Math.round(airspeed * 8) * 0.28;
    if (this.windLevel !== wind) {
      this.ambience.get("wind")?.setTargetAtTime(wind, this.now, 0.38);
      this.windLevel = wind;
    }
    if (footfall) {
      const rate = [0.96, 1.08, 1.01, 1.05, 0.92, 1.03][this.step % 6];
      this.play(
        place === "yard" ? "snow" : "floor",
        rate,
        this.step % 2 ? -1.5 : 0,
      );
      this.step++;
    }
  }
}
