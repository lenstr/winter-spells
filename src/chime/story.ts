import { icon } from "../icons";

const chapters = ["bells", "stones", "return", "friends", "truth"] as const;
export type Chime = (typeof chapters)[number];

export function readChime(value: unknown) {
  return chapters.find((stage) => stage === value);
}

export const title = "Тринадцатый звон";
export const rival = "Феликс Шип";
export const villain = "Барон Тишины";

export function finished(stage?: Chime) {
  return stage === "friends" || stage === "truth";
}

export function errand(stage?: Chime) {
  switch (stage) {
    case "bells":
      return {
        site: "bells",
        step: "Разгадай три загадки",
        where: "Колокольня",
      } as const;
    case "stones":
      return {
        site: "stones",
        step: "Останови Барона Тишины",
        where: "Круг камней",
      } as const;
    case "return":
      return {
        site: "yard",
        step: "Верни Феликсу смех",
        where: "Двор замка",
      } as const;
    case "friends":
    case "truth":
      return {
        site: "yard",
        step: "Сыграй дуэтом с Феликсом",
        where: "Двор замка",
      } as const;
    default:
      return {
        site: "yard",
        step: "Поговори с Феликсом Шипом",
        where: "Двор замка",
      } as const;
  }
}

export function journalChime(stage?: Chime) {
  const { step, where } = errand(stage);
  const done = finished(stage);
  return `<button class="row chime-card${done ? " complete" : ""}" data-action="chime-guide">
    <i class="medal">${icon("bells")}</i>
    <span><strong>${title}</strong><small>${done ? "Выполнено · " : ""}${step} · ${where}</small></span>
    ${icon(done ? "done" : "right")}</button>`;
}

function line(text: string, ...choices: [string, string][]) {
  const buttons = choices.map(
    ([action, label]) =>
      `<button class="cta" data-action="${action}">${label}</button>`,
  );
  return `<div class="summary">${title}</div><p aria-live="polite">${text}</p>
    <div class="choices">${buttons.join("")}</div>`;
}

export function felixLine(stage?: Chime | "confess") {
  switch (stage) {
    case "confess":
      return line(
        "Тринадцатый удар разбудил Барона Тишины. Он забрал мой смех! А теперь хочет забрать у всей школы. В колокольне осталась его записка…",
        ["chime-accept", "Иду в колокольню"],
        ["close", "Пока не могу"],
      );
    case "bells":
      return line(
        "Я пробовал кричать ответы. Ничего. Потом заметил, что на каждом колоколе есть знак. Попробуй ответить звоном!",
        ["chime-guide", "К колоколам"],
        ["close", "Позже"],
      );
    case "stones":
      return line(
        "Слышишь? У Круга камней кто-то смеётся моим смехом! Отрази чары Барона тем же знаком, что летит в тебя.",
        ["chime-guide", "К Кругу камней"],
        ["close", "Позже"],
      );
    case "return":
      return line(
        "Ха… Ха-ха! Получилось! Прости. Я боялся проиграть тебе и решил схитрить. Скажи, что мне теперь делать?",
        ["chime-friends", "Давай дружить"],
        ["chime-truth", "Расскажи всё наставнице"],
      );
    case "friends":
      return line(
        "Знаешь, друзья у меня впервые. Держи второй бубенчик! Если сыграем вместе, даже каменные совы захохочут.",
        ["chime-duet", "Сыграть дуэтом"],
        ["close", "До встречи!"],
      );
    case "truth":
      return line(
        "Скажу ей правду. Даже если придётся всю неделю чистить колокола! А пока возьми второй бубенчик. Сыграем?",
        ["chime-duet", "Сыграть дуэтом"],
        ["close", "До встречи!"],
      );
    default:
      return line(
        "Думаешь, твоя палочка быстрее моей? Я нашёл, как выиграть любую дуэль. Один звон — и у соперника пропадёт голос! Только… вышла ошибка.",
        ["chime-ask", "Что ты натворил?"],
        ["close", "Мне пора"],
      );
  }
}

export const riddles = [
  {
    text: "Что стучит в груди, даже когда вокруг тихо?",
    hint: "Приложи ладонь к груди. Тук-тук!",
    answer: 2,
  },
  {
    text: "У меня шесть лучиков. На тёплой ладони я стану каплей.",
    hint: "Ищи голубой знак зимы.",
    answer: 0,
  },
  {
    text: "Я загораюсь ночью. Упаду — загадай желание!",
    hint: "На небе я золотая, как и мой колокол.",
    answer: 1,
  },
] as const;

export const tones = [
  { name: "Снежинка", icon: "snow", color: "#84e4ff", tint: 0x50cfff },
  { name: "Звезда", icon: "spark", color: "#ffda81", tint: 0xffb526 },
  { name: "Сердце", icon: "heart", color: "#ff95b4", tint: 0xff477b },
] as const;
