import { houses, type House } from "./houses";

// Three places per table are for the draw. Each table keeps a place free
// for the player, even if everyone drawn before them picked the same house.
export const playerTurn = 2;
export const pupilCount = 9;
export const partySize = pupilCount + 1;
export const arrival = 2.36;
export const decision = 1.94;
export const stand = 0.68;
export const walk = 3.03;
export const settle = 0.62;
export const farewell = 2.6;
export const stages = {
  opening: Infinity,
  waiting: Infinity,
  arrival,
  choice: Infinity,
  decision,
  stand,
  walk,
  settle,
  farewell,
  done: Infinity,
};
export type Stage = keyof typeof stages;
export type Assignment = { house: House; seat: number };

export class Procession {
  stage: Stage = "opening";
  elapsed = 0;
  turn = 0;
  seats: (Assignment | undefined)[] = [];
  constructor(random = Math.random) {
    const pool = houses.flatMap((house) => [house, house, house]);
    const counts = new Map<House, number>();
    for (let i = 0; i < partySize; i++) {
      if (i === playerTurn) {
        this.seats.push(undefined);
        continue;
      }
      const index = Math.floor(random() * pool.length);
      const [house] = pool.splice(index, 1);
      const seat = (counts.get(house) ?? 0) + 1;
      counts.set(house, seat);
      this.seats.push({ house, seat });
    }
  }
  get player() {
    return this.turn === playerTurn;
  }
  get current() {
    return this.seats[this.turn];
  }
  get announced() {
    return ["decision", "stand", "walk", "settle"].includes(this.stage)
      ? this.current
      : undefined;
  }
  private enter(stage: Stage) {
    this.stage = stage;
    this.elapsed = 0;
  }
  advance() {
    if (this.stage === "opening" || this.stage === "waiting") {
      this.enter("arrival");
    }
  }
  invitePlayer() {
    if (this.turn < playerTurn || this.stage === "waiting") {
      this.turn = playerTurn;
      this.enter("arrival");
    }
  }
  choose(house: House) {
    if (this.stage === "choice") {
      this.seats[this.turn] = { house, seat: 0 };
      this.enter("decision");
    }
  }
  update(dt: number) {
    this.elapsed += dt;
    if (this.elapsed < stages[this.stage]) {
      return;
    }
    switch (this.stage) {
      case "arrival":
        this.enter(this.player ? "choice" : "decision");
        break;
      case "decision":
        this.enter("stand");
        break;
      case "stand":
        this.enter("walk");
        break;
      case "walk":
        this.enter("settle");
        break;
      case "settle":
        if (this.turn + 1 === partySize) {
          this.enter("farewell");
        } else {
          this.turn++;
          this.enter(this.player ? "waiting" : "arrival");
        }
        break;
      case "farewell":
        this.enter("done");
        break;
    }
  }
}
