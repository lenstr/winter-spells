import { daysPerMonth } from "../calendar";
import { annexes, wingRoom } from "../castle/wingPlan";
import { icon } from "../icons";
import type { Point } from "../land";
import type { Save } from "../rules";

const stages = ["sonya", "bakery", "rolls", "amulet", "dive"] as const;
export type Friendship = (typeof stages)[number];
export type Friend = "emma" | "sonya";
export const bakery = annexes[1];
export const firstDecember = daysPerMonth * 3;

export function readFriendship(value: unknown) {
  return stages.find((stage) => stage === value);
}

export function visitingFriends(save: Save) {
  return save.day === firstDecember || !!save.friendship;
}

export function hasAmulet(save: Save) {
  return save.friendship === "amulet" || save.friendship === "dive";
}

export function bakeryReady(save: Save, pos: Point) {
  return save.friendship === "bakery" && wingRoom(pos) === bakery;
}

export function friendTarget(save: Save): Friend | undefined {
  if (save.reunited) {
    return;
  }
  if (save.rescue === "pearl") {
    return "emma";
  }
  switch (save.friendship) {
    case "sonya":
    case "rolls":
      return "sonya";
    case "bakery":
    case "dive":
      return undefined;
    default:
      return visitingFriends(save) ? "emma" : undefined;
  }
}

export function nextErrand(
  stage: Friendship,
  rescue?: Save["rescue"],
  reunited?: boolean,
) {
  if (rescue === "pearl") {
    return {
      title: reunited
        ? "Выполнено · Подруги помирились"
        : "Покажи Эмме браслет",
      action: reunited ? "inventory" : "lake",
      location: "Лунное озеро",
    };
  }
  switch (stage) {
    case "sonya":
      return {
        title: "Попроси у Сони амулет воды",
        action: "bells",
        location: "Колокольня",
      };
    case "bakery":
      return {
        title: "Возьми три тёплые булочки",
        action: "wing-" + bakery.id,
        location: "Пекарня",
      };
    case "rolls":
      return {
        title: "Отнеси Соне угощение",
        action: "bells",
        location: "Колокольня",
      };
    case "amulet":
      return {
        title: "Покажи Эмме амулет воды",
        action: "lake",
        location: "Лунное озеро",
      };
    case "dive":
      return {
        title: "С амулетом нырни у пристани",
        action: "lake",
        location: "Лунное озеро",
      };
  }
}

function option(action: string, label: string) {
  return `<button class="cta" type="button" data-action="${action}">${label}</button>`;
}

function say(line: string, choices = option("close", "До встречи!")) {
  return `<div class="summary">Браслет дружбы</div><p aria-live="polite">${line}</p><div class="choices">${choices}</div>`;
}

export function conversation(
  friend: Friend,
  stage?: Friendship,
  rescue?: Save["rescue"],
  reunited?: boolean,
) {
  const bye = option("close", "Пока");
  if (reunited) {
    return say(
      friend === "emma"
        ? "Слышишь? У моего браслета и у того, что остался у Сони, одинаковый звон. Теперь у нас есть третий друг!"
        : "Как же я рада, что поверила Эмме! Мы опять вместе.",
    );
  }
  if (friend === "emma") {
    if (rescue === "pearl") {
      return say(
        "Я узнаю эти два колокольчика! Это и правда мой браслет?",
        option("friend-show", "Показать браслет Эммы") + bye,
      );
    }
    if (!stage) {
      return say(
        "Я уронила в озеро наш браслет дружбы. Соня, моя лучшая подруга, на меня обиделась… Попросишь у неё амулет воды? С ним можно нырнуть и достать браслет.",
        option("friend-accept", "Принять задание") +
          option("close", "Нет, я не буду тебе помогать"),
      );
    }
    if (stage === "amulet") {
      return say(
        "Ура! Соня дала тебе амулет! У меня столько уроков и экзаменов… Оставь его пока у себя. Нырнёшь за браслетом вместо меня? Я тебя награжу!",
        option("friend-dive", icon("amulet") + "Да, я нырну") +
          option("close", "Нет"),
      );
    }
    if (stage === "dive") {
      return say(
        "Амулет у тебя. За краем пристани вода светится голубым. Войди в неё и нажми «Нырнуть». Буду ждать здесь!",
      );
    }
    return say(
      "На браслете два крошечных колокольчика. Когда мы с Соней идём под руку, они звенят в лад. Как же я скучаю по этому звуку…",
      option("friend-guide", "Дальше по заданию") + bye,
    );
  }
  switch (stage) {
    case "sonya":
      return say(
        "Я поссорилась с лучшей подругой. Эмма говорит, что потеряла наш браслет дружбы. Мол, уронила его в воду. Наверняка врёт!",
        option(
          "friend-ask",
          "Дашь, пожалуйста, амулет воды? Я проверю, там ли браслет.",
        ) + bye,
      );
    case "bakery":
      return say(sonyaRequest, option("friend-guide", "В пекарню") + bye);
    case "rolls":
      return say(
        "Как вкусно пахнет! Одна булочка тебе, одна мне… а третью отнесём Эмме. Котёнок под аркой уже выглядывает из-за двери.",
        option("friend-share", "Передать корзинку Соне") + bye,
      );
    case "amulet":
    case "dive":
      return say(
        "У Рыжика теперь полная мисочка. Если увидишь Эмму, скажи, что я всё ещё ношу свой браслет.",
        option("friend-guide", "К озеру") + bye,
      );
    default:
      return say(
        "Мы с Эммой поссорились. Она осталась у Лунного озера.",
        option("lake", "К озеру") + bye,
      );
  }
}

const sonyaRequest =
  "Я просто так ничего не даю. У арки сидит голодный котёнок, а мне надо готовиться к экзаменам. Принеси из пекарни три булочки и попроси угощение для Рыжика. Тогда дам тебе амулет!";

export function sonyaOffer() {
  return say(
    sonyaRequest,
    option("friend-bakery", "Схожу в пекарню") + option("close", "Пока"),
  );
}

export function sonyaGift() {
  return say(
    "Рыжик съел курочку и заигрался с синей лентой! Из такой же мы с Эммой плели браслеты… А вдруг она и правда уронила свой в озеро? Вот амулет воды. Отнеси его ей.",
    option("friend-amulet", icon("amulet") + "Взять амулет воды"),
  );
}

export function pastryBasket() {
  const pastries = ["Луна", "Звёздочка", "Сердечко"].map(
    (shape, index) =>
      `<button type="button" data-action="friend-roll-${index}" aria-pressed="false">
      <svg viewBox="0 0 90 76" aria-hidden="true">
        <defs><radialGradient id="bun${index}" cx=".42" cy=".27" r=".7">
          <stop stop-color="#ffe2a5"/><stop offset=".7" stop-color="#df882f"/><stop offset="1" stop-color="#923d17"/>
        </radialGradient></defs>
        <ellipse cx="46" cy="63" rx="34" ry="7" fill="#060918" opacity=".55"/>
        <path d="${
          [
            "M73 55Q64 70 40 65C7 58 8 15 42 8Q55 6 53 12C18 40 52 60 71 50Q77 50 73 55Z",
            "M45 5Q51 4 57 23L76 23Q87 25 65 43Q81 78 46 58Q12 78 24 43Q3 23 17 23L34 23Q39 5 45 5Z",
            "M45 19C21 -10 -10 28 45 66C100 28 69 -10 45 19Z",
          ][index]
        }" fill="url(#bun${index})" stroke="#fdc469" stroke-width="1.8"/>
        <path d="M25 25l4 2m-7 7 3 2m3 6 4 1m4 8 3 2" stroke="#fff1d2" stroke-width="3" stroke-linecap="round"/>
      </svg>${shape}</button>`,
  );
  return `<p>Пекарь заворачивает для котёнка кусочек курицы. Пока он завязывает ленту, сложи в корзинку три булочки для друзей.</p>
    <div class="pastries">${pastries.join("")}</div>
    <button class="cta" data-action="friend-rolls" disabled>В корзинке · 0 из 3</button>`;
}
