import { monthsPerSeason, seasons } from "./calendar";
import { pins } from "./cartography";
import { siteIds, type Site } from "./land";

// Tab switches heroes while exploring. With a panel open it navigates its
// visible controls, skipping buttons hidden at the current screen size.
function moveFocus(reverse: boolean) {
  const overlay = document.querySelector<HTMLElement>(
    "#modal:not([hidden]), #sorting:not([hidden]), #studio:not([hidden]), #cauldron:not([hidden]), #epilogue:not([hidden])",
  );
  if (!overlay) {
    return false;
  }
  const enabled = overlay.querySelectorAll<HTMLElement>(
    "button:enabled,input:enabled,[tabindex='0']",
  );
  const visible = Array.from(enabled).filter(
    (node) =>
      node.getClientRects().length > 0 &&
      getComputedStyle(node).visibility !== "hidden",
  );
  const count = visible.length;
  if (count) {
    const current = visible.findIndex(
      (node) => node === document.activeElement,
    );
    const start = reverse ? count - 1 : 0;
    const target =
      current < 0 ? start : (current + (reverse ? -1 : 1) + count) % count;
    visible[target].focus();
  }
  return true;
}

const directions: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
};

// Score in atlas coordinates so a rotation of the phone does not alter
// which landmark an arrow selects. Prefer a pin directly ahead to a
// slightly closer one that would require crossing the map sideways.
export function nextLandmark(origin: [number, number], code: string) {
  const [dx, dy] = directions[code];
  let best = Infinity;
  let next: Site | undefined;
  for (const id of siteIds) {
    const x = pins[id][0] - origin[0];
    const y = pins[id][1] - origin[1];
    const ahead = dx * x + dy * y;
    if (ahead < 0.7) {
      continue;
    }
    const sideways = Math.abs(x * dy - y * dx);
    const score = ahead + sideways + sideways ** 2 / ahead;
    if (score < best) {
      best = score;
      next = id;
    }
  }
  return next;
}

function navigateAtlas(page: HTMLElement, code: string) {
  const marker = page.querySelector<HTMLElement>(".pin:focus, .you")!;
  const origin: [number, number] = [
    parseFloat(marker.style.left),
    parseFloat(marker.style.top),
  ];
  const next = nextLandmark(origin, code);
  if (next) {
    page.querySelector<HTMLElement>(".pin-" + next)?.focus();
  }
}

function navigateMonths(page: HTMLElement, key: string) {
  const focused = page.querySelector<HTMLElement>("[data-month]:focus");
  const current =
    focused ?? page.querySelector<HTMLElement>('[aria-current="date"]')!;
  const month = Number(current.dataset.month);
  const [horizontal, vertical] = directions[key];
  const season = Math.floor(month / monthsPerSeason);
  const offset = month % monthsPerSeason;
  const nextSeason = (season + horizontal + seasons.length) % seasons.length;
  const nextOffset = (offset + vertical + monthsPerSeason) % monthsPerSeason;
  const next = nextSeason * monthsPerSeason + nextOffset;
  page.querySelector<HTMLElement>(`[data-month="${next}"]`)?.focus();
}

export function panelKey(event: KeyboardEvent) {
  const key = event.code;
  if (key === "Tab") {
    return moveFocus(event.shiftKey);
  }
  if (!Object.hasOwn(directions, key)) {
    return false;
  }
  const page = document.querySelector<HTMLElement>(
    "#modal:not([hidden]) #paper",
  );
  if (page?.dataset.view === "calendar") {
    navigateMonths(page, key);
    return true;
  }
  if (page?.dataset.view === "map") {
    navigateAtlas(page, key);
    return true;
  }
  if (
    page?.dataset.view === "journal" &&
    (key === "ArrowUp" || key === "ArrowDown")
  ) {
    return moveFocus(key === "ArrowUp");
  }
  return false;
}
