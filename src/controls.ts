import { gamepadInput } from "./gamepad";
import { split } from "./duo";
import { panelKey } from "./focus";
import { el } from "./interface";
import type { travelers } from "./navigation";

interface Actions {
  unlock: () => void;
  paused: () => boolean;
  specialKey: (event: KeyboardEvent) => boolean;
  command: (name: string) => void;
  cast: (x?: number, y?: number, note?: number) => void;
  release: () => void;
  cancelCast: () => void;
  startLift: () => boolean;
}

export function controls(
  canvas: HTMLCanvasElement,
  player: ReturnType<typeof travelers>,
  actions: Actions,
) {
  const { keys, stick } = player;
  const { unlock, paused, command, cast, release } = actions;
  const pages: Record<string, string> = {
    KeyM: "map",
    KeyJ: "journal",
    KeyI: "inventory",
    Minus: "inventory",
    KeyK: "calendar",
    KeyT: "schedule",
  };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", (event) => {
    if (document.querySelector("#creator[open]")) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    unlock();
    if (panelKey(event)) {
      event.preventDefault();
      return;
    }
    if (actions.specialKey(event)) {
      if (!["Tab", "Enter", "Space"].includes(event.code)) {
        event.preventDefault();
      }
      return;
    }
    const code = event.code;
    if (code === "Escape") {
      if (!event.repeat) {
        command(paused() ? "close" : "menu");
      }
      return;
    }
    if (Object.hasOwn(pages, code)) {
      if (!event.repeat) {
        command(pages[code]);
      }
      return;
    }
    if (paused()) {
      return;
    }
    if (
      [
        "Space",
        "Tab",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(code)
    ) {
      event.preventDefault();
    }
    if (event.repeat) {
      return;
    }
    keys.add(code);
    const commands: Record<string, string> = {
      Tab: "hero",
      KeyB: "fly",
      KeyX: "broom",
      Space: "jump",
      KeyV: "sound",
      KeyP: "photo",
      KeyF: "context",
      KeyR: "replay",
    };
    if (commands[code]) {
      command(commands[code]);
    }
    if (code === "KeyC" && !player.flight.active) {
      cast();
    }
    if (/^Digit[123]$/.test(code)) {
      cast(undefined, undefined, Number(code.at(-1)) - 1);
    }
  });
  window.addEventListener("keyup", (event) => {
    if (document.querySelector("#creator[open]")) {
      return;
    }
    keys.delete(event.code);
    if (event.code === "KeyC" && !player.flight.active) {
      release();
    }
  });
  for (const [id, action] of Object.entries({
    player: "hero",
    calendar: "calendar",
    schedule: "schedule",
    inventory: "inventory",
    map: "map",
    audio: "sound",
    pause: "menu",
    quest: "journal",
    journal: "journal",
    wings: "fly",
    broom: "broom",
    context: "context",
  })) {
    el(id).onclick = () =>
      command(
        id === "quest" && el(id).dataset.plan === "true" ? "schedule" : action,
      );
  }
  el("paper").onclick = (event) => {
    const button = (event.target as Element).closest("button");
    if (button?.dataset.action) {
      command(button.dataset.action);
    }
  };
  el("modal").onclick = (event) => {
    if (event.target === el("modal")) {
      command("close");
    }
  };
  el("markers").onclick = (event) => {
    const to = (event.target as Element).closest("button")?.dataset.destination;
    if (to) {
      command(to);
    }
  };
  el("meter").onclick = (event) => {
    const button = (event.target as Element).closest("button");
    if (!button) {
      return;
    }
    if (button.dataset.replay !== undefined) {
      command("replay");
    }
    if (button.dataset.note !== undefined) {
      cast(undefined, undefined, Number(button.dataset.note));
    }
  };
  function hold(button: HTMLElement, code: string) {
    button.onpointerdown = (event) => {
      button.setPointerCapture(event.pointerId);
      keys.add(code);
    };
    button.onpointerup = button.onpointercancel = () => keys.delete(code);
  }
  // A second finger can jump while the first still holds the stick.
  // Some touch browsers only generate a click for the primary pointer.
  const jump = el("jump");
  jump.onpointerdown = (event) => {
    if (event.button === 0) {
      command("jump");
    }
  };
  jump.onclick = (event) => {
    if (event.detail === 0) {
      command("jump");
    }
  };
  hold(el("lower"), "KeyC");
  const button = el("magic");
  button.onpointerdown = (event) => {
    button.setPointerCapture(event.pointerId);
    if (player.flight.active) {
      keys.add("Space");
    } else {
      cast();
    }
  };
  button.onpointerup = () => {
    keys.delete("Space");
    release();
  };
  button.onpointercancel = () => {
    keys.delete("Space");
    actions.cancelCast();
  };
  let drag:
    | { id: number; x: number; y: number; travel: number; lift: boolean }
    | undefined;
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (paused() || drag) {
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      travel: 0,
      lift: e.button === 0 && actions.startLift(),
    };
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId || paused() || drag.lift) {
      return;
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.travel += Math.hypot(dx, dy);
    if (drag.travel > 4) {
      player.orbit(dx, dy);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) {
      return;
    }
    if (drag.lift) {
      release();
    } else if (drag.travel < 5 && e.button === 0) {
      cast(e.clientX, e.clientY);
    }
    drag = undefined;
  };
  canvas.onpointercancel = () => {
    drag = undefined;
    actions.cancelCast();
  };
  canvas.onwheel = (e) => {
    if (!paused()) {
      player.zoom(e.deltaY);
    }
  };
  const touch = el("touch");
  const knob = touch.querySelector("span")!;
  function moveStick(e: PointerEvent) {
    const rect = touch.getBoundingClientRect();
    stick
      .set(
        e.clientX - rect.x - rect.width * 0.5,
        e.clientY - rect.y - rect.height * 0.5,
      )
      .divideScalar(33)
      .clampLength(0, 1);
    knob.style.transform = `translate(${stick.x * 28}px,${stick.y * 28}px)`;
  }
  function center() {
    stick.set(0, 0);
    knob.style.transform = "";
  }
  touch.onpointerdown = (e) => {
    touch.setPointerCapture(e.pointerId);
    moveStick(e);
  };
  touch.onpointermove = (e) => {
    if (touch.hasPointerCapture(e.pointerId)) {
      moveStick(e);
    }
  };
  touch.onpointerup = touch.onpointercancel = center;
  function releaseKeys() {
    player.resetInputs();
    actions.cancelCast();
  }
  window.addEventListener("blur", () => {
    drag = undefined;
    center();
    if (!split) {
      releaseKeys();
    }
  });
  // Moving focus to the other view must not interrupt a held jump,
  // spell or direction. Losing focus of the game releases both sets.
  if (split) {
    window.parent.addEventListener("blur", () => {
      window.setTimeout(() => {
        if (!window.parent.document.hasFocus()) {
          releaseKeys();
        }
      }, 0);
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !paused()) {
      command("menu");
    }
  });
  return gamepadInput(player, paused);
}
