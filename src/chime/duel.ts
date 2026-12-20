export const reflections = 5;
export const protection = 3;
export const chargeTime = 0.86;
export const returnTime = 0.52;
export const vanishTime = 1.24;
export type Phase =
  | "challenge"
  | "charge"
  | "attack"
  | "counter"
  | "hurt"
  | "vanish"
  | "lost"
  | "won";

// Each exchange has one decision. A held key or a second tap cannot
// change the outcome while the reflected spell travels back.
export class EchoDuel {
  phase: Phase = "challenge";
  age = 0;
  hits = 0;
  misses = 0;
  symbol = -1;
  intercepted = 0;

  private enter(phase: Phase) {
    this.phase = phase;
    this.age = 0;
  }

  private charge() {
    // The next sign always changes, even after a missed spell.
    const options = [0, 1, 2].filter((tone) => tone !== this.symbol);
    this.symbol = options[Math.floor(Math.random() * options.length)];
    this.enter("charge");
  }

  start() {
    if (this.phase !== "challenge" && this.phase !== "lost") {
      return;
    }
    this.hits = 0;
    this.misses = 0;
    this.charge();
  }

  get flight() {
    return 4.5 - this.hits * 0.325 + this.misses * 0.6;
  }

  get travel() {
    if (this.phase === "attack") {
      return Math.min(1, this.age / this.flight);
    }
    if (this.phase === "counter") {
      return this.intercepted * Math.max(0, 1 - this.age / returnTime);
    }
    return 0;
  }

  private miss() {
    this.misses++;
    this.enter("hurt");
  }

  cast(tone: number) {
    if (this.phase !== "attack") {
      return;
    }
    if (tone !== this.symbol) {
      this.miss();
      return;
    }
    this.intercepted = this.travel;
    this.hits++;
    this.enter("counter");
  }

  tick(dt: number) {
    this.age += dt;
    switch (this.phase) {
      case "charge":
        if (this.age >= chargeTime) {
          this.enter("attack");
        }
        break;
      case "attack":
        if (this.age >= this.flight) {
          this.miss();
        }
        break;
      case "counter":
        if (this.age >= returnTime + 0.48) {
          if (this.hits === reflections) {
            this.enter("vanish");
          } else {
            this.charge();
          }
        }
        break;
      case "hurt":
        if (this.age >= 1.42) {
          if (this.misses === protection) {
            this.enter("lost");
          } else {
            this.charge();
          }
        }
        break;
      case "vanish":
        if (this.age >= vanishTime) {
          this.enter("won");
        }
        break;
    }
  }
}
