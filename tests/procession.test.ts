import { describe, expect, test } from "bun:test";
import { houses } from "../src/houses";
import { Procession, playerTurn, stages } from "../src/procession";

function finishTurn(ceremony: Procession) {
  const place = ceremony.current;
  expect(place).toBeDefined();
  for (const stage of ["decision", "stand", "walk", "settle"] as const) {
    expect(ceremony.stage).toBe(stage);
    expect(ceremony.announced).toEqual(place);
    ceremony.update(stages[stage]);
  }
  expect(ceremony.announced).toBeUndefined();
}

function invitePlayer(ceremony: Procession) {
  ceremony.advance();
  for (let turn = 0; turn < 2; turn++) {
    expect(ceremony.turn).toBe(turn);
    expect(ceremony.stage).toBe("arrival");
    expect(ceremony.announced).toBeUndefined();
    ceremony.update(stages.arrival);
    finishTurn(ceremony);
  }
  expect(ceremony.player).toBe(true);
  expect(ceremony.stage).toBe("waiting");
}

describe("Распределение по факультетам", () => {
  test("один и тот же ученик может попасть на любой факультет", () => {
    const outcomes = houses.map((_, index) => {
      const ceremony = new Procession(() => (index + 0.5) / houses.length);
      return ceremony.current?.house;
    });
    expect(new Set(outcomes)).toEqual(new Set(houses));
  });

  test("жребий раздаёт девять разных мест и оставляет игроку место за каждым столом", () => {
    for (const draw of [0, 0.5, 0.99999]) {
      const { seats } = new Procession(() => draw);
      expect(seats).toHaveLength(10);
      expect(seats[playerTurn]).toBeUndefined();
      const occupied = new Set<string>();
      for (const [turn, place] of seats.entries()) {
        if (turn === playerTurn) {
          continue;
        }
        if (!place) {
          throw new Error(`Ученик ${turn + 1} остался без места`);
        }
        expect([1, 2, 3]).toContain(place.seat);
        occupied.add(`${place.house.id}-${place.seat}`);
      }
      expect(occupied.size).toBe(9);
    }
  });

  test("открытие, приглашение игрока и выбор ждут действия без таймера", () => {
    const ceremony = new Procession(() => 0);
    ceremony.update(300);
    expect(ceremony.stage).toBe("opening");
    invitePlayer(ceremony);
    ceremony.update(300);
    expect(ceremony.stage).toBe("waiting");
    ceremony.advance();
    ceremony.update(stages.arrival / 2);
    ceremony.advance();
    expect(ceremony.stage).toBe("arrival");
    ceremony.update(stages.arrival / 2);
    ceremony.advance();
    ceremony.update(300);
    expect(ceremony.stage).toBe("choice");
    expect(ceremony.current).toBeUndefined();
    expect(ceremony.announced).toBeUndefined();
  });

  test("ускорение очереди во втором окне сохраняет личный выбор", () => {
    const ceremony = new Procession();
    ceremony.invitePlayer();
    expect(ceremony.turn).toBe(playerTurn);
    expect(ceremony.stage).toBe("arrival");
    ceremony.update(stages.arrival);
    ceremony.invitePlayer();
    expect(ceremony.stage).toBe("choice");
    expect(ceremony.current).toBeUndefined();
    ceremony.choose(houses[2]);
    ceremony.invitePlayer();
    expect(ceremony.announced).toEqual({ house: houses[2], seat: 0 });
  });

  test("выбрать факультет можно только на кресле и только один раз", () => {
    const ceremony = new Procession(() => 0);
    invitePlayer(ceremony);
    ceremony.choose(houses[1]);
    expect(ceremony.current).toBeUndefined();
    ceremony.advance();
    ceremony.choose(houses[2]);
    expect(ceremony.current).toBeUndefined();
    ceremony.update(stages.arrival);
    ceremony.choose(houses[0]);
    const chosen = { house: houses[0], seat: 0 };
    expect(ceremony.announced).toEqual(chosen);
    ceremony.update(stages.decision / 2);
    ceremony.choose(houses[3]);
    ceremony.update(stages.decision / 2);
    expect(ceremony.stage).toBe("stand");
    expect(ceremony.announced).toEqual(chosen);
  });

  test("после десятого ученика церемония завершается сама", () => {
    const ceremony = new Procession(() => 0);
    invitePlayer(ceremony);
    ceremony.advance();
    ceremony.update(stages.arrival);
    ceremony.choose(houses[0]);
    finishTurn(ceremony);
    for (let turn = 3; turn < 10; turn++) {
      expect(ceremony.turn).toBe(turn);
      expect(ceremony.stage).toBe("arrival");
      ceremony.update(stages.arrival);
      finishTurn(ceremony);
    }
    ceremony.update(stages.farewell / 2);
    expect(ceremony.stage).toBe("farewell");
    ceremony.update(stages.farewell / 2);
    expect(ceremony.stage).toBe("done");
    ceremony.advance();
    ceremony.choose(houses[1]);
    ceremony.update(300);
    expect(ceremony.stage).toBe("done");
    expect(ceremony.announced).toBeUndefined();
    expect(ceremony.seats[playerTurn]).toEqual({ house: houses[0], seat: 0 });
  });
});
