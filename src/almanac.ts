import {
  months,
  monthsPerSeason,
  nextDay,
  schoolDate,
  seasonNames,
  seasons,
  type Season,
} from "./calendar";
import { icon } from "./icons";

export function seasonSign(season: Season) {
  return icon(season === "winter" ? "snow" : season);
}

export function almanac(day: number) {
  const today = schoolDate(day);
  const pages = seasons.map((season, index) => {
    const start = index * monthsPerSeason;
    const buttons = months
      .slice(start, start + monthsPerSeason)
      .map(([name], offset) => {
        const month = start + offset;
        const selected = month === today.month ? 'aria-current="date"' : "";
        return `<button data-month="${month}" data-action="month-${month}" ${selected}>${name}</button>`;
      });
    return `
      <section class="season" data-season="${season}">
        <button class="vignette" data-action="month-${start}" aria-label="${seasonNames[season]}">
          <span>${seasonSign(season)}${seasonNames[season]}</span>
        </button>
        ${buttons.join("")}
      </section>`;
  });

  return `
    <div class="today">${today.label} · ${seasonNames[today.season]}</div>
    <div class="seasons">${pages.join("")}</div>
    <p class="calendar-note">В каждом месяце семь дней. Выберите месяц или перейдите на следующий день.</p>
    <button class="cta" data-action="next-day">Следующий день · ${schoolDate(nextDay(day)).label}</button>`;
}
