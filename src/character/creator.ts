import * as T from "three";
import { createWizard, retireWizard } from "../characters";
import { firstNames, second, secondNames, split } from "../duo";
import { icon } from "../icons";
import type { Season } from "../calendar";
import {
  locks,
  robes,
  styles,
  playerName,
  readProfile,
  type Profile,
} from "./profile";

function fitting(canvas: HTMLCanvasElement, draft: Profile, season: Season) {
  const view = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  view.toneMapping = T.ACESFilmicToneMapping;
  view.toneMappingExposure = 0.94;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 12);
  const gold = new T.DirectionalLight(0xffbb60, 5);
  gold.position.set(1, 2, 2);
  const windowLight = new T.DirectionalLight(0xffead5, 2.45);
  windowLight.position.set(-2, 3, -4);
  scene.add(gold, windowLight, new T.HemisphereLight(0xfff1ff, 0xffd5ac, 1.53));
  let actor: ReturnType<typeof createWizard>;
  let angle = -0.29;
  let winter = season === "winter";
  function change() {
    if (actor) {
      retireWizard(actor.root);
    }
    actor = createWizard(draft.slot, second, draft);
    scene.add(actor.root);
    actor.setSeason(winter ? "winter" : "autumn");
  }
  change();
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) {
      return;
    }
    const ratio = Math.min(devicePixelRatio, 2, 1400 / h);
    view.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  let last = 0;
  canvas.onpointerdown = (event) => {
    canvas.setPointerCapture(event.pointerId);
    last = event.clientX;
  };
  canvas.onpointermove = (event) => {
    if (canvas.hasPointerCapture(event.pointerId)) {
      angle += (event.clientX - last) * 0.014;
      last = event.clientX;
    }
  };
  function draw(time: number) {
    const y = winter ? 1 : 0.888;
    camera.position.set(
      0,
      1.25,
      -(winter ? 4.93 : 4.38) * Math.max(1, 0.68 / camera.aspect),
    );
    camera.lookAt(0, y, 0);
    actor.root.rotation.y = angle + Math.sin(time * 1.38) * 0.065;
    actor.update(time, 0, 0);
    view.render(scene, camera);
  }
  return {
    change,
    draw,
    toggle() {
      winter = !winter;
      actor.setSeason(winter ? "winter" : "autumn");
      return winter;
    },
    turn(direction: number) {
      angle += (direction * Math.PI) / 4;
    },
    dispose() {
      observer.disconnect();
      retireWizard(actor.root);
      view.dispose();
      view.forceContextLoss();
    },
  };
}

function shade(value: number) {
  return "#" + value.toString(16).padStart(6, "0");
}

function options(
  key: string,
  names: readonly string[],
  colors?: readonly (readonly [string, number, ...number[]])[],
) {
  return names
    .map((name, index) => {
      const tone = colors?.[index];
      const sample = tone
        ? `style="--tone:${shade(tone[1])};--edge:${shade(tone[3] ?? tone[2])}"`
        : "";
      return `<button type="button" data-part="${key}" data-option="${index}" aria-label="${name}" title="${name}" ${sample}>${tone ? icon("done") : name}</button>`;
    })
    .join("");
}

function form(editing: boolean, season: Season) {
  return `<div class="tailor">
    <div class="looking-glass">
      <div class="sun-dial" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--step:${i}">${icon(i % 2 ? "crest" : "star8")}</i>`).join("")}</div>
      <canvas aria-label="Поверни героя мышкой или пальцем"></canvas>
      <div class="mirror-tools">
        <button type="button" data-turn="-1" aria-label="Повернуть влево">${icon("left")}</button>
        <button type="button" id="dressSeason">${season === "winter" ? "Примерить форму" : "Примерить мантию"}</button>
        <button type="button" data-turn="1" aria-label="Повернуть вправо">${icon("right")}</button>
      </div>
    </div>
    <form>
      <div class="cut-title">${icon("star8")}${split ? (second ? "Игрок 2" : "Игрок 1") : "Зимние чары"}${icon("star8")}</div>
      <h1 id="tailorTitle">${editing ? "Облик героя" : "Создай героя"}</h1>
      <label for="heroName">Имя игрока <small id="letterCount"></small></label>
      <input id="heroName" type="text" maxlength="50" autocomplete="off" spellcheck="false" required>
      <div class="cuts" role="group" aria-label="Пол">${options("slot", ["Волшебница", "Волшебник"])}</div>
      <div class="dress-label">Причёска</div>
      <div class="cuts" role="group" aria-label="Причёска">${options("style", styles)}</div>
      <div class="dress-label">Цвет волос <small id="hairTint"></small></div>
      <div class="swatches" role="group" aria-label="Цвет волос">${options(
        "colour",
        locks.map((item) => item[0]),
        locks,
      )}</div>
      <div class="dress-label">Наряд <small id="outfitName"></small></div>
      <div class="swatches robes" role="group" aria-label="Наряд">${options(
        "robe",
        robes.map((item) => item[0]),
        robes,
      )}</div>
      <button id="saveHero" type="submit">${editing ? "Сохранить" : "На распределение"} ${icon("right")}</button>
      ${editing ? '<button type="button" id="cancelHero">Отмена</button>' : ""}
    </form>
  </div>`;
}

export function creator() {
  let preview: ReturnType<typeof fitting> | undefined;
  function open(
    profile: Profile | undefined,
    season: Season,
    editing: boolean,
    done: (profile: Profile) => void,
  ) {
    if (preview) {
      return;
    }
    const names = second ? secondNames : firstNames;
    const draft: Profile = profile
      ? { ...profile }
      : {
          name: names[0],
          slot: 0,
          style: 0,
          robe: second ? 1 : 0,
          colour: second ? 1 : 0,
        };
    const panel = document.createElement("dialog");
    panel.id = "creator";
    panel.setAttribute("aria-labelledby", "tailorTitle");
    panel.innerHTML = form(editing, season);
    document.body.append(panel);
    const input = panel.querySelector("input")!;
    input.value = draft.name;
    const submit = panel.querySelector<HTMLButtonElement>("#saveHero")!;
    submit.autofocus = true;
    panel.showModal();
    preview = fitting(panel.querySelector("canvas")!, draft, season);
    let customName = !!profile;
    let customStyle = !!profile;
    function count() {
      panel.querySelector("#letterCount")!.textContent =
        Array.from(input.value).length + " / 50";
      submit.disabled = !/\p{L}/u.test(input.value);
    }
    function sync() {
      count();
      for (const button of panel.querySelectorAll<HTMLButtonElement>(
        "[data-part]",
      )) {
        const part = button.dataset.part as keyof Profile;
        button.setAttribute(
          "aria-pressed",
          String(draft[part] === Number(button.dataset.option)),
        );
      }
      panel.querySelector("#outfitName")!.textContent = robes[draft.robe][0];
      panel.querySelector("#hairTint")!.textContent = locks[draft.colour][0];
    }
    sync();
    function close() {
      panel.close();
      preview?.dispose();
      preview = undefined;
      panel.remove();
    }
    panel.oncancel = (event) => {
      event.preventDefault();
      if (editing) {
        close();
      }
    };
    input.onfocus = () => input.select();
    input.oninput = () => {
      customName = true;
      const clean = playerName(input.value);
      if (clean !== input.value) {
        input.value = clean;
      }
      count();
    };
    panel.onclick = (event) => {
      const button = (event.target as Element).closest("button");
      if (!button || !preview) {
        return;
      }
      if (button.id === "cancelHero") {
        close();
        return;
      }
      if (button.id === "dressSeason") {
        button.textContent = preview.toggle()
          ? "Примерить форму"
          : "Примерить мантию";
      }
      if (button.dataset.turn) {
        preview.turn(Number(button.dataset.turn));
      }
      const part = button.dataset.part;
      if (!part) {
        return;
      }
      const index = Number(button.dataset.option);
      if (part === "slot") {
        draft.slot = index === 1 ? 1 : 0;
        if (!customStyle) {
          draft.style = draft.slot;
        }
        if (!customName) {
          input.value = names[draft.slot];
        }
      } else if (part === "style" || part === "robe" || part === "colour") {
        if (part === "style") {
          customStyle = true;
        }
        draft[part] = index;
      }
      sync();
      preview.change();
    };
    panel.querySelector("form")!.onsubmit = (event) => {
      event.preventDefault();
      const result = readProfile({ ...draft, name: input.value });
      if (result) {
        close();
        done(result);
      }
    };
  }
  return {
    open,
    get active() {
      return !!preview;
    },
    draw(time: number) {
      preview?.draw(time);
    },
  };
}
