// The school year starts in September. A date is a zero-based game day,
// independent of the wall clock and the timers in magical trials.
export const seasons = ["autumn", "winter", "spring", "summer"] as const;
export type Season = (typeof seasons)[number];

export const seasonNames: Record<Season, string> = {
  autumn: "Осень",
  winter: "Зима",
  spring: "Весна",
  summer: "Лето",
};

export const months = [
  ["Сентябрь", "сентября"],
  ["Октябрь", "октября"],
  ["Ноябрь", "ноября"],
  ["Декабрь", "декабря"],
  ["Январь", "января"],
  ["Февраль", "февраля"],
  ["Март", "марта"],
  ["Апрель", "апреля"],
  ["Май", "мая"],
  ["Июнь", "июня"],
  ["Июль", "июля"],
  ["Август", "августа"],
] as const;

export const daysPerMonth = 7;
export const daysPerYear = months.length * daysPerMonth;
export const monthsPerSeason = months.length / seasons.length;

export function readDay(value: unknown): number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < daysPerYear
    ? value
    : 0;
}

export function schoolDate(day: number) {
  const month = Math.floor(day / daysPerMonth);
  const number = (day % daysPerMonth) + 1;
  const season = seasons[Math.floor(month / monthsPerSeason)];
  return {
    month,
    number,
    season,
    label: `${number} ${months[month][1]}`,
  };
}

export function firstDayOfSeason(season: Season) {
  return seasons.indexOf(season) * monthsPerSeason * daysPerMonth;
}

export function nextDay(day: number) {
  return (day + 1) % daysPerYear;
}
