import { reefCameraBlocked } from "./friendship/kingdom";
import { second } from "./duo";
import * as T from "three";
import { vec } from "./art";
import { icon } from "./icons";
import type { createWorld } from "./world";

function crop(width: number, height: number, aspect: number) {
  if (!aspect) {
    return { width, height, x: 0, y: 0 };
  }
  const w = Math.min(width, Math.round(height * aspect));
  const h = Math.min(height, Math.round(width / aspect));
  return {
    width: w,
    height: h,
    x: Math.floor((width - w) / 2),
    y: Math.floor((height - h) / 2),
  };
}

const formats = [
  { ratio: 0, title: "Экран" },
  { ratio: 2.39, title: "Кино" },
  { ratio: 1, title: "1 × 1" },
  { ratio: 0.75, title: "3 × 4" },
];

function compose() {
  const screen = document.createElement("section");
  screen.id = "studio";
  screen.hidden = true;
  screen.role = "dialog";
  screen.ariaModal = "true";
  screen.ariaLabel = "Фоторежим";
  screen.innerHTML = `
    <div class="exposure" aria-hidden="true"></div>
    <div class="studio-head">
      <span>${icon("camera")} Фоторежим</span>
      <button class="round" data-shot="exit" title="В игру · ${second ? "H" : "Esc"}" aria-label="Закрыть">${icon("cross")}</button>
    </div>
    <div class="studio-bar">
      <div class="studio-caption" aria-live="polite">Проведите по экрану, чтобы повернуть камеру</div>
      <div class="lenses">
        <button data-shot="ratio" title="Формат кадра" aria-label="Формат кадра">Экран</button>
        <button data-shot="focus" aria-pressed="false" title="Портретное размытие" aria-label="Размыть фон">${icon("aperture")}</button>
        <button data-shot="grid" aria-pressed="false" title="Сетка" aria-label="Сетка">${icon("grid")}</button>
        <input aria-label="Приближение" title="Приближение" type="range" min="0.62" max="2.64" step="0.01" value="1">
        <button data-shot="reset" title="Исходный ракурс" aria-label="Исходный ракурс">${icon("switch")}</button>
        <button data-shot="capture" title="Сохранить PNG · ${second ? "правый Shift" : "Пробел"}" aria-label="Сохранить фотографию">${icon("camera")} <span>Снимок</span></button>
      </div>
    </div>`;
  document.body.append(screen);
  return screen;
}

export function photoMode(world: Awaited<ReturnType<typeof createWorld>>) {
  const screen = compose();
  const hud = document.getElementById("hud")!;
  const frame = screen.querySelector<HTMLDivElement>(".exposure")!;
  const caption = screen.querySelector<HTMLDivElement>(".studio-caption")!;
  const lens = screen.querySelector("input")!;
  const focus = screen.querySelector<HTMLButtonElement>("[data-shot=focus]")!;
  const { traveler, view } = world;
  const { camera, renderer } = view;
  const starting = new T.PerspectiveCamera();
  const target = vec();
  const arm = new T.Spherical();
  const point = vec();
  const obstacle = vec();
  const contacts = new Map<number, T.Vector2>();
  let portrait = false;
  let changed = false;
  let format = 0;
  let active = false;
  let shutter = false;
  let number = 0;

  function composeFrame() {
    const box = crop(innerWidth, innerHeight, formats[format].ratio);
    Object.assign(frame.style, {
      top: box.y + "px",
      left: box.x + "px",
      width: box.width + "px",
      height: box.height + "px",
    });
  }

  function orbit() {
    point.setFromSpherical(arm).add(target);
    // Keep the lens on the playable side of the nearest pillar, door or wall.
    if (!traveler.flight.active) {
      const samples = Math.ceil(arm.radius * 13);
      for (let i = 1; i <= samples; i++) {
        obstacle.lerpVectors(target, point, i / samples);
        if (
          traveler.water.submerged
            ? reefCameraBlocked(obstacle)
            : traveler.cameraBlocked(obstacle)
        ) {
          point.lerpVectors(target, point, (i - 1) / samples);
          break;
        }
      }
    }
    const gap = point.distanceTo(target);
    if (
      gap > (traveler.flight.active ? 2.54 : 0.96) &&
      (traveler.water.submerged || point.y > 0.3)
    ) {
      camera.position.copy(point);
      camera.lookAt(target);
    }
  }

  function draw() {
    if (!active) {
      return;
    }
    if (changed) {
      orbit();
    }
    const zoom = Number(lens.value);
    camera.zoom = starting.zoom * zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    view.focus(portrait ? camera.position.distanceTo(target) : 0, 1.3, false);
    view.draw();
  }

  function reset() {
    camera.position.copy(starting.position);
    camera.quaternion.copy(starting.quaternion);
    camera.zoom = starting.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lens.value = "1";
    changed = false;
    arm.setFromVector3(point.subVectors(camera.position, target));
  }

  function open() {
    traveler.resetInputs();
    hud.hidden = true;
    screen.hidden = false;
    active = true;
    portrait = false;
    focus.hidden = !view.supportsFocus();
    focus.setAttribute("aria-pressed", "false");
    starting.copy(camera, false);
    target.copy(
      traveler.water.submerged ? traveler.avatar.position : traveler.pos,
    );
    target.y += traveler.flight.active
      ? 1.98
      : 1.26 + traveler.jumpHeight - traveler.swimming * 0.77;
    reset();
    composeFrame();
    caption.textContent = "Проведите по экрану, чтобы повернуть камеру";
    draw();
  }

  function exit() {
    active = false;
    contacts.clear();
    screen.hidden = true;
    hud.hidden = false;
    view.focus(0);
    reset();
  }

  async function snapshot() {
    if (shutter) {
      return;
    }
    shutter = true;
    try {
      draw();
      const art = renderer.domElement;
      const box = crop(art.width, art.height, formats[format].ratio);
      const canvas = document.createElement("canvas");
      canvas.width = box.width;
      canvas.height = box.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(art, -box.x, -box.y);
      const file = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!file) {
        throw Error("Нет снимка");
      }
      const link = document.createElement("a");
      link.download =
        "Зимние чары — " + String(++number).padStart(3, "0") + ".png";
      link.href = URL.createObjectURL(file);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      caption.textContent =
        "Снимок · " + box.width + " × " + box.height + " · PNG";
      frame.animate(
        [{ background: "#fff9df84" }, { background: "transparent" }],
        287,
      );
    } catch {
      caption.textContent = "Не удалось сохранить снимок";
    } finally {
      shutter = false;
    }
  }

  function tilt(dx: number, dy: number) {
    changed = true;
    arm.theta -= dx * 0.006;
    arm.phi = T.MathUtils.clamp(arm.phi - dy * 0.005, 0.12, 1.83);
    draw();
  }
  function magnify(ratio: number) {
    lens.value = String(Number(lens.value) * ratio);
    draw();
  }
  function key(event: KeyboardEvent) {
    if (!active) {
      return false;
    }
    if (event.target === lens && /^(Arrow|Home|End|Page)/.test(event.code)) {
      return false;
    }
    if (event.code === "Escape" || event.code === "KeyP") {
      if (!event.repeat) {
        exit();
      }
    } else if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) {
        void snapshot();
      }
    } else if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
      tilt(event.code === "ArrowLeft" ? -12 : 12, 0);
    } else if (event.code === "ArrowUp" || event.code === "ArrowDown") {
      tilt(0, event.code === "ArrowUp" ? -9 : 9);
    } else if (event.code === "Equal" || event.code === "Minus") {
      magnify(event.code === "Minus" ? 0.95 : 1.05);
    }
    return true;
  }
  screen.oncontextmenu = (event) => event.preventDefault();
  screen.onclick = (event) => {
    const button = (event.target as Element).closest("button");
    switch (button?.dataset.shot) {
      case "exit":
        exit();
        break;
      case "capture":
        void snapshot();
        break;
      case "ratio":
        format = (format + 1) % formats.length;
        button.textContent = formats[format].title;
        composeFrame();
        break;
      case "grid":
        button.setAttribute(
          "aria-pressed",
          String(frame.classList.toggle("gridded")),
        );
        break;
      case "focus":
        portrait = !portrait;
        button.setAttribute("aria-pressed", String(portrait));
        draw();
        break;
      case "reset":
        reset();
        draw();
        break;
    }
  };
  screen.onwheel = (event) => {
    event.preventDefault();
    magnify(Math.exp(-event.deltaY * 0.001));
  };
  screen.onpointerdown = (event) => {
    if ((event.target as Element).closest("button,input,.studio-bar")) {
      return;
    }
    screen.setPointerCapture(event.pointerId);
    contacts.set(event.pointerId, new T.Vector2(event.clientX, event.clientY));
  };
  screen.onpointermove = (event) => {
    const point = contacts.get(event.pointerId);
    if (!point) {
      return;
    }
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    const second = [...contacts.values()].find((p) => p !== point);
    const before = second ? second.distanceTo(point) : 0;
    point.set(event.clientX, event.clientY);
    if (second && before > 1) {
      magnify(second.distanceTo(point) / before);
    } else {
      tilt(dx, dy);
    }
  };
  screen.onpointerup = screen.onpointercancel = (event) =>
    contacts.delete(event.pointerId);
  lens.oninput = draw;
  window.addEventListener("resize", () => {
    if (active) {
      composeFrame();
      draw();
    }
  });
  return {
    open,
    key,
    get active() {
      return active;
    },
  };
}
