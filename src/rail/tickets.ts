import { icon } from "../icons";
import { destinationName, type Journey } from "./journey";

const stops = [
  { id: 0, detail: "Мельница и цветочный фонтан", icon: "heart" },
  { id: 1, detail: "Парусники и маяк у моря", icon: "waves" },
  { id: -1, detail: "Обратно к замку", icon: "academy" },
];

export function tickets(journey: Journey) {
  const choices = stops
    .filter((stop) => stop.id !== journey.town)
    .map((stop) => {
      const action = stop.id === -1 ? "home" : String(stop.id);
      return `<button class="row" data-action="rail-${action}">
      <i class="medal">${icon(stop.icon)}</i>
      <span><strong>${destinationName(stop.id)}</strong><small>${stop.detail}</small></span>
      ${icon("right")}</button>`;
    });
  return (
    choices.join("") +
    `<button class="cta secondary" data-action="rail-stand">Встать и выбрать другое купе</button>`
  );
}
