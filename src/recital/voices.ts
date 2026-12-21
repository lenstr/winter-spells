export type Instrument = "harp" | "organ";

// Phase-aligned harmonics give the two instruments a shared tuning. The
// brass strings have a quick, bright attack. In the organ, a quiet pipe an
// octave higher beats gently against the long, sustained principal.
export function voice(
  bus: GainNode,
  reverb: BiquadFilterNode | undefined,
  start: number,
  instrument: Instrument,
  semitone: number,
  pan: number,
) {
  const ctx = bus.context;
  const harp = instrument === "harp";
  const hz = (harp ? 261.6256 : 130.8128) * 2 ** (semitone / 12);
  const position = ctx.createStereoPanner();
  position.pan.value = pan;
  position.connect(bus);
  if (reverb) {
    const send = ctx.createGain();
    send.gain.value = harp ? 0.21 : 0.29;
    position.connect(send).connect(reverb);
  }

  function partial(ratio: number, strength: number, decay?: number) {
    const pipe = ctx.createOscillator();
    pipe.frequency.value = hz * ratio;
    const amplitude = ctx.createGain();
    const level = amplitude.gain;
    const peak = start + (harp ? 0.004 : 0.034);
    level.setValueAtTime(0, start);
    level.linearRampToValueAtTime(strength, peak);
    if (decay) {
      level.exponentialRampToValueAtTime(0.00005, peak + decay);
    }
    pipe.connect(amplitude).connect(position);
    pipe.start(start);
    if (decay) {
      pipe.stop(peak + decay + 0.01);
    }
    return () => {
      // A quick tap must still have a clear attack before release.
      const off = Math.max(start + 0.093, ctx.currentTime);
      level.setTargetAtTime(0, off, 0.062);
      pipe.stop(off + 0.44);
    };
  }

  if (harp) {
    partial(1, 0.132, 2.82);
    partial(2.001, 0.065, 1.59);
    partial(3.005, 0.031, 0.92);
    partial(5.012, 0.014, 0.37);
    partial(7.025, 0.012, 0.105);
    return;
  }
  const pipes = [
    partial(1, 0.086),
    partial(1.998, 0.036),
    partial(2.004, 0.022),
    partial(3, 0.019),
    partial(4.012, 0.009),
    partial(6, 0.004),
  ];
  return () => {
    for (const stop of pipes) {
      stop();
    }
  };
}
