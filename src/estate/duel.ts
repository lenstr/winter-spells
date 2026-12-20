import { rivals } from "./rivals";

type Phase =
  "choice" | "charge" | "attack" | "counter" | "hurt" | "won" | "lost";
export const goal = 3;

// Each incoming spell gives the player a fresh chance to parry. Progress
// survives a missed parry, and only the flying spell can be reflected.
export class Duel {
  phase: Phase = "choice";
  age = 0;
  hits = 0;
  misses = 0;
  intercepted = 0;
  readonly rival;

  constructor(readonly index: number) {
    this.rival = rivals[index];
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.age = 0;
  }

  start() {
    if (this.phase !== "choice" && this.phase !== "lost") {
      return;
    }
    this.hits = 0;
    this.misses = 0;
    this.enter("charge");
  }

  get windup() {
    return this.rival.windup[this.hits];
  }

  get talking() {
    return (
      this.phase === "choice" || this.phase === "won" || this.phase === "lost"
    );
  }

  get flight() {
    // Give learners a little longer on the next attempt.
    return this.rival.flight + 0.32 * this.misses;
  }

  cast() {
    if (this.phase !== "attack") {
      return false;
    }
    this.intercepted = this.age / this.flight;
    this.hits++;
    this.enter("counter");
    return true;
  }

  tick(dt: number) {
    this.age += dt;
    switch (this.phase) {
      case "charge":
        if (this.age >= this.windup) {
          this.enter("attack");
        }
        break;
      case "attack":
        if (this.age >= this.flight) {
          this.misses++;
          this.enter("hurt");
        }
        break;
      case "counter":
        if (this.age >= 1.06) {
          this.enter(this.hits === goal ? "won" : "charge");
        }
        break;
      case "hurt":
        if (this.age >= 1.25) {
          this.enter(this.misses === goal ? "lost" : "charge");
        }
        break;
    }
  }
}
