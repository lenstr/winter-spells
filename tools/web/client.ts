interface InstallRequest extends Event {
  prompt(): Promise<void>;
}
declare const GODOT_CONFIG: {
  args: string[];
  serviceWorker: string;
  canvasResizePolicy: number;
};
declare const FILE_EDITION: boolean;
declare class Engine {
  constructor(options: typeof GODOT_CONFIG);
  static getMissingFeatures(options: { threads: boolean }): string[];
  startGame(options: {
    onProgress: (bytes: number, total: number) => void;
  }): Promise<void>;
}

const version = document.querySelector<HTMLMetaElement>(
  'meta[name="winter-release"]',
)!.content;
const loading = document.getElementById("loading")!;
const bar = document.getElementById("amount")!;
const phase = document.getElementById("phase")!;
const notice = document.getElementById("notice")!;
const retry = document.getElementById("retry")!;
const upgrade = document.getElementById("update")!;
const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!;
const service = navigator.serviceWorker;
const flags = GODOT_CONFIG.args;
const test = flags.some((flag) =>
  ["--verify", "--profile", "--check-edits"].includes(flag),
);
const runningPwa =
  !FILE_EDITION &&
  location.protocol !== "file:" &&
  (!test || flags.includes("--install-probe"));
const resumeKey = "school-resume:" + location.pathname;
let offer: InstallRequest | undefined;
let registration: ServiceWorkerRegistration | undefined;
let older = false;
let switching = false;
let later = false;
let progress = 0;
let messageTimer: number | undefined;
let lost = false;
let restarting = false;

function report(fraction: number, title: string) {
  progress = Math.max(progress, Math.min(fraction, 1));
  bar.style.width = progress * 100 + "%";
  phase.textContent = title + " · " + Math.round(progress * 100) + " %";
}

function tell(text: string) {
  notice.textContent = text;
  notice.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => (notice.hidden = true), 4400);
}

function showError(message: string) {
  loading.hidden = false;
  retry.hidden = false;
  phase.textContent = message;
  upgrade.hidden = true;
}

function present() {
  const pending = !!(registration?.active && registration.waiting) || older;
  connection.canUpdate = pending;
  connection.canInstall = !!offer;
  upgrade.hidden = !pending || switching || later;
}

function readyToReload() {
  const current = registration?.waiting;
  if (current) {
    current.postMessage("school-activate");
  } else if (older) {
    location.reload();
  } else {
    switching = false;
    present();
  }
}

function update() {
  if (switching) return;
  switching = true;
  present();
  connection.checkpoint?.();
  // Give IndexedDB the end-of-frame sync requested by the game before
  // switching the worker. Other tabs keep their current running instance.
  window.setTimeout(readyToReload, 350);
}

// The engine's editable IME element consumes composition events and key
// presses. Text committed directly by a virtual keyboard, dictation or an
// accessibility tool can instead arrive as a single beforeinput event.
document.addEventListener("beforeinput", (event) => {
  const field = event.target;
  if (
    !(field instanceof HTMLElement) ||
    !field.matches(".ime[contenteditable]") ||
    event.isComposing ||
    event.inputType !== "insertText" ||
    !event.data
  ) {
    return;
  }
  event.preventDefault();
  for (const name of [
    "compositionstart",
    "compositionupdate",
    "compositionend",
  ]) {
    field.dispatchEvent(
      new CompositionEvent(name, {
        data: name === "compositionstart" ? "" : event.data,
        bubbles: true,
      }),
    );
  }
});

function install() {
  if (!offer) return;
  const prompt = offer;
  offer = undefined;
  present();
  void prompt
    .prompt()
    .catch(() => tell("Установку можно повторить через меню браузера."));
}

const connection = {
  canUpdate: false,
  canInstall: false,
  offline: FILE_EDITION,
  checkpoint: undefined as undefined | ((event?: string) => void),
  update,
  install,
};
Object.assign(window, { WinterSchool: connection });
retry.onclick = () => location.reload();
document.getElementById("apply")!.onclick = update;
document.getElementById("later")!.onclick = () => {
  later = true;
  present();
  canvas.focus();
};

function watchRegistration(reg: ServiceWorkerRegistration) {
  function watch() {
    const next = reg.installing;
    if (!next) return;
    next.addEventListener("statechange", () => {
      if (next.state === "installed" && reg.active) {
        later = false;
        present();
      } else if (next.state === "activated") {
        connection.offline = true;
        present();
      }
    });
  }
  reg.addEventListener("updatefound", watch);
  watch();
  function check() {
    if (navigator.onLine && !reg.installing) {
      void reg.update().catch(() => undefined);
    }
  }
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
  setInterval(check, 3600000);
}

async function offlineCopy() {
  if (!runningPwa || !service) return;
  window.addEventListener("beforeinstallprompt", (event) => {
    if (!matchMedia("(display-mode: standalone)").matches) {
      event.preventDefault();
      offer = event as InstallRequest;
      present();
    }
  });
  window.addEventListener("appinstalled", () => {
    offer = undefined;
    present();
  });
  service.addEventListener("controllerchange", () => {
    if (switching) {
      location.reload();
      return;
    }
    service.controller?.postMessage("school-version");
  });
  service.addEventListener("message", (event) => {
    if (
      event.source === service.controller &&
      event.data?.type === "school-version"
    ) {
      older = event.data.version !== version;
      connection.offline = true;
      present();
    }
    if (
      event.data?.type === "school-install" &&
      event.data.version === version &&
      !registration?.active
    ) {
      report(
        (0.78 * event.data.loaded) / event.data.total,
        "Сохраняем игру для работы без сети",
      );
    }
  });
  try {
    registration = await service.register("./sw.js", {
      scope: "./",
      updateViaCache: "none",
    });
    watchRegistration(registration);
    present();
    service.controller?.postMessage("school-version");
    if (
      !registration.active &&
      (registration.installing || registration.waiting)
    ) {
      const first = registration.installing ?? registration.waiting!;
      // Load large assets through the newly installed cache. Otherwise
      // both the service worker and the engine would fetch them at once.
      await new Promise<void>((resolve, reject) => {
        function changed() {
          if (first.state === "activated") resolve();
          if (first.state === "redundant")
            reject(new Error("Incomplete installation"));
        }
        first.addEventListener("statechange", changed);
        changed();
      });
      connection.offline = true;
    }
  } catch {
    if (!service.controller) {
      tell("Автономная копия пока недоступна. Игра загрузится из сети.");
    }
  }
}

function restart() {
  if (restarting) return;
  restarting = true;
  try {
    const previous = Number(sessionStorage.getItem(resumeKey));
    if (previous > 0 && Date.now() - previous < 18000) {
      showError(
        "Не удалось восстановить изображение. Закройте лишние вкладки и повторите запуск.",
      );
      return;
    }
    sessionStorage.setItem(resumeKey, String(Date.now()));
  } catch {
    showError("Не удалось восстановить изображение. Перезапустите игру.");
    return;
  }
  location.reload();
}

canvas.addEventListener(
  "webglcontextlost",
  (event) => {
    event.preventDefault();
    if (lost) return;
    lost = true;
    // Stop issuing draws before WebGL exposes the new context. Runtime
    // resources from the previous context must not be used by that one.
    connection.checkpoint?.("context-lost");
    connection.checkpoint = undefined;
    phase.textContent = "Восстанавливаем изображение";
    loading.hidden = false;
    window.setTimeout(restart, 1500);
  },
  true,
);
canvas.addEventListener("webglcontextrestored", () => {
  if (lost) window.setTimeout(restart, 130);
});
// A window can lose focus without the canvas losing focus, and hidden
// tabs may receive no further animation frames. Notify Godot synchronously.
function focus(active: boolean) {
  if (!lost)
    connection.checkpoint?.(active && !document.hidden ? "focus" : "blur");
}
window.addEventListener("blur", () => focus(false));
window.addEventListener("focus", () => focus(true));
window.addEventListener("pagehide", () => focus(false));
window.addEventListener("pageshow", () => focus(document.hasFocus()));
document.addEventListener("visibilitychange", () => focus(document.hasFocus()));

function configureDisplay() {
  const hints = (
    navigator as Navigator & { userAgentData?: { mobile: boolean } }
  ).userAgentData;
  const handheld =
    hints?.mobile ||
    /Android|iPhone|iPod|iPad/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (
    (!handheld && !flags.includes("--handheld")) ||
    flags.includes("--desktop-display")
  )
    return;
  if (!flags.length) flags.push("--");
  if (!flags.includes("--handheld")) flags.push("--handheld");
  // Keep hit targets in CSS pixels but use extra samples for glyphs and
  // fine details. The engine's window and the DOM must use the same scale.
  GODOT_CONFIG.canvasResizePolicy = 0;
  const density = Math.min(1.75, window.devicePixelRatio || 1);
  Object.assign(window, { winterDensity: density });
  function resize() {
    const width = Math.max(1, Math.round(innerWidth * density));
    const height = Math.max(1, Math.round(innerHeight * density));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  resize();
  window.addEventListener("resize", resize);
}

async function boot() {
  if (typeof Engine === "undefined") {
    showError(
      "Не удалось открыть файлы игры. Проверьте подключение и повторите запуск.",
    );
    return;
  }
  const missing = Engine.getMissingFeatures({ threads: false });
  if (missing.length) {
    showError(
      "Нужны WebAssembly и WebGL 2. Проверьте аппаратное ускорение в браузере.",
    );
    return;
  }
  if (location.hash === "#duo" && !flags.includes("--duo")) {
    if (!flags.length) flags.push("--");
    flags.push("--duo");
  }
  configureDisplay();
  await offlineCopy();
  const start = progress;
  // This page owns registration and the update prompt.
  GODOT_CONFIG.serviceWorker = "";
  const engine = new Engine(GODOT_CONFIG);
  await engine.startGame({
    onProgress: (loaded, total) => {
      if (total > 0) {
        if (loaded >= total) report(0.98, "Готовим первый кадр");
        else
          report(start + ((0.97 - start) * loaded) / total, "Загружаем школу");
      }
    },
  });
  report(1, "Открываем ворота школы");
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
  loading.hidden = true;
  canvas.focus();
  try {
    const restored = Number(sessionStorage.getItem(resumeKey));
    if (restored > 0 && Date.now() - restored < 18000) {
      tell("Игра продолжена с последнего сохранения.");
      window.setTimeout(() => sessionStorage.removeItem(resumeKey), 18000);
    }
  } catch {
    // Private windows can still play without session storage.
  }
}
void boot().catch(() => {
  showError(
    "Игра не загрузилась. Проверьте подключение и свободное место на устройстве.",
  );
});
