import { daysPerMonth, months } from "../calendar";

// Give new pupils three days to settle in before the first fixture.
export const matchDays: readonly number[] = months.map((_, month) =>
  month === 0 ? 3 : month * daysPerMonth,
);
export const morningMinutes = 5;

export function isMatchDay(day: number) {
  return matchDays.includes(day);
}

export function isMatchMorning(day: number, milliseconds: number) {
  return (
    isMatchDay(day) &&
    milliseconds >= 0 &&
    milliseconds < morningMinutes * 60_000
  );
}

export function nextMatchDay(day: number) {
  return matchDays.find((fixture) => fixture > day) ?? matchDays[0];
}
