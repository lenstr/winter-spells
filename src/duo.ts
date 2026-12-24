// The same standalone document renders each perspective. Both frames
// inherit the local file's origin, so saves stay available when playing solo.
const left = "winter-first";
const right = "winter-second";
export const split =
  typeof window !== "undefined" &&
  window.parent !== window &&
  (window.name === left || window.name === right);
export const second = split && window.name === right;
export const firstNames = ["Мира", "Лев", "Ива"];
export const secondNames = ["Лина", "Марк", "Селена"];
export const steed = second ? "Сумрак" : "Иней";

export function toggleDuo() {
  const shell = split ? window.parent : window;
  shell.location.hash = split ? "" : "duo";
  shell.location.reload();
}

const secondKeys: Record<string, string> = {
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
  Enter: "KeyF",
  NumpadEnter: "KeyF",
  ShiftRight: "Space",
  Backspace: "KeyC",
  KeyN: "KeyB",
  Digit0: "KeyX",
  KeyL: "KeyG",
  KeyU: "Tab",
  KeyO: "KeyM",
  KeyI: "KeyK",
  Equal: "KeyI",
  KeyH: "Escape",
  KeyY: "KeyJ",
  KeyZ: "KeyT",
  Home: "KeyQ",
  End: "KeyE",
  Slash: "ShiftRight",
  Comma: "KeyV",
  Period: "KeyP",
  Semicolon: "KeyR",
  BracketLeft: "Digit1",
  BracketRight: "Digit2",
  Backslash: "Digit3",
  Numpad1: "Digit1",
  Numpad2: "Digit2",
  Numpad3: "Digit3",
  Numpad4: "Digit4",
  Numpad5: "Digit5",
  Numpad6: "Digit6",
  Numpad7: "Digit7",
  Numpad8: "Digit8",
  Numpad9: "Digit9",
  Numpad0: "Space",
  NumpadDecimal: "KeyC",
  NumpadAdd: "ShiftRight",
};

export function deliver(
  child: Window,
  event: Pick<KeyboardEvent, "type" | "repeat">,
  code: string,
) {
  const page = child.document;
  const choice = page.querySelector(
    '#sorting:not([hidden])[data-stage="choice"]',
  );
  const dialog = page.querySelector(
    "#modal:not([hidden]),#cauldron:not([hidden]),#studio:not([hidden])",
  );
  if ((choice || dialog) && child.name === left) {
    const directions: Record<string, string> = {
      KeyS: "ArrowDown",
      KeyD: "ArrowRight",
      KeyW: "ArrowUp",
      KeyA: "ArrowLeft",
    };
    code = directions[code] ?? code;
  }
  if (event.type === "keydown" && dialog) {
    // Focusing the other iframe resets activeElement to the body. Keep
    // both players' choices when they answer their dialogues together.
    if (
      !dialog.contains(page.activeElement) &&
      (code === "KeyF" || code.startsWith("Arrow"))
    ) {
      dialog
        .querySelector<HTMLElement>("[data-duo-focus]:enabled")
        ?.focus({ preventScroll: true });
    }
    const button = page.activeElement;
    if (
      code === "KeyF" &&
      !event.repeat &&
      button?.matches('button, input[type="checkbox"]') &&
      dialog.contains(button)
    ) {
      (button as HTMLElement).click();
      return;
    }
  }
  child.dispatchEvent(
    new KeyboardEvent(event.type, {
      code,
      key: code.startsWith("Key") ? code.slice(3).toLowerCase() : code,
      bubbles: true,
      cancelable: true,
      repeat: event.repeat,
      shiftKey: code === "ShiftLeft" || code === "ShiftRight",
    }),
  );
}

export function twoScreens() {
  if (window.parent !== window || window.location.hash !== "#duo") {
    if (split) {
      document.body.classList.add(second ? "right-view" : "left-view");
      const modal = document.getElementById("modal")!;
      modal.addEventListener("focusin", (event) => {
        modal
          .querySelector("[data-duo-focus]")
          ?.removeAttribute("data-duo-focus");
        if (event.target instanceof HTMLElement) {
          event.target.setAttribute("data-duo-focus", "");
        }
      });
    }
    return false;
  }
  const game = "<!doctype html>" + document.documentElement.outerHTML;
  const frames = [left, right].map((name, index) => {
    const frame = document.createElement("iframe");
    frame.name = name;
    frame.title = index === 0 ? "Первый игрок" : "Второй игрок";
    frame.allow = "autoplay; fullscreen";
    frame.srcdoc = game;
    return frame;
  });
  document.body.classList.add("two-screens");
  const route = (event: KeyboardEvent) => {
    // Keystrokes in one name field must never steer the other wizard.
    const target = event.target as Element | null;
    const editing = target?.closest?.("#creator");
    if (editing && event.type === "keydown") {
      return;
    }
    if (!event.isTrusted || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    // The other wizard may still have a movement key held down when
    // focus enters the name field. Always deliver the release.
    if (!editing) {
      event.preventDefault();
    }
    event.stopImmediatePropagation();
    const mapped = secondKeys[event.code];
    const player = frames[mapped ? 1 : 0].contentWindow;
    if (player) {
      deliver(player, event, mapped ?? event.code);
    }
  };
  function listen(target: Window) {
    target.addEventListener("keydown", route, true);
    target.addEventListener("keyup", route, true);
  }
  listen(window);
  for (const frame of frames) {
    frame.addEventListener("load", () => listen(frame.contentWindow!));
  }
  document.body.replaceChildren(...frames);
  return true;
}
