export const ingredients = [
  {
    name: "Лунная роса",
    colour: 0x42dbff,
    key: "dew",
    riddle: "Меня собирают с травы, пока в каждой капле видна луна.",
    rune: "Капля",
    path: [2, 4, 7, 8, 9, 6, 2],
  },
  {
    name: "Искра рассвета",
    colour: 0xff9a32,
    key: "ember",
    riddle: "Я первой зажигаю золото на шпилях, когда уходит ночь.",
    rune: "Молния",
    path: [3, 2, 4, 5, 8, 6, 5],
  },
  {
    name: "Хвойный цвет",
    colour: 0x56ffae,
    key: "pine",
    riddle: "Зимой остаюсь зелёным и пахну лесом даже под снегом.",
    rune: "Ель",
    path: [7, 4, 2, 6, 9, 5, 8],
  },
] as const;

export function runePoint(number: number) {
  return {
    x: 51 + ((number - 1) % 3) * 89,
    y: 38 + Math.floor((number - 1) / 3) * 82,
  };
}
export type BrewStep = "ingredient" | "trace" | "complete";
export type BrewEvent =
  "mistake" | "selected" | "point" | "stage" | "complete" | "wait";

export class Recipe {
  readonly order = [0, 1, 2];
  step: BrewStep = "ingredient";
  round = 0;
  progress = 0;
  misses = 0;
  constructor(random = Math.random) {
    for (let i = this.order.length - 1; i > 0; i--) {
      const pick = Math.floor(random() * (i + 1));
      [this.order[i], this.order[pick]] = [this.order[pick], this.order[i]];
    }
  }

  get current() {
    return ingredients[this.order[this.round]];
  }

  get next() {
    return this.current.path[this.progress];
  }

  select(index: number): BrewEvent {
    if (this.step !== "ingredient") {
      return "wait";
    }
    if (index !== this.order[this.round]) {
      this.misses++;
      return "mistake";
    }
    this.progress = 0;
    this.misses = 0;
    this.step = "trace";
    return "selected";
  }

  trace(number: number): BrewEvent {
    if (this.step !== "trace" || number !== this.next) {
      return "wait";
    }
    this.progress++;
    if (this.progress < this.current.path.length) {
      return "point";
    }
    if (this.round === this.order.length - 1) {
      this.step = "complete";
      return "complete";
    }
    this.step = "ingredient";
    this.round++;
    this.progress = 0;
    return "stage";
  }
}
