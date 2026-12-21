import type { gameUI } from "../interface";
import type { Music } from "../music";
import type { Passer } from "../people/promenade";
import type { Save } from "../rules";
import type { createWorld } from "../world";
import {
  bakeryReady,
  conversation,
  friendTarget,
  nextErrand,
  pastryBasket,
  sonyaGift,
  sonyaOffer,
  type Friendship,
} from "./story";

export function friendshipQuest(
  world: Awaited<ReturnType<typeof createWorld>>,
  ui: ReturnType<typeof gameUI>,
  save: Save,
  music: Music,
  store: () => void,
  command: (action: string) => void,
) {
  const { traveler } = world;
  const paper = document.getElementById("paper")!;
  const bakery = () => bakeryReady(save, traveler.pos);

  function nearby() {
    const target = friendTarget(save);
    if (!target) {
      return;
    }
    return world.passers.visible.find(
      (actor) => actor.friend === target && actor.distance <= 3.8,
    );
  }

  function talk(actor: Passer) {
    if (!actor.friend) {
      return;
    }
    traveler.rest();
    ui.show(
      "dialogue",
      actor.name,
      `<div id="friend-story" data-friend="${actor.friend}">${conversation(actor.friend, save.friendship, save.rescue, save.reunited)}</div>`,
    );
    world.chat(actor.id);
  }

  function guide() {
    const stage = save.friendship;
    if (!stage) {
      return;
    }
    const step = nextErrand(stage, save.rescue, save.reunited);
    command(step.action);
    ui.notify(step.title + " · " + step.location, 3600);
  }

  function advance(stage: Friendship) {
    save.friendship = stage;
    store();
    music.play("star", stage === "amulet" ? 1.24 : 0.94);
    if (stage === "dive") {
      ui.close();
      traveler.setAmulet(true);
      world.celebrate();
      ui.notify(
        "Амулет воды у тебя! Иди за край пристани, к голубому сиянию.",
        5200,
      );
    } else {
      guide();
    }
  }

  function fillBasket(action: string) {
    if (ui.mode() !== "bakery" || !bakery()) {
      return;
    }
    const button = paper.querySelector<HTMLButtonElement>(
      ".pastries [data-action=" + action + "]",
    );
    if (button && !button.disabled) {
      button.disabled = true;
      button.setAttribute("aria-pressed", "true");
      music.play("star", 0.92 + Number(action.at(-1)) * 0.16);
    }
    const ready = paper.querySelectorAll(
      ".pastries [aria-pressed=true]",
    ).length;
    const take = paper.querySelector<HTMLButtonElement>(
      "[data-action=friend-rolls]",
    )!;
    take.disabled = ready !== 3;
    take.textContent = take.disabled
      ? "В корзинке · " + ready + " из 3"
      : "Отнести корзинку Соне";
    if (action === "friend-rolls" && !take.disabled) {
      advance("rolls");
      return;
    }
    paper
      .querySelector<HTMLButtonElement>(
        ".pastries button:enabled, .cta:enabled",
      )
      ?.focus({ preventScroll: true });
  }

  function choose(action: string) {
    if (action === "friend-guide") {
      guide();
      return;
    }
    if (action.startsWith("friend-roll")) {
      fillBasket(action);
      return;
    }
    const story = paper.querySelector<HTMLElement>("#friend-story");
    if (ui.mode() !== "dialogue" || !story) {
      return;
    }
    const emma = story.dataset.friend === "emma";
    const stage = save.friendship;
    if (emma) {
      if (
        action === "friend-show" &&
        save.rescue === "pearl" &&
        !save.reunited
      ) {
        save.reunited = true;
        store();
        story.innerHTML = `<p>Два колокольчика! Это наш браслет! Оставь его у себя на память. А мы с Соней сплетём ещё один, с тремя колокольчиками. Теперь нас трое!</p><button class="cta" data-action="inventory">Открыть инвентарь</button>`;
        story.querySelector("button")?.focus();
        music.play("seal");
        world.answer();
      } else if (action === "friend-accept" && !stage) {
        advance("sonya");
      } else if (action === "friend-dive" && stage === "amulet") {
        advance("dive");
      }
      return;
    }
    if (action === "friend-ask" && stage === "sonya") {
      story.innerHTML = sonyaOffer();
    } else if (action === "friend-share" && stage === "rolls") {
      story.innerHTML = sonyaGift();
    } else if (action === "friend-bakery" && stage === "sonya") {
      advance("bakery");
      return;
    } else if (action === "friend-amulet" && stage === "rolls") {
      advance("amulet");
      return;
    } else {
      return;
    }
    story.querySelector("button")?.focus({ preventScroll: true });
    world.answer();
  }

  return {
    nearby,
    talk,
    choose,
    bakery,
    bake() {
      traveler.rest();
      ui.show("bakery", "Корзинка для друзей", pastryBasket());
      paper
        .querySelector<HTMLButtonElement>(".pastries button")
        ?.focus({ preventScroll: true });
    },
  };
}
