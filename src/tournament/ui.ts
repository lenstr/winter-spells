import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import { schoolDate } from "../calendar";
import { second } from "../duo";
import { crest, type House } from "../houses";
import { icon } from "../icons";
import type { Save } from "../rules";
import { isMatchMorning, nextMatchDay, morningMinutes } from "./schedule";
import { seeker, team, type Match } from "./match";

export type Teams = [House, House];

export function fixture(save: Save, milliseconds: number) {
  const available = isMatchMorning(save.day, milliseconds);
  const date = schoolDate(available ? save.day : nextMatchDay(save.day));
  const later = milliseconds >= morningMinutes * 60_000;
  const tip = later
    ? "Выбери канун матча и выспись в спальне"
    : "Первые " + morningMinutes + " минут дня";
  return `<button class="fixture" data-action="${available ? "pitch" : "calendar"}">
    ${icon("broom")}
    <span><strong>Квиддич · ${available ? "сегодня" : date.label} утром</strong><small>${tip}</small></span>
    <b>${available ? "К полю" : "Календарь"} ${icon("right")}</b>
  </button>`;
}

function banner(teams: Teams, score?: number[]) {
  return `<div class="cup-teams">
    <span>${crest(teams[0])}${teams[0].name}</span>
    <strong>${score ? score.join(" ∶ ") : icon("broom")}</strong>
    <span>${crest(teams[1])}${teams[1].name}</span>
  </div>`;
}

export function invite(day: number, teams: Teams, joining: boolean) {
  const key = second ? "Enter" : "F";
  return `<div class="kicker">${schoolDate(day).label} · ${joining ? "Матч уже идёт" : "Кубок факультетов"}</div>
    ${banner(teams)}
    <div class="cup-roles">
      <button class="cta" data-action="cup-seeker">
        ${icon("wing")}<span><b>Ловец</b><small>Догони снитч · +150</small></span>
      </button>
      <button class="cta" data-action="cup-chaser">
        ${icon("broom")}<span><b>Охотник</b><small>Забивай голы · +10</small></span>
      </button>
    </div>
    <p>В каждой команде семь игроков. Три охотника передают квоффл и бросают его в кольца. Вратарь защищает ворота, а два загонщика отбивают бладжеры.</p>
    <p>Когда ловец поймает золотой снитч, матч закончится. Победит команда, набравшая больше очков.</p>
    <p class="note">Ловец хватает снитч на лету. Охотник нажимает ${key} для паса, перехвата или броска. Опасайся двух тёмных мячей, они замедляют метлу.</p>
    <button class="cta secondary" data-action="cup-practice">Свободный полёт</button>`;
}

export function outcome(match: Match, id: number, teams: Teams, wins: number) {
  const side = team(id);
  const margin = match.score[side] - match.score[1 - side];
  const catcher = match.caughtBy!;
  const who =
    catcher === id
      ? "Снитч у тебя!"
      : "Снитч у команды «" + teams[team(catcher)].name + "»!";
  return {
    title: margin === 0 ? "Ничья" : margin > 0 ? "Победа!" : "Матч окончен",
    html: `${banner(teams, match.score)}
      <p>${who} Ловля принесла 150 очков.</p>
      <p class="note">Победных турниров · ${wins}<br>Следующий матч · ${schoolDate(nextMatchDay(match.day)).label} утром</p>
      <button class="cta" data-action="close">Вернуться на поле</button>`,
  };
}

function caption(node: Element, text: string) {
  if (node.textContent !== text) {
    node.textContent = text;
  }
}

export function scoreboard(camera: PerspectiveCamera) {
  const board = document.createElement("section");
  board.id = "scoreboard";
  board.hidden = true;
  board.setAttribute("aria-label", "Счёт матча");
  const marker = document.createElement("div");
  marker.id = "cup-target";
  marker.hidden = true;
  marker.innerHTML = "<i></i>";
  const needle = marker.querySelector("i")!;
  const hud = document.getElementById("hud")!;
  hud.append(board, marker);
  const screen = new Vector3();
  let tally: HTMLElement;
  let order: HTMLElement;

  function show(teams: Teams) {
    board.innerHTML = banner(teams, [0, 0]) + '<div class="cup-order"></div>';
    tally = board.querySelector("strong")!;
    order = board.querySelector(".cup-order")!;
    hud.classList.add("playing-cup");
    board.hidden = false;
  }

  function pointTo(target: Vector3, gold: boolean) {
    screen.copy(target).project(camera);
    const behind = screen.z > 1;
    const dx = behind ? -screen.x : screen.x;
    const dy = behind ? screen.y : -screen.y;
    const outside = behind || Math.abs(dx) > 0.87 || Math.abs(dy) > 0.55;
    const x = behind
      ? dx < 0
        ? -0.87
        : 0.87
      : MathUtils.clamp(dx, -0.87, 0.87);
    const y = MathUtils.clamp(dy, -0.55, 0.55);
    marker.style.transform =
      "translate(" + (50 + x * 50) + "vw, " + (50 + y * 50) + "vh)";
    marker.classList.toggle("outside", outside);
    marker.classList.toggle("gold", gold);
    const bearing = Math.atan2(behind ? 0 : dy, dx);
    needle.style.transform = outside ? "rotate(" + bearing + "rad)" : "";
    marker.hidden = false;
  }

  function update(match: Match, id: number) {
    const rider = match.riders[id];
    const catcher = seeker(id);
    const carrying = match.carrier === id;
    const target = catcher
      ? match.snitch
      : carrying
        ? match.aim(id)
        : match.quaffle;
    const gap = Math.round(rider.position.distanceTo(target));
    const delta = target.y - rider.position.y - 1;
    const height =
      Math.abs(delta) < 1.8 ? "" : delta > 0 ? " · Выше" : " · Ниже";
    const task = catcher
      ? "Ловец · Снитч"
      : carrying
        ? "Охотник · Кольцо"
        : "Охотник · Квоффл";
    caption(tally, match.score.join(" ∶ "));
    caption(
      order,
      rider.slowed > 0
        ? "Удар бладжера · Медленнее!"
        : task + " · " + gap + " м" + height,
    );
    pointTo(target, catcher || carrying);
  }

  return {
    show,
    update,
    hide() {
      hud.classList.remove("playing-cup");
      board.hidden = marker.hidden = true;
    },
  };
}
