import { second } from "./duo";
import { icon } from "./icons";

const directions = [
  "Вперёд",
  "Вперёд и вправо",
  "Вправо",
  "Назад и вправо",
  "Назад",
  "Назад и влево",
  "Влево",
  "Вперёд и влево",
];

export function compass(cancel: () => void) {
  const panel = document.createElement("div");
  panel.id = "routeCompass";
  panel.hidden = true;
  panel.innerHTML = `
    <svg class="routeDial" viewBox="0 0 64 64" role="img">
      <circle cx="32" cy="32" r="30" fill="#101d39" stroke="#efc474" stroke-width="1.8"/>
      <circle cx="32" cy="32" r="26.6" stroke="#efc474" stroke-opacity=".7" stroke-width="1.9" stroke-dasharray="1 4.22" fill="none"/>
      <path d="M32 3v4M3 32h5m48 0h5M32 57v4" stroke="#ffe8b1" stroke-width="2"/>
      <g class="routeNeedle">
        <path d="M32 9 48 47 32 39 16 47Z" fill="#1e9999" stroke="#ffc85b" stroke-width="3" stroke-linejoin="round"/>
        <path d="M32 10v27L18 44Z" fill="#9cffe3"/>
        <path d="M32 9v20L24 35Z" fill="#fff5c3"/>
        <path d="M32 9 16 47" fill="none" stroke="#fff0b6" stroke-width="2" stroke-linecap="round"/>
        <path d="m32 27 4 6-4 5-4-5Z" fill="#fff2c0" stroke="#a8642d"/>
      </g>
    </svg>
    <div class="routeDetails">
      <strong></strong>
      <span class="byKeys"><kbd>${second ? "↑ ← ↓ →" : "WASD"}</kbd> Идти</span>
      <span class="byStick">Джойстик</span>
    </div>
    <button type="button" aria-label="Отменить маршрут" title="Отменить маршрут">${icon("cross")}</button>
  `;
  const dial = panel.querySelector("svg")!;
  const needle = panel.querySelector<SVGGElement>(".routeNeedle")!;
  const label = panel.querySelector("strong")!;
  panel.querySelector("button")!.onclick = cancel;
  document.getElementById("hud")!.append(panel);

  let metresShown = -1;
  let sectorShown = -1;
  let angleShown: number | undefined;
  return function update(bearing: number | undefined, metres: number) {
    if (bearing === undefined) {
      if (!panel.hidden) {
        panel.hidden = true;
      }
      return;
    }
    if (panel.hidden) {
      panel.hidden = false;
    }
    if (angleShown !== bearing) {
      needle.style.transform = `rotate(${bearing}rad)`;
      angleShown = bearing;
    }
    const octant = Math.round((bearing * 4) / Math.PI);
    const sector = ((octant % 8) + 8) % 8;
    if (sector !== sectorShown) {
      dial.setAttribute("aria-label", directions[sector]);
      sectorShown = sector;
    }
    const distance = Math.ceil(Math.max(0, metres));
    if (distance !== metresShown) {
      label.textContent = distance + " м";
      metresShown = distance;
    }
  };
}
