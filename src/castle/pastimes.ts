import type { gameUI } from "../interface";
import type { createWorld } from "../world";
import type { Music } from "../music";
import type { Save } from "../rules";
import { icon } from "../icons";
import { Vector3 } from "three";
import { gifts } from "./gifts";
import { inBay, plinth, bannerZ, secretName } from "./secretPlan";
import { wingRoom } from "./wingPlan";

type Game = {
  markup: string;
  mount: (
    board: HTMLElement,
    win: () => void,
    ring: (n: number) => void,
  ) => void;
};

function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function bake(): Game {
  const flavours = ["Мёд", "Корица", "Вишня"];
  const moulds = ["Луна", "Звёздочка", "Сердце"];
  const pictures = [
    ["sleep", "star8", "heart"],
    ["honey", "cinnamon", "cherry"],
  ];
  const order = [Math.floor(Math.random() * 3), Math.floor(Math.random() * 3)];
  const request = moulds[order[0]] + " · " + flavours[order[1]].toLowerCase();
  function tray(row: string[], group: number) {
    const buttons = row.map(
      (name, i) =>
        `<button data-bake="${group}" aria-pressed="false">
         ${icon(pictures[group][i])}${name}
       </button>`,
    );
    return `<div>${buttons.join("")}</div>`;
  }
  return {
    markup: `<p>Испеки печенье по заказу из чайной.</p>
      <div class="order-slip">${icon("letter")} ${request}</div>
      <div class="trays">${[moulds, flavours].map(tray).join("")}</div>
      <p class="feedback" aria-live="polite">Выбери форму и начинку</p>
      <button class="cta" disabled>В печь</button>`,
    mount(board, win, ring) {
      const chosen = [-1, -1];
      const result = board.querySelector(".feedback")!;
      const oven = board.querySelector<HTMLButtonElement>(".cta")!;
      for (let group = 0; group < 2; group++) {
        const row = board.querySelectorAll<HTMLButtonElement>(
          `[data-bake="${group}"]`,
        );
        row.forEach((item, index) => {
          item.onclick = () => {
            chosen[group] = index;
            row.forEach((entry) =>
              entry.setAttribute("aria-pressed", String(entry === item)),
            );
            ring(index);
            oven.disabled = chosen.includes(-1);
            result.textContent = oven.disabled
              ? "Выбери форму и начинку"
              : "Теперь можно печь!";
          };
        });
      }
      oven.onclick = () => {
        if (order[0] !== chosen[0] || order[1] !== chosen[1]) {
          result.textContent =
            order[0] !== chosen[0]
              ? "Сверь форму с заказом"
              : "Проверь начинку";
          return;
        }
        board.querySelector(".trays")!.innerHTML =
          '<div class="kiln"><i></i><b></b></div>';
        result.textContent = "Достань, когда стрелка будет на золотой полоске";
        oven.textContent = "Достать";
        const needle = board.querySelector("b")!;
        const gold = board.querySelector(".kiln i")!;
        oven.onclick = () => {
          const x = needle.getBoundingClientRect();
          const zone = gold.getBoundingClientRect();
          if (x.right >= zone.left && x.left <= zone.right) {
            win();
          } else {
            result.textContent = "Попробуй ещё раз. Поймай золотую полоску!";
          }
        };
      };
    },
  };
}

function archive(): Game {
  const stamps = shuffle([
    "wing",
    "forest",
    "stars",
    "shell",
    "wing",
    "forest",
    "stars",
    "shell",
  ]);
  return {
    markup: `<p>Совы перепутали почту. Найди четыре пары одинаковых печатей.</p>
    <div class="mail-grid">${stamps.map((_, i) => `<button aria-label="Письмо ${i + 1}">${icon("letter")}</button>`).join("")}</div>
    <p class="feedback" role="status">Открой два письма</p>`,
    mount(board, win, ring) {
      const cards = Array.from(board.querySelectorAll("button"));
      const hint = board.querySelector(".feedback")!;
      let faceUp: number[] = [];
      let pairs = 0;
      cards.forEach((card, i) => {
        card.onclick = () => {
          if (faceUp.length === 2) {
            for (const index of faceUp) {
              cards[index].innerHTML = icon("letter");
              cards[index].classList.remove("stamp");
            }
            faceUp = [];
          }
          if (faceUp.includes(i)) {
            return;
          }
          faceUp.push(i);
          card.innerHTML = icon(stamps[i]);
          card.classList.add("stamp");
          ring(pairs);
          if (faceUp.length === 2) {
            if (stamps[faceUp[0]] !== stamps[i]) {
              hint.textContent = "Запомни печати и открой следующее письмо";
              return;
            }
            for (const index of faceUp) {
              cards[index].disabled = true;
            }
            faceUp = [];
            pairs++;
            if (pairs === 4) {
              win();
              return;
            }
            cards.find((entry) => !entry.disabled)?.focus();
          }
          hint.textContent = "Собрано пар · " + pairs + " / 4";
        };
      });
    },
  };
}

function crystalPattern(bits: number) {
  const rays = Array.from({ length: 6 }, (_, n) => {
    const twigs = Array.from({ length: 5 }, (_, i) => {
      if (!(bits & (1 << i))) {
        return "";
      }
      const y = 33 + i * 12;
      return `<path d="M-12 ${y + 10}L0 ${y}L12 ${y + 10}"/>`;
    });
    return `<g transform="rotate(${n * 60})"><path d="M0 0V84L-5 91L0 98L5 91L0 84"/>${twigs.join("")}</g>`;
  });
  return `<svg viewBox="-110 -110 220 220" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round">${rays.join("")}<circle r="19"/></svg>`;
}

function snowflake(): Game {
  const goal = shuffle([0, 1, 2, 3, 4])
    .slice(0, 3)
    .reduce((bits, i) => bits | (1 << i), 0);
  return {
    markup: `<p>Повтори узор слева. Каждая кнопка добавляет веточки на все шесть лучей, от центра к краю.</p>
      <div class="ice-lace"><i>${crystalPattern(goal)}</i><i>${crystalPattern(0)}</i></div>
      <div class="branches">${[1, 2, 3, 4, 5].map((i) => `<button aria-pressed="false">${i}</button>`).join("")}</div>`,
    mount(board, win, ring) {
      const flake = board.querySelector(".ice-lace i:last-child")!;
      let current = 0;
      board.querySelectorAll("button").forEach((button, index) => {
        button.onclick = () => {
          current ^= 1 << index;
          button.setAttribute(
            "aria-pressed",
            String(!!(current & (1 << index))),
          );
          flake.innerHTML = crystalPattern(current);
          ring(index);
          if (current === goal) {
            win();
          }
        };
      });
    },
  };
}

function sunrise(): Game {
  // A beam enters from the left, turns up, right and finally down.
  const cells = [6, 0, 2];
  const mirrors = [false, false, true];
  const tiles = Array.from({ length: 9 }, (_, i) => {
    const mirror = cells.indexOf(i);
    if (mirror !== -1) {
      return `<button aria-label="Повернуть зеркало ${mirror + 1}"></button>`;
    }
    return `<i>${i === 8 ? icon("star8") : ""}</i>`;
  });
  return {
    markup: `<p>Направь луч солнца к звезде. Нажимай на зеркала, чтобы их повернуть.</p>
      <div class="light-box"><svg class="beam" viewBox="0 0 300 300"><path/></svg>
      ${tiles.join("")}
      <span>${icon("summer")}</span></div>`,
    mount(board, win, ring) {
      function draw() {
        let path = "M0 250H50";
        if (!mirrors[0]) {
          path += "V300";
        } else if (!mirrors[1]) {
          path += "V50H0";
        } else {
          path += mirrors[2] ? "V50H250V0" : "V50H250V250";
        }
        board.querySelector(".beam path")!.setAttribute("d", path);
      }
      const box = board.querySelector(".light-box")!;
      cells.forEach((cell, i) => {
        const mirror = box.children[cell + 1] as HTMLButtonElement;
        mirror.setAttribute("aria-pressed", String(mirrors[i]));
        mirror.onclick = () => {
          mirrors[i] = !mirrors[i];
          mirror.setAttribute("aria-pressed", String(mirrors[i]));
          draw();
          ring(i);
          if (mirrors[0] && mirrors[1] && !mirrors[2]) {
            win();
          }
        };
      });
      draw();
    },
  };
}

const titles = [
  "Печенье на заказ",
  "Почтовые печати",
  "Ледяное кружево",
  "Луч рассвета",
];
const actions = [
  "Испечь печенье",
  "Разобрать письма",
  "Собрать снежинку",
  "Повернуть зеркала",
];
const games = [bake, archive, snowflake, sunrise];

export function pastimes(
  world: Awaited<ReturnType<typeof createWorld>>,
  ui: ReturnType<typeof gameUI>,
  save: Save,
  music: Music,
  store: () => void,
) {
  const { traveler } = world;
  const { pos, secrets } = traveler;
  function nearby() {
    if (inBay(pos)) {
      return Math.hypot(Math.abs(pos.x) - plinth, pos.z - bannerZ) < 3.54
        ? pos.x < 0
          ? 2
          : 3
        : undefined;
    }
    const stop = wingRoom(pos);
    if (stop?.index === 3) {
      return pos.x < 0 ? 1 : 0;
    }
  }
  function hint() {
    if (secrets.flag(pos)) {
      return "Коснуться флажка";
    }
    const id = nearby();
    if (id !== undefined) {
      return actions[id];
    }
  }
  function play(id: number) {
    const game = games[id]();
    ui.show("pastime", titles[id], `<div id="pastime">${game.markup}</div>`);
    const board = document.getElementById("pastime")!;
    board.querySelector("button")?.focus({ preventScroll: true });
    function win() {
      const giftsFound = (save.souvenirs ??= []);
      if (!giftsFound.includes(id)) {
        giftsFound.push(id);
        store();
      }
      const [art, name] = gifts[id];
      const clue = [
        "За зимним садом на втором этаже ищи красный флажок на стене.",
        "В коридоре за мастерской карт есть тайник. Ищи синий флажок.",
        "Эта снежинка не растает даже летом.",
        "Теперь у тебя с собой кусочек утреннего солнца.",
      ][id];
      board.innerHTML = `<div class="found-gift">${icon(art)}</div><p>В инвентаре · ${name}</p><p class="note">${clue}</p>
      <button class="cta" data-action="close">Продолжить</button>
      <button class="cta secondary">Ещё раз</button>`;
      board.querySelector("button")!.focus({ preventScroll: true });
      board.querySelector<HTMLButtonElement>(".secondary")!.onclick = () =>
        play(id);
      music.play("seal", 1.14);
    }
    game.mount(board, win, (n) => music.play("star", 0.86 + n * 0.1, -5));
  }
  function use() {
    if (secrets.flag(pos)) {
      const side = Math.sign(pos.x);
      traveler.relocate({
        x: side * 33,
        y: 9,
        z: bannerZ,
        angle: (-side * Math.PI) / 2,
      });
      secrets.wing(pos.x).open = true;
      world.enchant(new Vector3(34.85 * Math.sign(pos.x), 11.38, bannerZ));
      music.play("lift", 0.83);
      ui.notify("Открылся тайник · " + secretName(pos.x), 3200);
      return true;
    }
    const id = nearby();
    if (id === undefined) {
      return false;
    }
    traveler.rest();
    play(id);
    return true;
  }
  return { hint, use };
}
