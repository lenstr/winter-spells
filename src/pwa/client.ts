interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

function start() {
  const service = navigator.serviceWorker;
  const version = document.querySelector<HTMLMetaElement>(
    'meta[name="winter-release"]',
  )!.content;
  let install: InstallPrompt | undefined;
  let registration: ServiceWorkerRegistration | undefined;
  let deferred = false;
  let newerActive = false;
  let switching = false;
  const menus = new Set<Document>();

  const banner = document.createElement("aside");
  banner.className = "game-update";
  banner.hidden = true;
  banner.setAttribute("role", "status");
  banner.innerHTML = `
    <strong>Есть новая версия</strong>
    <button type="button" data-later>Позже</button>
    <button type="button" class="cta" data-update>Обновить</button>`;
  banner.querySelector<HTMLButtonElement>("[data-later]")!.onclick = () => {
    deferred = true;
    refresh();
  };
  banner.querySelector<HTMLButtonElement>("[data-update]")!.onclick =
    applyUpdate;
  document.body.append(banner);

  function applyUpdate() {
    if (switching) {
      return;
    }
    const waiting = registration?.waiting;
    if (waiting) {
      switching = true;
      waiting.postMessage("activate-update");
    } else if (newerActive) {
      location.reload();
    }
  }

  function installGame() {
    if (install) {
      const offer = install;
      install = undefined;
      refresh();
      void offer.prompt();
    }
  }

  function refresh() {
    const ready =
      Boolean(registration?.active && registration.waiting) || newerActive;
    banner.hidden = deferred || !ready;
    for (const screen of menus) {
      const settings = screen.querySelector(
        '#paper[data-view="menu"] .settings',
      );
      if (!settings) {
        continue;
      }
      settings.querySelectorAll("[data-pwa]").forEach((node) => node.remove());
      const add = (label: string, action: () => void) => {
        const button = screen.createElement("button");
        button.dataset.pwa = "";
        button.textContent = label;
        button.onclick = action;
        settings.append(button);
      };
      if (ready) {
        add("Обновить игру", applyUpdate);
      }
      if (install) {
        add("Установить игру", installGame);
      }
    }
  }

  // The pause menu is rebuilt on every visit. In split screen each player
  // has their own menu but the app has only one worker and one notification.
  function watchMenu(screen: Document) {
    const paper = screen.getElementById("paper");
    if (paper && !menus.has(screen)) {
      menus.add(screen);
      new MutationObserver(refresh).observe(paper, { childList: true });
      refresh();
    }
  }
  watchMenu(document);
  for (const frame of document.querySelectorAll("iframe")) {
    const watch = () => {
      if (frame.contentDocument) {
        watchMenu(frame.contentDocument);
      }
    };
    frame.addEventListener("load", watch);
    watch();
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    if (!matchMedia("(display-mode: standalone)").matches) {
      event.preventDefault();
      install = event as InstallPrompt;
      refresh();
    }
  });
  window.addEventListener("appinstalled", () => {
    install = undefined;
    refresh();
  });

  service.addEventListener("controllerchange", () => {
    if (switching) {
      location.reload();
      return;
    }
    // A different tab may have accepted the update. Keep this session alive.
    service.controller?.postMessage("get-release");
  });
  service.addEventListener("message", (event) => {
    if (
      event.source === service.controller &&
      event.data?.type === "winter-release"
    ) {
      newerActive = event.data.version !== version;
      refresh();
    }
  });

  async function register() {
    const reg = await service.register("./sw.js", {
      scope: "./",
      updateViaCache: "none",
    });
    registration = reg;
    function observeInstall() {
      const worker = reg.installing;
      if (!worker) {
        return;
      }
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && reg.active) {
          deferred = false;
          refresh();
        }
      });
    }
    reg.addEventListener("updatefound", observeInstall);
    observeInstall();
    service.controller?.postMessage("get-release");
    refresh();

    function check() {
      if (navigator.onLine && !reg.installing) {
        void reg.update().catch(() => {
          // A network change can interrupt a check. Keep playing offline.
        });
      }
    }
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        check();
      }
    });
    setInterval(check, 60 * 60 * 1000);
  }

  function connect() {
    void register().catch(() => {
      window.addEventListener("online", connect, { once: true });
    });
  }
  connect();
}

if (
  window === window.top &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  start();
}

export {};
