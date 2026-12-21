import type { Keyboard } from "playwright-core";

// Use a closed door as a fixed starting point. The hidden wall takes
// half a second to sink before the visitor can cross into the side aisle.
export async function lightStars(
  keys: Keyboard,
  advance: (frames: number) => Promise<void>,
  seconds: number,
  capture: (id: string) => Promise<void>,
  second = false,
) {
  async function move(
    direction: "left" | "right" | "forward" | "back",
    metres: number,
  ) {
    const key = {
      left: second ? "ArrowLeft" : "KeyA",
      right: second ? "ArrowRight" : "KeyD",
      forward: second ? "ArrowUp" : "KeyW",
      back: second ? "ArrowDown" : "KeyS",
    }[direction];
    await keys.down(key);
    await advance(Math.round(metres / (4.15 * seconds)));
    await keys.up(key);
    await advance(6);
  }
  await move("forward", 32);
  await capture("locked");
  await move("left", 5);
  await move("back", 5);
  await move("left", 6.84);
  await capture("shell");
  for (const wing of ["west", "east"]) {
    const west = wing === "west";
    await move("forward", 11);
    await capture(wing + "-secret");
    await move("forward", 12.5);
    // The west telescope and east organ stop the visitor before the
    // rear windows. Step back onto the compass rose from each plinth.
    await move("back", west ? 1.2 : 0.5);
    await move(west ? "left" : "right", 2.7);
    await capture(wing + "-star");
    await move(west ? "right" : "left", 2.7);
    await move("back", 11);
    await move("back", 11.6);
    await move(west ? "right" : "left", west ? 19.45 : 9.75);
  }
}
