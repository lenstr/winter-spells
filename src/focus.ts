import { split } from "./duo";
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
  const tabs = Array.from(
    page.querySelectorAll<HTMLButtonElement>(".atlas-tabs button"),
  );
  const stops = Array.from(
    page.querySelectorAll<HTMLButtonElement>(".atlas-stop"),
  );
  const tab = tabs.findIndex((item) => item === document.activeElement);
  const selected = tabs.find(
    (item) => item.getAttribute("aria-pressed") === "true",
  );
  if (tab >= 0) {
    if (code === "ArrowDown") {
      (stops[0] ?? page.querySelector<HTMLButtonElement>(".pin-hall"))?.focus();
    } else if (code !== "ArrowUp") {
      const delta = code === "ArrowLeft" ? -1 : 1;
      tabs[(tab + delta + tabs.length) % tabs.length].focus();
    }
    return;
  }
  if (stops.length) {
    const current = stops.findIndex((item) => item === document.activeElement);
    const step = code === "ArrowUp" || code === "ArrowLeft" ? -1 : 1;
    (stops[current + step] ?? selected)?.focus();
    return;
  }
  if (code === "ArrowUp" && page.querySelector(".pin-hall:focus")) {
    page
      .querySelector<HTMLButtonElement>("[data-action=atlas-castle]")
      ?.focus();
    return;
  }
  const marker =
    page.querySelector<HTMLElement>(".pin:focus") ??
    page.querySelector<HTMLElement>(".you");
  if (!marker) {
    selected?.focus();
    return;
  }
  const origin: [number, number] = [
    parseFloat(marker.style.left),
    parseFloat(marker.style.top),
  ];
  const next = nextLandmark(origin, code);
  if (next) {
    page.querySelector<HTMLElement>(".pin-" + next)?.focus();
  }
}

function practiceKey(page: HTMLElement, event: KeyboardEvent) {
  const practice = page.querySelector<HTMLElement>(".practice");
  if (!practice) {
    return false;
  }
  const options = Array.from(
    practice.querySelectorAll<HTMLButtonElement>("[data-answer]"),
  );
  if (!options.length) {
    return false;
  }
  const { code } = event;
  const course = practice.dataset.course;
  const moves =
    course === "1"
      ? ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]
      : course === "3"
        ? ["ArrowUp", "ArrowRight", "ArrowDown"]
        : [];
  const answer = moves.indexOf(code);
  if (answer !== -1) {
    if (!event.repeat) {
      options[answer].click();
    }
    return true;
  }
  const current = options.findIndex(
    (option) => option === document.activeElement,
  );
  const delta = code === "ArrowLeft" || code === "ArrowUp" ? -1 : 1;
  options[(current + delta + options.length) % options.length].focus();
  return true;
}

function navigateGrid(page: HTMLElement, code: string) {
  const [dx, dy] = directions[code];
  const focused = page.querySelector<HTMLButtonElement>("button:focus");
  if (!focused) {
    page
      .querySelector<HTMLButtonElement>(
        "[data-month][aria-pressed=true], .cta:enabled, .pastries button:enabled",
      )
      ?.focus();
    return;
  }
  const origin = focused.getBoundingClientRect();
  let best = Infinity;
  let next: HTMLButtonElement | undefined;
  for (const candidate of page.querySelectorAll<HTMLButtonElement>(
    "button:enabled",
  )) {
    const rect = candidate.getBoundingClientRect();
    const x = rect.left + rect.width / 2 - origin.left - origin.width / 2;
    const y = rect.top + rect.height / 2 - origin.top - origin.height / 2;
    const ahead = dx * x + dy * y;
    if (ahead < 1) {
      continue;
    }
    const lateral = Math.abs(x * dy - y * dx);
    const score = ahead + lateral + lateral ** 2 / ahead;
    if (score < best) {
      best = score;
      next = candidate;
    }
  }
  next?.focus();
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
  if (
    (split || !event.isTrusted) &&
    page &&
    document.activeElement instanceof HTMLInputElement &&
    document.activeElement.type === "range" &&
    (key === "ArrowLeft" || key === "ArrowRight")
  ) {
    const range = document.activeElement;
    if (key === "ArrowRight") {
      range.stepUp();
    } else {
      range.stepDown();
    }
    range.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  if (page?.dataset.view === "lesson" && practiceKey(page, event)) {
    return true;
  }
  if (
    page &&
    ["calendar", "bakery", "pastime", "cup", "dialogue"].includes(
      page.dataset.view ?? "",
    )
  ) {
    navigateGrid(page, key);
    return true;
  }
  if (page?.dataset.view === "map") {
    navigateAtlas(page, key);
    return true;
  }
  if (
    (page?.dataset.view === "journal" ||
      page?.dataset.view === "schedule" ||
      page?.dataset.view === "lesson" ||
      page?.dataset.view === "train" ||
      page?.dataset.view === "park" ||
      ((split || !event.isTrusted) && page)) &&
    (key === "ArrowUp" || key === "ArrowDown")
  ) {
    return moveFocus(key === "ArrowUp");
  }
  return false;
}
