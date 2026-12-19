export const places = ["yard", "hall", "stars", "bells"] as const;
export type Place = (typeof places)[number];
export type Room = Exclude<Place, "yard">;
export const names: Record<Place, string> = {
  yard: "Зимний двор",
  hall: "Большой зал",
  stars: "Обсерватория",
  bells: "Колокольня",
};
export const trials: Record<Room, string> = {
  bells: "Полночный перезвон",
  stars: "Лунное притяжение",
  hall: "Беглые книги",
};
export const descriptions: Record<Place, string> = {
  yard: "Вернитесь во двор и найдите сияющие звёзды.",
  hall: "Поймайте палочкой пять летающих книг, пока они не разлетелись.",
  stars: "Поднимите луну и поймайте её в золотом кольце три раза.",
  bells: "Послушайте колокола и повторите три мелодии по памяти.",
};
export const stars = [
  [-4.33, 1.31, 5.2],
  [1.87, 1.62, 2.4],
  [-8.26, 1.27, 0.14],
  [9.47, 1.3, -1.62],
  [0.32, 3.55, -6.46],
  [-6.3, 5.35, -14.05],
  [7.85, 1.38, 9.21],
  [0.92, 1.43, 15.3],
  [-10, 1.26, 6.45],
];
export const doorways: { x: number; z: number; to: Room }[] = [
  { x: 0, z: -17.44, to: "hall" },
  { x: -13.49, z: 1.5, to: "stars" },
  { x: 13.49, z: 1.5, to: "bells" },
];
export const ringHeights = [0.51, 0.78, 0.33];
export const tuneLengths = [3, 4, 5];

export interface Save {
  caught: number[];
  seals: Room[];
  hero: number;
  muted: boolean;
  economy: boolean;
  record: number;
}
export function loadSave(stored: string | null): Save {
  const fresh: Save = {
    caught: [],
    seals: [],
    hero: 0,
    muted: false,
    economy: false,
    record: 0,
  };
  if (!stored) {
    return fresh;
  }
  try {
    const data = JSON.parse(stored);
    if (!Array.isArray(data?.caught) || !Array.isArray(data.seals)) {
      return fresh;
    }
    return {
      caught: stars.flatMap((_, i) => (data.caught.includes(i) ? [i] : [])),
      seals: places.filter(
        (p): p is Room => p !== "yard" && data.seals.includes(p),
      ),
      hero: data.hero === 1 ? 1 : 0,
      muted: data.muted === true,
      economy: data.economy === true,
      record:
        Number.isFinite(data.record) && data.record >= 0 ? data.record : 0,
    };
  } catch {
    return fresh;
  }
}

export function staircase(z: number) {
  return Math.max(0, Math.min(4, -z / 3));
}

export function floorHeight(x: number, z: number) {
  if (z <= -12) {
    return 4;
  }
  return Math.abs(x) <= 4.03 + z / 12 ? staircase(z) : 0;
}

type Point = { x: number; z: number };
export function constrain(
  next: Point,
  old: Point,
  place: Place,
  obstacles: number[][],
) {
  function avoid(x: number, z: number, r: number) {
    const dx = next.x - x,
      dz = next.z - z;
    const distance = Math.hypot(dx, dz);
    if (distance < r) {
      next.x = x + (distance ? dx / distance : 1) * r;
      next.z = z + (distance ? dz / distance : 0) * r;
    }
  }
  if (place === "yard") {
    next.x = Math.max(-13.29, Math.min(13.29, next.x));
    next.z = Math.max(-17.4, Math.min(17.33, next.z));
    const onStairs = old.z <= -12 || Math.abs(old.x) <= 4.03 + old.z / 12;
    if (next.z < 0) {
      const side = Math.sign(old.x) || 1;
      const limit = 4 + Math.max(-12, next.z) / 12;
      if (onStairs && (old.z > -12 || next.z > -12)) {
        if (old.z <= -12 && Math.abs(old.x) > 2.77) {
          next.z = Math.min(next.z, -12.1);
        } else {
          next.x = Math.max(-limit + 0.26, Math.min(limit - 0.26, next.x));
        }
      } else if (onStairs) {
        next.x = Math.max(-7.55, Math.min(7.55, next.x));
      } else {
        next.z = Math.max(-10.52, next.z);
        next.x = side * Math.max(limit + 0.62, Math.abs(next.x));
      }
    }
    for (const [x, z, r] of obstacles) {
      avoid(x, z, r + 0.27);
    }
  } else {
    const d = Math.hypot(next.x, next.z);
    const radius =
      place === "hall"
        ? 8.28
        : next.z > 6 && Math.abs(next.x) < 1.9
          ? 8.14
          : 7.32;
    if (d > radius) {
      next.x *= radius / d;
      next.z *= radius / d;
    }
    if (place === "stars") {
      avoid(0, -3, 3.47);
    }
    if (place === "bells") {
      avoid(-4.35, -3, 0.84);
      avoid(4.35, -3, 0.84);
    }
  }
}

export type Signal =
  "wait" | "note" | "wrong" | "round" | "won" | "lost" | "book" | "miss";
export class Trial {
  place: Room;
  elapsed = 0;
  count = 0;
  round = 0;
  finished = false;
  notes: number[] = [];
  demoTime = 0;
  highlight = -1;
  lifted = false;
  height = 0;
  fallSpeed = 0;
  books = new Set<number>();
  constructor(place: Room) {
    this.place = place;
    if (place === "bells") {
      this.newTune();
    }
  }
  private newTune() {
    this.notes = [];
    while (this.notes.length < tuneLengths[this.round]) {
      const note = Math.floor(Math.random() * 3);
      if (this.notes.at(-1) !== note) {
        this.notes.push(note);
      }
    }
    this.replay();
  }
  replay() {
    this.count = 0;
    this.demoTime = 0.85 + 0.8 * this.notes.length;
    this.highlight = -1;
  }
  tick(dt: number): Signal {
    if (this.finished) {
      return "wait";
    }
    this.elapsed += dt;
    if (this.place === "hall" && this.elapsed >= 32) {
      this.finished = true;
      return "lost";
    }
    if (this.place === "stars") {
      if (this.lifted) {
        this.height = Math.min(1, this.height + dt * 0.49);
        this.fallSpeed = 0;
      } else {
        this.fallSpeed = Math.min(0.91, this.fallSpeed + dt * 1.72);
        this.height = Math.max(0, this.height - dt * this.fallSpeed);
      }
    }
    if (this.place === "bells" && this.demoTime > 0) {
      this.demoTime = Math.max(0, this.demoTime - dt);
      const played = Math.floor(this.notes.length - this.demoTime / 0.8);
      const index = this.demoTime > 0 ? (this.notes[played] ?? -1) : -1;
      if (index !== this.highlight) {
        this.highlight = index;
        if (index >= 0) {
          return "note";
        }
      }
    }
    return "wait";
  }
  strike(i: number): Signal {
    if (this.finished) {
      return "wait";
    }
    if (this.place === "hall") {
      if (!Number.isInteger(i) || i < 0 || i > 4 || this.books.has(i)) {
        return "miss";
      }
      this.books.add(i);
      this.count++;
      if (this.count === 5) {
        this.finished = true;
        return "won";
      }
      return "book";
    }
    if (this.place === "stars") {
      if (!this.lifted) {
        return "wait";
      }
      this.lifted = false;
      if (Math.abs(this.height - ringHeights[this.round]) > 0.096) {
        return "miss";
      }
    } else {
      if (this.demoTime > 0 || !Number.isInteger(i) || i < 0 || i > 2) {
        return "wait";
      }
      if (this.notes[this.count] !== i) {
        this.replay();
        return "wrong";
      }
      this.count++;
      if (this.count < this.notes.length) {
        return "note";
      }
    }
    this.round++;
    if (this.round === 3) {
      this.finished = true;
      return "won";
    }
    if (this.place === "bells") {
      this.newTune();
    }
    return "round";
  }
}
