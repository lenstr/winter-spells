import { describe, expect, test } from "bun:test";
import { pitch } from "../src/pitchPlan";
import { loadSave, newYear } from "../src/rules";
import { Match, team } from "../src/tournament/match";

function advance(match: Match, seconds: number) {
  for (let frame = 0; frame < seconds * 60; frame++) {
    match.update(1 / 60);
  }
}

describe("Кубок факультетов", () => {
  test("по семь всадников, игроки занимают места в составе", () => {
    const match = new Match(7);
    expect(match.balls).toHaveLength(4);
    expect(match.riders).toHaveLength(14);
    const first = match.join(0, "seeker", 0);
    const second = match.join(1, "seeker", 0);
    expect(team(first)).not.toBe(team(second));
    expect(match.riders.filter((rider) => rider.visible)).toHaveLength(12);
    match.leave(0);
    expect(match.owner).toBe(1);
    expect(match.riders[first].visible).toBeTrue();
    expect(match.riders[second].visible).toBeFalse();
  });

  test("пас летит к партнёру, перехват возможен лишь вблизи", () => {
    const match = new Match(7);
    const first = match.join(0, "chaser", 0);
    const second = match.join(1, "chaser", 1);
    expect(match.action(second)).toContain("ближе");
    expect(match.carrier).toBe(first);
    match.riders[second].position.copy(match.riders[first].position);
    match.action(second);
    expect(match.carrier).toBe(second);
    expect(match.riders[first].carrying).toBeFalse();
    expect(match.riders[second].carrying).toBeTrue();
    match.riders[second].position.x = pitch.x + 16;
    match.action(second);
    expect(match.carrier).toBe(-1);
    advance(match, 1.3);
    expect(match.carrier).toBe(9);
    expect(match.riders.filter((rider) => rider.carrying)).toHaveLength(1);
  });

  test("бросок мимо вратаря приносит десять очков, защищённое кольцо — ноль", () => {
    for (const blocked of [true, false]) {
      const match = new Match(7);
      const id = match.join(0, "chaser", 0);
      match.riders[id].position.set(pitch.x + 18, 6, pitch.z);
      match.update(1 / 60);
      const guard = match.riders[13];
      guard.position.copy(match.aim(id));
      guard.position.y--;
      if (!blocked) {
        guard.position.z += 8;
      }
      match.action(id);
      expect(match.score).toEqual([0, 0]);
      advance(match, 0.5);
      expect(match.score).toEqual([blocked ? 0 : 10, 0]);
      expect(match.saves).toBe(Number(blocked));
      expect(match.finished).toBeFalse();
    }
  });

  test("ловля снитча завершает игру, даже если его поймала отстающая команда", () => {
    const match = new Match(3);
    const id = match.join(1, "seeker", 1);
    advance(match, 1.2);
    match.score[0] = 160;
    match.riders[id].position.copy(match.snitch);
    match.riders[id].position.y--;
    match.update(0.01);
    expect(match.finished).toBeTrue();
    expect(match.caughtBy).toBe(id);
    advance(match, 10);
    expect(match.score).toEqual([160, 150]);
  });

  test("загонщики и ловцы участвуют в игре при разной частоте кадров", () => {
    for (const fps of [12, 30, 60, 120]) {
      const match = new Match(7);
      const opening = match.riders[4].position.clone();
      for (let frame = 0; frame < 110 * fps && !match.finished; frame++) {
        match.update(1 / fps);
      }
      expect(match.riders[4].position.distanceTo(opening)).toBeGreaterThan(1);
      expect(match.riders.some((rider) => rider.hits > 0)).toBeTrue();
      expect(match.finished).toBeTrue();
      expect(Math.max(...match.score)).toBeGreaterThanOrEqual(150);
      expect(match.score[0] + match.score[1]).toBeGreaterThan(150);
    }
  });

  test("победы засчитываются по датам и очищаются при новой игре", () => {
    const save = loadSave(
      JSON.stringify({
        ...loadSave(null),
        cupWins: [3, 7, 7, -1, 1, "21", 300],
      }),
    );
    expect(save.cupWins).toEqual([3, 7]);
    expect(newYear(save).cupWins).toBeUndefined();
  });
});
