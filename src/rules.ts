import { readChime, type Chime } from "./chime/story";
import { readProfile, type Profile } from "./character/profile";
import { readRescue, type Rescue } from "./friendship/rescue";
import { firstNames, second, secondNames } from "./duo";
import { houseById, type House } from "./houses";
import { readDay } from "./calendar";
import { matchDays } from "./tournament/schedule";
import { readFriendship, type Friendship } from "./friendship/story";
import { rivals } from "./estate/rivals";
import { readSouvenirs } from "./castle/gifts";

export const places = ["yard", "hall", "stars", "bells"] as const;
export type Place = (typeof places)[number];
export type Room = Exclude<Place, "yard">;
const stopwatch = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function raceTime(seconds: number) {
  return stopwatch.format(seconds) + "\u00a0с";
}

export const names: Record<Place, string> = {
  yard: "Двор замка",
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
export const ringHeights = [0.51, 0.78, 0.33];
export const tuneLengths = [3, 4, 5];

export const awards = [
  "mentor",
  "keeper",
  "skater",
  "race",
  "stars",
  "letter",
  "brew",
];
const defaults = second ? secondNames : firstNames;
export const heroes = [...defaults];

export function nameHeroes(profile?: Profile) {
  for (const [index, name] of defaults.entries()) {
    heroes[index] = index === profile?.slot ? profile.name : name;
  }
}

export function hasAllAwards(save: Pick<Save, "medals">) {
  return awards.every((id) => save.medals.includes(id));
}

export function nextHero(save: Save) {
  return (save.hero + 1) % (hasAllAwards(save) ? heroes.length : 2);
}

export const channels = ["score", "environment", "effects"] as const;
export type Channel = (typeof channels)[number];
export type Levels = Record<Channel, number>;

export function loadLevels(input?: unknown): Levels {
  const result = { score: 100, environment: 100, effects: 100 };
  if (input && typeof input === "object") {
    for (const channel of channels) {
      const value = Reflect.get(input, channel);
      if (typeof value === "number" && Number.isFinite(value)) {
        result[channel] = Math.max(0, Math.min(100, Math.round(value)));
      }
    }
  }
  return result;
}

export interface Save {
  profile?: Profile;
  inventoryTray?: { x: number; y: number };
  house?: House["id"];
  attended?: boolean;
  beds?: Record<number, number>;
  broom?: boolean;
  cupWins?: number[];
  friendship?: Friendship;
  reunited?: boolean;
  souvenirs?: number[];
  chime?: Chime;
  rescue?: Rescue;
  day: number;
  lessons: number[];
  duels: number[];
  caught: number[];
  seals: Room[];
  hero: number;
  muted: boolean;
  levels: Levels;
  economy: boolean;
  record: number;
  beacons: number[];
  errands: boolean;
  letter: boolean;
  raceBest: number;
  lakeBest: number;
  medals: string[];
  aurora: boolean;
}
export function newYear(save: Save): Save {
  return {
    ...loadSave(null),
    profile: undefined,
    house: undefined,
    attended: undefined,
    beds: undefined,
    broom: undefined,
    cupWins: undefined,
    friendship: undefined,
    reunited: undefined,
    souvenirs: undefined,
    chime: undefined,
    rescue: undefined,
    muted: save.muted,
    levels: { ...save.levels },
    economy: save.economy,
    inventoryTray: save.inventoryTray,
  };
}

function savedTray(input: unknown): Save["inventoryTray"] {
  if (
    !input ||
    typeof input !== "object" ||
    !("x" in input) ||
    !("y" in input)
  ) {
    return;
  }
  const { x, y } = input;
  if (
    typeof x === "number" &&
    x >= 0 &&
    x <= 1 &&
    typeof y === "number" &&
    y >= 0 &&
    y <= 1
  ) {
    return { x, y };
  }
}

function savedBeds(input: unknown) {
  if (!input || typeof input !== "object") {
    return;
  }
  const beds: Record<number, number> = {};
  for (let hero = 0; hero < heroes.length; hero++) {
    const index = (input as Record<number, unknown>)[hero];
    if (
      typeof index === "number" &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < 3
    ) {
      beds[hero] = index;
    }
  }
  return Object.keys(beds).length ? beds : undefined;
}

export function loadSave(stored: string | null): Save {
  const fresh: Save = {
    day: 0,
    lessons: [],
    duels: [],
    caught: [],
    seals: [],
    hero: 0,
    muted: false,
    levels: loadLevels(),
    economy: false,
    record: 0,
    beacons: [],
    errands: false,
    letter: false,
    raceBest: 0,
    lakeBest: 0,
    medals: [],
    aurora: false,
  };
  if (!stored) {
    return fresh;
  }
  try {
    const data = JSON.parse(stored);
    if (!Array.isArray(data?.caught) || !Array.isArray(data.seals)) {
      return fresh;
    }
    const caught = stars.flatMap((_, i) =>
      data.caught.includes(i) ? [i] : [],
    );
    const medals = awards.filter(
      (id) => Array.isArray(data.medals) && data.medals.includes(id),
    );
    if (caught.length === stars.length && !medals.includes("stars")) {
      medals.push("stars");
    }
    return {
      profile: readProfile(data.profile),
      inventoryTray: savedTray(data.inventoryTray),
      house: houseById(data.house)?.id,
      attended: data.attended === true || undefined,
      beds: houseById(data.house) ? savedBeds(data.beds) : undefined,
      broom: houseById(data.house) && data.broom === true ? true : undefined,
      cupWins: Array.isArray(data.cupWins)
        ? matchDays.filter((day) => data.cupWins.includes(day))
        : undefined,
      day: readDay(data.day),
      friendship: readFriendship(data.friendship),
      reunited:
        (data.friendship === "dive" &&
          data.rescue === "pearl" &&
          data.reunited === true) ||
        undefined,
      souvenirs: readSouvenirs(data.souvenirs),
      chime: readChime(data.chime),
      rescue: data.friendship === "dive" ? readRescue(data.rescue) : undefined,
      lessons: [0, 1, 2, 3].filter(
        (id) => Array.isArray(data.lessons) && data.lessons.includes(id),
      ),
      duels: rivals.flatMap((_, id) =>
        Array.isArray(data.duels) && data.duels.includes(id) ? [id] : [],
      ),
      caught,
      seals: places.filter(
        (p): p is Room => p !== "yard" && data.seals.includes(p),
      ),
      hero:
        data.hero === 2 && hasAllAwards({ medals })
          ? 2
          : data.hero === 1
            ? 1
            : 0,
      beacons: [0, 1, 2].filter(
        (i) => Array.isArray(data.beacons) && data.beacons.includes(i),
      ),
      errands: data.errands === true,
      letter: data.letter === true,
      raceBest:
        Number.isFinite(data.raceBest) && data.raceBest > 0 ? data.raceBest : 0,
      lakeBest:
        Number.isFinite(data.lakeBest) && data.lakeBest > 0 ? data.lakeBest : 0,
      medals,
      aurora: medals.includes("brew") && data.aurora !== false,
      muted: data.muted === true,
      levels: loadLevels(data.levels),
      economy: data.economy === true,
      record:
        Number.isFinite(data.record) && data.record >= 0 ? data.record : 0,
    };
  } catch {
    return fresh;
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
