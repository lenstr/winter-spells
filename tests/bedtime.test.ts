import { describe, expect, test } from "bun:test";
import { Bedtime } from "../src/bedtime";

function setup() {
  const nights = new Bedtime();
  function player(slot: 0 | 1) {
    const state = { ready: true, dreams: 0, message: "" };
    const guest = {
      atBed: () => state.ready,
      sleep() {
        state.dreams++;
        state.ready = false;
      },
      notify(text: string) {
        state.message = text;
      },
    };
    nights.join(slot, guest);
    return { state, guest };
  }
  return { nights, left: player(0), right: player(1) };
}
describe("Общий сон", () => {
  test("второй игрок может пригласить первого, двойное нажатие отменяет ожидание", () => {
    const { nights, left, right } = setup();
    nights.request(1);
    expect(nights.waiting(right.guest)).toBe(true);
    expect(right.state.message).toContain("Нельзя уснуть без второго игрока");
    expect(left.state.message).toContain("Тебя ждут");
    nights.request(1);
    expect(nights.waiting(right.guest)).toBe(false);
    nights.request(0);
    expect(left.state.dreams).toBe(0);
    expect(right.state.dreams).toBe(0);
    nights.request(1);
    expect(left.state.dreams).toBe(1);
    expect(right.state.dreams).toBe(1);
    expect(nights.waiting(left.guest)).toBe(false);
  });

  test("первый уже отошёл от кровати к моменту второго подтверждения", () => {
    const { nights, left, right } = setup();
    nights.request(0);
    left.state.ready = false;
    nights.request(1);
    expect(left.state.dreams).toBe(0);
    expect(right.state.dreams).toBe(0);
    expect(nights.waiting(left.guest)).toBe(false);
    expect(nights.waiting(right.guest)).toBe(true);
    left.state.ready = true;
    nights.request(0);
    expect(left.state.dreams).toBe(1);
    expect(right.state.dreams).toBe(1);
  });
});
