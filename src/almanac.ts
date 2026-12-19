import {
  daysPerMonth,
  months,
  monthsPerSeason,
  schoolDate,
  seasonNames,
  seasons,
  type Season,
} from "./calendar";
import { icon } from "./icons";

export function seasonSign(season: Season) {
  return icon(season === "winter" ? "snow" : season);
}

const moon = `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
  <path d="M15 3a13.4 13.4 0 1 0 14 16A12 12 0 0 1 15 3Z" fill-opacity=".26" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="m23 2 1.4 5.6L30 9l-5.6 1.4L23 16l-1.4-5.6L16 9l5.6-1.4Z"/>
</svg>`;

export function almanac(day: number) {
  const today = schoolDate(day);
  const [month, genitive] = months[today.month];
  const dates = Array.from({ length: daysPerMonth }, (_, index) => {
    const number = index + 1;
    const current = number === today.number ? ' aria-current="date"' : "";
    return `<li aria-label="${number} ${genitive}"${current}>${number}</li>`;
  });
  const pages = seasons.map((season, index) => {
    const start = index * monthsPerSeason;
    const names = months
      .slice(start, start + monthsPerSeason)
      .map(([name], offset) => {
        const id = start + offset;
        const current = id === today.month ? ' aria-current="true"' : "";
        return `<span data-month="${id}"${current}>${name}</span>`;
      });
    return `
      <section class="season" data-season="${season}">
        <div class="vignette">
          <span>${seasonSign(season)}${seasonNames[season]}</span>
        </div>
        ${names.join("")}
      </section>`;
  });

  return `
    <div class="today">Сегодня · ${today.label}</div>
    <ol class="calendar-days" role="list" aria-label="${month}">${dates.join("")}</ol>
    <div class="seasons">${pages.join("")}</div>
    <p class="calendar-note">${moon}<span>Новый день начнётся, когда вы уснёте в своей кровати.</span></p>`;
}
