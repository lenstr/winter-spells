import { crest, houses, type House } from "./houses";
import { el } from "./interface";
import { icon } from "./icons";
import type { Music } from "./music";
import type { createWorld } from "./world";

function choices() {
  const rows = houses
    .map(
      (house, index) => `
    <button data-house="${house.id}" style="--colour:#${house.tint.toString(16).padStart(6, "0")}">
      ${crest(house)}
      <span><b>${house.name}</b><small>${house.subject}</small></span>
      <kbd>${index + 1}</kbd>
    </button>`,
    )
    .join("");
  return `<div class="admission">
    <div class="term">${icon("star8")} 1 сентября ${icon("star8")}</div>
    <h2>Выбери факультет</h2>
    <div class="houses">${rows}</div>
    <button class="later">Решу позже</button>
  </div>`;
}

function greeting(house: House) {
  return `<div class="admission admitted" role="status">
    ${crest(house)}
    <div class="term">Твой факультет</div>
    <h2>${house.name}</h2>
    <p>${house.invitation}</p>
    <button class="cta">Во двор</button>
  </div>`;
}

export function sorting(
  world: Awaited<ReturnType<typeof createWorld>>,
  music: Music,
  enrol: (house: House) => void,
) {
  const { welcome } = world;
  const panel = el("sorting");
  const hud = el("hud");
  let accepted = false;
  let visible = false;
  function show() {
    visible = true;
    panel.innerHTML = choices();
    for (const [i, button] of Array.from(
      panel.querySelectorAll<HTMLButtonElement>("[data-house]"),
    ).entries()) {
      button.onfocus = button.onpointerenter = () => welcome.preview(houses[i]);
      button.onclick = () => choose(houses[i]);
    }
    panel.querySelector<HTMLButtonElement>(".later")!.onclick = close;
    panel
      .querySelector<HTMLButtonElement>("[data-house]")!
      .focus({ preventScroll: true });
  }
  function choose(house: House) {
    if (accepted || !welcome.ready) {
      return;
    }
    accepted = true;
    enrol(house);
    world.tintWand(house.tint);
    welcome.accept(house);
    music.play("seal");
    panel.innerHTML = greeting(house);
    const done = panel.querySelector<HTMLButtonElement>(".cta")!;
    done.onclick = close;
    done.focus({ preventScroll: true });
  }
  function begin() {
    if (!welcome.inReach || welcome.choosing) {
      return;
    }
    welcome.approach();
    music.release();
    music.play("lift");
    panel.hidden = false;
    hud.hidden = true;
    visible = accepted = false;
  }
  function close() {
    panel.replaceChildren();
    welcome.close();
  }
  function update() {
    if (!welcome.choosing) {
      panel.hidden = true;
      hud.hidden = false;
    } else if (welcome.ready && !visible) {
      show();
    }
  }
  function key(event: KeyboardEvent) {
    if (!welcome.choosing) {
      return false;
    }
    const code = event.code;
    if (code === "Escape" && !event.repeat) {
      close();
    } else if (welcome.ready && !accepted) {
      if (/^Digit[1-4]$/.test(code) && !event.repeat) {
        choose(houses[Number(code.slice(-1)) - 1]);
      } else if (
        ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(code)
      ) {
        const rows = Array.from(
          panel.querySelectorAll<HTMLButtonElement>("[data-house]"),
        );
        const current = rows.findIndex((row) => row === document.activeElement);
        const delta = code === "ArrowUp" || code === "ArrowLeft" ? -1 : 1;
        rows[(current + delta + rows.length) % rows.length].focus();
      }
    }
    return true;
  }
  return { begin, update, key };
}
