import { deliver, second, split } from "./duo";
import type { travelers } from "./navigation";

type Pad = Gamepad | null;

// Never compact the live slots on disconnect. A single pad belongs to the
// player without WASD. A pair discovered together follows browser order.
export class Seats {
  private indices: (number | undefined)[] = [];

  update(pads: Pad[], duo: boolean) {
    for (const [seat, index] of this.indices.entries()) {
      if (
        index !== undefined &&
        (!pads[index]?.connected || pads[index]?.mapping !== "standard")
      ) {
        this.indices[seat] = undefined;
      }
    }
    const available = pads.filter(
      (pad): pad is Gamepad =>
        !!pad?.connected &&
        pad.mapping === "standard" &&
        !this.indices.includes(pad.index),
    );
    const order = duo ? (available.length === 1 ? [1, 0] : [0, 1]) : [0];
    for (const seat of order) {
      if (this.indices[seat] === undefined && available.length) {
        this.indices[seat] = available.shift()!.index;
      }
    }
    return this.indices;
  }
}

type Host = Window & { winterSeats?: Seats };

export function axisPair(x = 0, y = 0) {
  const length = Math.hypot(x, y);
  const deadZone = 0.16;
  if (length <= deadZone) {
    return [0, 0];
  }
  const scale =
    ((Math.min(length, 1) - deadZone) / (1 - deadZone)) ** 1.35 / length;
  return [x * scale, y * scale];
}

const bindings = [
  "Space",
  "KeyX",
  "KeyF",
  "KeyB",
  "KeyG",
  "KeyI",
  "ShiftLeft",
  "KeyC",
  "KeyM",
  "Escape",
  "Tab",
  "KeyP",
  "Digit1",
  "KeyJ",
  "Digit2",
  "Digit3",
];
const directions = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

function buttonCode(index: number, panel: boolean) {
  if (panel) {
    if (index === 0) {
      return "KeyF";
    }
    if (index === 1) {
      return "Escape";
    }
    if (index >= 12 && document.getElementById("cauldron")?.hidden !== false) {
      return directions[index - 12];
    }
  }
  return bindings[index];
}

function creatorKey(panel: HTMLElement, code: string) {
  const buttons = Array.from(
    panel.querySelectorAll<HTMLButtonElement>("button:enabled"),
  ).filter((button) => button.getClientRects().length);
  const current = buttons.findIndex(
    (button) => button === document.activeElement,
  );
  if (code === "KeyF") {
    (
      buttons[current] ?? panel.querySelector<HTMLButtonElement>("#saveHero")
    )?.click();
  } else if (code === "Escape") {
    panel.querySelector<HTMLButtonElement>("#cancelHero")?.click();
  } else if (code.startsWith("Arrow")) {
    const step = code === "ArrowUp" || code === "ArrowLeft" ? -1 : 1;
    buttons[(current + step + buttons.length) % buttons.length]?.focus();
  }
}

export function gamepadInput(
  player: ReturnType<typeof travelers>,
  paused: () => boolean,
) {
  const host = (split ? window.parent : window) as Host;
  const seats = (host.winterSeats ??= new Seats());
  const held = new Map<number, string>();
  let active: number | undefined;
  let suspended = false;
  let direction = "";
  let nextMove = 0;
  const status = document.createElement("output");
  status.className = "pad-status";
  status.hidden = true;
  let hideStatus: number | undefined;
  function announce(index: number | undefined) {
    const seat = split ? (second ? "Игрок 2" : "Игрок 1") : "Управление";
    const label =
      index === undefined ? "Геймпад отключён" : "Геймпад " + (index + 1);
    status.textContent = seat + " · " + label;
    const overlay = document.querySelector("dialog[open]") ?? document.body;
    overlay.append(status);
    status.hidden = false;
    window.clearTimeout(hideStatus);
    hideStatus = window.setTimeout(() => {
      status.hidden = true;
    }, 3200);
  }
  let supported = typeof host.navigator.getGamepads === "function";

  function send(code: string, down: boolean) {
    const creator = document.querySelector<HTMLElement>("#creator[open]");
    if (creator && down) {
      creatorKey(creator, code);
      return;
    }
    deliver(window, { type: down ? "keydown" : "keyup", repeat: false }, code);
  }

  function reset() {
    player.padStick.set(0, 0);
    for (const code of held.values()) {
      send(code, false);
    }
    held.clear();
    direction = "";
  }

  function read() {
    try {
      const pads = host.navigator.getGamepads();
      const index = seats.update(pads, split)[second ? 1 : 0];
      return index === undefined ? null : pads[index];
    } catch {
      // A browser or embedder may deny access to controllers.
      supported = false;
      return null;
    }
  }

  function navigate(x: number, y: number, now: number) {
    let next = "";
    if (Math.max(Math.abs(x), Math.abs(y)) > 0.5) {
      next =
        Math.abs(x) > Math.abs(y)
          ? x > 0
            ? "ArrowRight"
            : "ArrowLeft"
          : y > 0
            ? "ArrowDown"
            : "ArrowUp";
    }
    if (next && (next !== direction || now >= nextMove)) {
      send(next, true);
      send(next, false);
      nextMove = now + (next === direction ? 165 : 380);
    }
    direction = next;
  }

  return (dt: number, now: number) => {
    if (!supported) {
      return;
    }
    const pad = read();
    if (active !== pad?.index) {
      reset();
      active = pad?.index;
      announce(active);
      if (pad) {
        document.body.dataset.controller = String(pad.index + 1);
      } else {
        delete document.body.dataset.controller;
      }
    }
    if (!pad) {
      return;
    }
    if (document.hidden || !host.document.hasFocus()) {
      if (!suspended) {
        reset();
        suspended = true;
      }
      return;
    }
    if (suspended) {
      // A button held while switching windows must not fire a new action.
      if (pad.buttons.some((button) => button.pressed)) {
        return;
      }
      suspended = false;
    }
    const panel = paused();
    const [x, y] = axisPair(pad.axes[0], pad.axes[1]);
    if (panel) {
      player.padStick.set(0, 0);
      navigate(x, y, now);
    } else {
      direction = "";
      player.padStick.set(x, y);
      const [rx, ry] = axisPair(pad.axes[2], pad.axes[3]);
      if (rx || ry) {
        player.orbit(rx * dt * 445, ry * dt * 340);
      }
    }
    for (let i = 0; i < bindings.length; i++) {
      const previous = held.get(i);
      if (pad.buttons[i]?.pressed) {
        if (!previous) {
          const code = buttonCode(i, panel);
          held.set(i, code);
          send(code, true);
        }
      } else if (previous) {
        held.delete(i);
        send(previous, false);
      }
    }
  };
}
