import { MathUtils } from "three";

// A change of pace only affects the next part of the movement. Recomputing
// the whole phase at the new speed makes even small changes jump late in play.
function cycleClock(restRate: number, speedGain: number) {
  let previous = 0;
  let phase = 0;
  return (time: number, speed: number, tempo = 1) => {
    const dt = MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    phase += dt * (restRate + speed * speedGain) * tempo;
    return phase;
  };
}

export function strideClock() {
  const advance = cycleClock(7.8, 7.8);
  return (time: number, speed: number, glide = 0) =>
    advance(time, speed, 1 - 0.748 * glide);
}

export function strokeClock() {
  return cycleClock(4.24, 1.7);
}
