import { schoolDate } from "../calendar";
import { icon } from "../icons";
import { subjects } from "./plan";

const courses = [
  {
    ...subjects[0],
    sign: "spring",
    result:
      "Цветок раскрылся! Корни пьют воду, листья тянутся к свету, а пыльцу переносят пчёлы.",
  },
  {
    ...subjects[1],
    sign: "wand",
    result:
      "Печать засияла! Чтобы закрепить чары, веди палочку по линиям руны, не разрывая узор.",
  },
  {
    ...subjects[2],
    sign: "stars",
    result:
      "Созвездие зажглось! Запомни его очертания, чтобы узнать этот узор среди других звёзд.",
  },
  {
    ...subjects[3],
    sign: "wind",
    result:
      "Письмо долетело! Восходящий поток поднимает его, а нисходящий помогает мягко снизиться.",
  },
];

function rotate<T>(items: T[], day: number) {
  const offset = day % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

export function schedule(day: number, completed: number[]) {
  const order = rotate([0, 1, 2, 3], day);
  const count = order.filter((index) => completed.includes(index)).length;
  const rows = order
    .map((index, slot) => {
      const course = courses[index];
      const passed = completed.includes(index);
      return `<button type="button" class="row ${passed ? "complete" : ""}" data-action="class-${index}" data-course="${index}">
      <span class="medal">${icon(course.sign)}</span>
      <span>
        <strong>${course.title}</strong>
        <small>${course.teacher}</small>
        <small class="wing-turn">${course.floor}-й этаж · ${course.side < 0 ? "налево" : "направо"}</small>
      </span>
      <span class="period">${passed ? icon("done") + "Повторить" : `Урок ${slot + 1}` + icon("right")}</span>
    </button>`;
    })
    .join("");
  return `<section class="day-plan">
    <div class="date-line">${schoolDate(day).label} ${icon("star8")} ${count === 4 ? "Все уроки пройдены" : `Пройдено ${count} из 4`}</div>
    ${rows}
    <p>Иди под часами в Большой зал. Напротив входа ищи арку «Учебное крыло». Выбери любой урок, и стрелка покажет путь.</p>
  </section>`;
}

interface Task {
  prompt: string;
  drawing: string;
  answers: string[];
  correct: number;
  hint: string;
  total: number;
}

function drawing(content: string) {
  return `<svg class="study-art" viewBox="0 0 300 108" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
}

function flower(step: number, day: number) {
  const height = [0, 24, 44, 55][step];
  const stem = `<path stroke="#78eab9" stroke-width="3" d="M150 80 Q140 ${80 - height / 2} 150 ${80 - height}"/>`;
  const leaves = `<path fill="#79d6ac" stroke="#bafdd5" d="M146 67 Q122 35 108 49 Q122 73 146 67 M146 58 Q169 27 184 40 Q173 63 146 58"/>`;
  const petals = Array.from(
    { length: 8 },
    (_, i) =>
      `<ellipse rx="6" ry="${step === 3 ? 10 : 6}" cy="${step === 3 ? -11 : -3}" transform="rotate(${i * 45})" fill="${["#ffc574", "#ad9bff", "#ff9fba"][day % 3]}" stroke="#fff4d8"/>`,
  ).join("");
  return drawing(`
    <ellipse cx="150" cy="99" rx="66" ry="5" fill="#060918" opacity=".6"/>
    <path d="M128 74 H172 L167 96 Q150 103 133 96Z" fill="#924c44" stroke="#f9ba80"/>
    <rect x="123" y="71" width="54" height="10" rx="4" fill="#bc714c" stroke="#ffdaa3"/>
    <path d="M150 83 L154 89 150 95 146 89Z" fill="#fff2a1"/>
    ${step === 0 ? '<ellipse cx="150" cy="68" rx="7" ry="4" fill="#e1cf9b"/>' : stem + leaves}
    ${step >= 2 ? `<g transform="translate(150 ${80 - height})">${petals}<circle r="5" fill="#fffac2"/></g>` : ""}
    <path d="m88 36 2 7 6 2-6 2-2 7-2-7-6-2 6-2z M207 65l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffdf9f"/>`);
}

function herbology(day: number, step: number): Task {
  const needs = [
    [
      "Семечко спит в сухой земле. Что поможет корешку напиться?",
      "Полить",
      "Сухую землю надо увлажнить. Дай семечку немного воды.",
    ],
    [
      "Росток в тени тянется к окну. Как помочь листьям собрать свет?",
      "Дать свет",
      "Листьям нужен свет. Подвинь горшок поближе к окну.",
    ],
    [
      "На лепестках золотая пыльца. Кто отнесёт её соседнему цветку?",
      "Позвать пчёл",
      "Пыльца прилипает к пушистым лапкам пчёл.",
    ],
  ];
  const [prompt, action, hint] = needs[Math.min(step, 2)];
  const labels = rotate(["Позвать пчёл", "Полить", "Дать свет"], day);
  const signs = rotate(["wing", "waves", "summer"], day);
  return {
    prompt,
    drawing: flower(step, day),
    answers: labels.map((label, i) => icon(signs[i]) + label),
    correct: labels.indexOf(action),
    hint,
    total: needs.length,
  };
}

function charms(day: number, step: number): Task {
  const arrows = ["→", "↓", "←", "↑"];
  const directions = ["вправо", "вниз", "влево", "вверх"];
  const paths = [
    [0, 3, 0, 1, 1, 2],
    [3, 0, 1, 0, 1, 2],
    [0, 0, 3, 2, 3, 0],
  ];
  const moves = paths[day % paths.length].map(
    (value) => (value + Math.floor(day / 3)) % 4,
  );
  const points = [[0, 0]];
  for (const move of moves) {
    const [x, y] = points.at(-1)!;
    points.push([x + [1, 0, -1, 0][move], y + [0, 1, 0, -1][move]]);
  }
  const left = Math.min(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y));
  const positions = points.map(
    ([x, y]) => `${119 + (x - left) * 31},${13 + (y - top) * 31}`,
  );
  const correct = moves[Math.min(step, moves.length - 1)];
  const rune = drawing(`
    <polyline stroke="#a8adcf" stroke-dasharray="2 5" points="${positions.join(" ")}"/>
    <polyline stroke="currentColor" stroke-width="3.5" points="${positions.slice(0, step + 1).join(" ")}"/>
    ${positions.map((point, i) => `<circle transform="translate(${point})" r="${step === i ? 6 : 3}" fill="${i <= step ? "#fff1c8" : "#908cb5"}"/>`).join("")}
    ${moves.map((move, i) => `<text x="${90 + i * 24}" y="102" font-size="21" text-anchor="middle" fill="${i === step ? "#fff3b1" : i < step ? "#7febcf" : "#a1a7be"}">${arrows[move]}</text>`).join("")}`);
  return {
    prompt:
      "Веди палочку от золотой точки. Повтори знаки под руной по порядку.",
    drawing: rune,
    answers: directions.map(
      (word, i) => `<b aria-hidden="true">${arrows[i]}</b>${word}`,
    ),
    correct,
    hint: `Золотая стрелка указывает ${directions[correct]}. Сделай один взмах в эту сторону.`,
    total: moves.length,
  };
}

function astronomy(day: number, step: number): Task {
  const descending = day % 2 !== 0;
  const counts = rotate([6, 4, 8, 5, 7], day);
  const order = [4, 5, 6, 7, 8].map((n) =>
    counts.indexOf(descending ? 12 - n : n),
  );
  const stars = counts.map((rays, index) => {
    const x = 34 + index * 58;
    const y = [65, 34, 72, 29, 60][index];
    const path = Array.from({ length: 2 * rays }, (_, i) => {
      const angle = (Math.PI * i) / rays;
      const r = i % 2 === 0 ? 21 : 8;
      return `${(r * Math.sin(angle)).toFixed(1)},${(-r * Math.cos(angle)).toFixed(1)}`;
    });
    const lit = order.indexOf(index) < step;
    const label = String.fromCharCode(1040 + index);
    const star = `<g transform="translate(${x} ${y})" ${lit ? "" : `data-star="${index}"`}>
      <circle r="26" fill="transparent"/>
      <polygon points="${path.join(" ")}" fill="${lit ? "#ffe396" : "#57417f"}" stroke="${lit ? "#fff6dd" : "#dec4ff"}" stroke-width="1.5"/>
      <text y="4" font-size="12" font-weight="bold" text-anchor="middle" fill="${lit ? "#45305e" : "white"}">${label}</text>
    </g>`;
    return { star, point: `${x},${y}`, label };
  });
  const line = order.slice(0, step).map((i) => stars[i].point);
  const answer = order[Math.min(step, order.length - 1)];
  return {
    prompt: `Сосчитай лучи. Зажги звёзды ${descending ? "от восьми лучей до четырёх" : "от четырёх лучей до восьми"} по порядку.`,
    drawing: drawing(
      `${step > 1 ? `<polyline points="${line.join(" ")}" stroke="#eac4fb" stroke-width="1.5"/>` : ""}${stars.map((star) => star.star).join("")}`,
    ),
    answers: stars.map(
      ({ label }, i) =>
        `<span aria-label="Звезда ${label}, лучей ${counts[i]}">${label}</span>`,
    ),
    correct: answer,
    hint: `Сейчас нужна звезда с таким числом лучей — ${counts[answer]}. Считай от верхнего луча по кругу.`,
    total: stars.length,
  };
}

function wind(day: number, step: number): Task {
  const route = rotate([-1, 0, 1, 0, -1, 1], day);
  const levels = [0];
  for (const delta of route) {
    levels.push(levels.at(-1)! + delta);
  }
  const top = Math.min(...levels);
  const bottom = Math.max(...levels);
  const y = (level: number) => 54 + (level - (top + bottom) / 2) * 33;
  const gates = levels.map(
    (level, i) => `<ellipse cx="${24 + i * 42}" cy="${y(level)}" rx="10" ry="13"
    stroke="${i === step + 1 ? "#ffdb84" : i <= step ? "#80e7c9" : "#6c819c"}" stroke-width="${i === step + 1 ? 3 : 1.6}"/>`,
  );
  const plane = `<g class="lesson-letter" transform="translate(${24 + step * 42} ${y(levels[step])})">
    <path d="M-17 -12 19 0 -17 12 -11 0Z" fill="#fff2cc" stroke="#ae8547"/>
    <path d="M-11 0 19 0 -12 7Z" fill="#cea16b"/>
    </g>`;
  const correct = route[Math.min(step, route.length - 1)] + 1;
  return {
    prompt:
      "Направь письмо сквозь золотое кольцо. Один порыв переносит его к следующему кольцу.",
    drawing: drawing(
      `${Array.from({ length: bottom - top + 1 }, (_, i) => `<path d="M0 ${y(top + i)}H300" stroke="#acdaf9" opacity=".2" stroke-dasharray="3 5"/>`).join("")}${gates.join("")}${plane}`,
    ),
    answers: ["Вверх", "Прямо", "Вниз"].map(
      (text, i) => icon(["ascend", "right", "descend"][i]) + text,
    ),
    correct,
    hint: [
      "Кольцо выше письма. Подними его восходящим потоком.",
      "Кольцо на той же высоте. Дуй прямо.",
      "Кольцо ниже письма. Пусти поток вниз.",
    ][correct],
    total: route.length,
  };
}

const exercises = [herbology, charms, astronomy, wind];

export function lesson(
  index: number,
  day: number,
  done: () => void,
  play: (good: boolean) => void,
) {
  const course = courses[index];
  const exercise = exercises[index];
  let step = 0;
  let task = exercise(day, step);
  function content() {
    const finished = step === task.total;
    const heading = `<div class="date-line">${course.teacher} ${icon("star8")} ${finished ? "Урок пройден" : `Шаг ${step + 1} из ${task.total}`}</div>`;
    const track = `<div class="lesson-track" aria-hidden="true">${Array.from({ length: task.total }, (_, i) => `<i class="${i < step ? "lit" : ""}"></i>`).join("")}</div>`;
    if (finished) {
      return `${heading}${task.drawing}<p role="status">${course.result}</p>
        <button class="cta" type="button" data-action="schedule">Расписание</button>
        <button class="cta secondary" type="button" data-action="close">Вернуться в класс</button>`;
    }
    const buttons = task.answers
      .map(
        (answer, id) =>
          `<button type="button" data-answer="${id}">${answer}</button>`,
      )
      .join("");
    return `${heading}${track}${task.drawing}<p>${task.prompt}</p>
      <div class="lesson-options">${buttons}</div>
      <div class="lesson-tip" aria-live="polite">${step ? "Верно! Продолжай." : ""}</div>`;
  }
  function answer(id: number) {
    if (step === task.total) {
      return;
    }
    const good = id === task.correct;
    play(good);
    if (!good) {
      return task.hint;
    }
    step++;
    task = exercise(day, step);
    if (step === task.total) {
      done();
    }
  }

  function bind(paper: HTMLElement) {
    const panel = paper.querySelector<HTMLElement>(".practice")!;
    function focusFirst() {
      panel.querySelector("button")?.focus({ preventScroll: true });
    }
    focusFirst();
    panel.onclick = (event) => {
      const target = event.target as Element;
      const star = target.closest<SVGElement>("[data-star]");
      const choice = star
        ? panel.querySelector<HTMLButtonElement>(
            `[data-answer="${star.dataset.star}"]`,
          )
        : target.closest<HTMLButtonElement>("[data-answer]");
      if (!choice || !panel.contains(choice) || step === task.total) {
        return;
      }
      event.stopPropagation();
      const feedback = answer(Number(choice.dataset.answer));
      if (feedback) {
        const hint = panel.querySelector<HTMLElement>(".lesson-tip")!;
        hint.classList.add("retry-hint");
        hint.textContent = feedback;
        choice.focus({ preventScroll: true });
        return;
      }
      panel.innerHTML = content();
      focusFirst();
    };
  }
  return {
    answer,
    get html() {
      return `<section class="practice" data-course="${index}">${content()}</section>`;
    },
    bind,
  };
}
