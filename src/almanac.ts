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
import { matchDays, morningMinutes } from "./tournament/schedule";

export function seasonSign(season: Season) {
  return icon(season === "winter" ? "snow" : season);
}

export function almanac(day: number, draft = day) {
  const today = schoolDate(day);
  const chosen = schoolDate(draft);
  const match = schoolDate(matchDays[chosen.month]);
  const [month, genitive] = months[chosen.month];
  const dates = Array.from({ length: daysPerMonth }, (_, index) => {
    const number = index + 1;
    const tournament = number === match.number;
    const hint = tournament ? ' aria-describedby="match-date"' : "";
    const current =
      chosen.month === today.month && number === today.number
        ? ' aria-current="date"'
        : "";
    return `<li>
      <button type="button" data-action="day-${index}"${hint}
        data-day="${index}" aria-label="${number} ${genitive}"${current} aria-pressed="${number === chosen.number}">${number}</button>
      ${tournament ? icon("broom") : ""}
    </li>`;
  });
  const pages = seasons.map((season, index) => {
    const start = index * monthsPerSeason;
    const names = months
      .slice(start, start + monthsPerSeason)
      .map(([name], offset) => {
        const id = start + offset;
        const current = id === today.month ? ' aria-current="true"' : "";
        return `<button type="button" data-action="month-${id}" data-month="${id}"${current} aria-pressed="${id === chosen.month}">${name}</button>`;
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
    <div class="seasons">${pages.join("")}</div>
    <ol class="calendar-days" aria-label="${month}">${dates.join("")}</ol>
    <div id="match-date" aria-live="polite">
      <strong>${icon("broom")} Квиддич · ${match.label} утром</strong>
      Выйди на поле в первые ${morningMinutes} минут. <span>Карта → Долина → Квиддич</span>
    </div>
    <button class="cta time-travel" data-action="time-travel" type="button"${day === draft ? " disabled" : ""}>
      ${icon("spark")} <span aria-live="polite">${day === draft ? "Выбери месяц и число" : "Перейти · " + chosen.label}</span>
    </button>`;
}
