import { Recipe, ingredients, runePoint, type BrewEvent } from "./alchemy";
import { icon } from "./icons";
import type { Music } from "./music";
import type { createWorld } from "./world";

function vial(id: number) {
  const { name, key, colour } = ingredients[id];
  const tint = "#" + colour.toString(16).padStart(6, "0");
  const flask = `M26 14V27C26 34 8 38 8 56C8 88 64 88 64 56C64 38 46 34 46 27V14Z`;
  return `<button data-ingredient="${id}" aria-label="${name}" style="--flask:${tint}">
    <svg viewBox="0 0 72 88" aria-hidden="true">
      <defs>
        <linearGradient id="glass-${key}"><stop stop-color="#fcfafb" stop-opacity=".42"/><stop offset=".26" stop-color="#fff" stop-opacity=".04"/><stop offset=".87" stop-color="#37266c" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".36"/></linearGradient>
        <radialGradient id="tonic-${key}" cx=".4" cy=".2" r=".83">
          <stop stop-color="#fff"/><stop offset=".33" stop-color="${tint}"/><stop offset="1" stop-color="${tint}" stop-opacity=".12"/>
        </radialGradient>
      </defs>
      <rect x="28" y="4" width="16" height="14" rx="3" fill="#b17644" stroke="#fdd293"/>
      <path d="${flask}" fill="url(#glass-${key})" stroke="#ffe2a0" stroke-width="1.5"/>
      <path d="M14 48Q24 43 36 48T58 46C75 85 -2 85 14 48Z" fill="url(#tonic-${key})"/>
      <ellipse cx="36" cy="48" rx="22.75" ry="3" fill="${tint}" opacity=".72"/>
      <path d="M24 15H48M26 25H46" stroke-linecap="round" stroke="#f2bc62" stroke-width="4"/>
      <path d="M27 37Q14 46 15 56M18 61v1" stroke="#fff" stroke-width="3" opacity=".8" fill="none" stroke-linecap="round"/>
      <path d="M39 54l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fffada"/>
      <circle cx="40" cy="37" r="2" fill="#fff"/><circle cx="35" cy="31" r="1" fill="#ffcc78"/>
    </svg>
    <strong>${name}</strong><kbd>${id + 1}</kbd>
  </button>`;
}

function starLines(recipe: Recipe) {
  const nodes: readonly number[] = recipe.current.path;
  const path = nodes.map((n) => runePoint(n));
  const xy = path.map(({ x, y }) => x + "," + y);
  const lit = xy.slice(0, recipe.progress);
  const points = [...new Set(nodes)]
    .map((number) => {
      const { x, y } = runePoint(number);
      const active = number === recipe.next;
      const past = nodes.indexOf(number) < recipe.progress;
      const status = active ? "lit" : past ? "past" : "";
      return `<g transform="translate(${x} ${y})" class="${status}" data-node="${number}">
      <circle r="24" class="corona"/>
      <path d="M0 -18L3 -5L12 -11L6 -3L18 0L6 3L12 12L3 6L0 18L-3 6L-12 11L-6 3L-18 0L-6 -3L-12 -11L-3 -5Z"/>
      <text x="21" y="-13">${number}</text>
    </g>`;
    })
    .join("");
  return `
    <circle cx="140" cy="120" r="107" stroke="#eac07348" fill="none" stroke-dasharray="1 5"/>
    <polyline points="${xy.join(" ")}" fill="none" stroke="#ffe6aa99" stroke-dasharray="5 6" stroke-width="2"/>
    <polyline points="${lit.join(" ")}" fill="none" stroke="#73ffe4" stroke-width="3.3" stroke-linejoin="round" class="magic-line"/>
    ${points}`;
}

export function brewGame(
  world: Awaited<ReturnType<typeof createWorld>>,
  music: Music,
  win: () => void,
  travel: () => void,
) {
  const screen = document.getElementById("cauldron")!;
  const hud = document.getElementById("hud")!;
  let recipe = new Recipe();
  let active = false;
  let drawing: number | undefined;
  let previous: { x: number; y: number } | undefined;
  let pressed: HTMLButtonElement | null = null;
  function paint() {
    const { current, round, step } = recipe;
    const success = step === "complete";
    const choices = step === "ingredient";
    const title = success
      ? "Небо ожило"
      : choices
        ? "Северное сияние"
        : `Руна «${current.rune}»`;
    const clue = success
      ? "Над озером зажглось северное сияние. Теперь его можно включать и выключать в меню."
      : choices
        ? current.riddle
        : "Соединяйте светящиеся звёзды пальцем, мышью или клавишами с цифрами.";
    const marks = recipe.order
      .map(
        (_, i) =>
          `<i class="${success || i < round ? "done" : i === round ? "current" : ""}">${icon("spark")}</i>`,
      )
      .join("");
    const controls = choices
      ? `<div class="vials">${ingredients.map((_, i) => vial(i)).join("")}</div>`
      : success
        ? `<button class="cta" data-finish="lake">Посмотреть сияние</button>
      <button class="cta secondary" data-finish="close">Остаться у очага</button>`
        : `<svg id="rune" viewBox="0 0 280 240" aria-label="Созвездие" preserveAspectRatio="xMidYMid meet">${starLines(recipe)}</svg>`;
    screen.innerHTML = `
      <article class="formula" data-phase="${step}">
        <button data-finish="close" class="shut" aria-label="Закрыть">×</button>
        <div class="recipe-stars">${marks}</div>
        <h2>${title}</h2>
        <p aria-live="polite">${clue}</p>
        ${controls}
        <small aria-live="polite">${success ? "Северное сияние · Награда" : choices ? "Выберите ингредиент" : "Следуйте за золотой звездой"}</small>
      </article>`;
  }

  function react(event: BrewEvent, tint: number) {
    switch (event) {
      case "wait":
        return;
      case "mistake": {
        const hint =
          recipe.misses > 1
            ? "Попробуйте «" + recipe.current.name + "»"
            : "Зелье не меняет цвет. Ещё раз!";
        screen.querySelector("small")!.textContent = hint;
        music.play("wand", 0.76, -6);
        return;
      }
      case "selected":
        world.infuse(tint);
        music.play("lift", 1.3, -4);
        break;
      case "point":
        screen.querySelector("#rune")!.innerHTML = starLines(recipe);
        music.play("bell", 0.261 * 2 ** (recipe.progress / 12), -13);
        return;
      case "stage":
        world.infuse(tint);
        music.play("star", 1 + 0.07 * recipe.round);
        break;
      case "complete":
        world.infuse(0x82ffdb);
        win();
        break;
    }
    drawing = undefined;
    previous = undefined;
    paint();
  }

  function close() {
    active = false;
    screen.hidden = true;
    screen.replaceChildren();
    hud.inert = false;
    hud.hidden = false;
    drawing = undefined;
    previous = undefined;
    world.crafting(false);
  }

  screen.onclick = (event) => {
    const button = (event.target as Element).closest("button");
    // A touch that finishes a rune can release over the next recipe.
    if (!button || (event.detail > 0 && pressed !== button)) {
      return;
    }
    const { ingredient, finish } = button.dataset;
    if (finish) {
      close();
      if (finish === "lake") {
        travel();
      }
    } else if (ingredient !== undefined) {
      react(recipe.select(Number(ingredient)), recipe.current.colour);
    }
  };

  function sample(event: PointerEvent) {
    const svg = screen.querySelector<SVGSVGElement>("#rune");
    const matrix = svg?.getScreenCTM();
    if (!matrix) {
      return;
    }
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    const from = previous ?? point;
    const dx = point.x - from.x;
    const dy = point.y - from.y;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 9));
    previous = point;
    // Interpolate fast movements so a low refresh rate cannot skip a star.
    for (let i = 1; i <= count && recipe.step === "trace"; i++) {
      const expected = recipe.next;
      const goal = runePoint(expected);
      if (
        Math.hypot(
          from.x + (dx * i) / count - goal.x,
          from.y + (dy * i) / count - goal.y,
        ) <= 27
      ) {
        const tint = recipe.current.colour;
        react(recipe.trace(expected), tint);
      }
    }
  }
  screen.onpointerdown = (event) => {
    pressed = (event.target as Element).closest("button");
    if ((event.target as Element).closest("#rune") && drawing === undefined) {
      screen.setPointerCapture(event.pointerId);
      drawing = event.pointerId;
      previous = undefined;
      sample(event);
    }
  };
  screen.onpointermove = (event) => {
    if (drawing === event.pointerId) {
      sample(event);
    }
  };
  screen.onpointerup = screen.onpointercancel = (event) => {
    if (drawing === event.pointerId) {
      drawing = undefined;
      previous = undefined;
    }
  };
  function key(event: KeyboardEvent) {
    if (!active) {
      return false;
    }
    if (!event.repeat && event.code === "Escape") {
      close();
    } else if (!event.repeat && /^(Digit|Numpad)[1-9]$/.test(event.code)) {
      const number = Number(event.code.at(-1));
      const tint = recipe.current.colour;
      if (recipe.step === "trace") {
        react(recipe.trace(number), tint);
      } else if (number <= 3) {
        react(recipe.select(number - 1), tint);
      }
    }
    return true;
  }
  function open() {
    recipe = new Recipe();
    active = true;
    world.traveler.stop();
    world.traveler.resetInputs();
    world.crafting(true);
    hud.inert = true;
    hud.hidden = true;
    screen.hidden = false;
    music.play("pages");
    paint();
  }
  return {
    open,
    key,
    get active() {
      return active;
    },
  };
}
