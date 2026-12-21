import { second } from "../duo";
import { icon } from "../icons";
import type { Music } from "../music";
import type { Save } from "../rules";
import type { gameUI } from "../interface";
import type { travelers } from "../navigation";
import { throne } from "./kingdomPlan";
import {
  type Encounter,
  type Rescue,
  crabLife,
  sharkLife,
  shieldLife,
} from "./rescue";

function combatHint(fight: Encounter) {
  if (fight.hidden) {
    return "Акула прячется. Следи за скалами!";
  }
  if (fight.warning) {
    return "Скоро удар! Нажми на того, кто светится";
  }
  if (fight.blocked) {
    return "Удар отражён!";
  }
  return fight.wave === "shark"
    ? "Нажимай прямо на акулу"
    : "Нажми на каждого краба два раза";
}

function battleDisplay(hud: HTMLElement, retreat: () => void) {
  const panel = document.createElement("section");
  panel.id = "reef-battle";
  panel.hidden = true;
  panel.innerHTML = `
    <div class="reef-vitals">
      <strong></strong><div class="reef-enemies"></div>
      <span class="reef-hearts">${icon("heart").repeat(shieldLife)}</span>
    </div>
    <div class="reef-prompt" role="status"></div>
    <button class="reef-retreat">Отступить</button>`;
  hud.append(panel);
  const title = panel.querySelector("strong")!;
  const life = panel.querySelector(".reef-enemies")!;
  const hearts = panel.querySelectorAll(".reef-hearts svg");
  const prompt = panel.querySelector<HTMLElement>(".reef-prompt")!;
  panel.querySelector("button")!.onclick = retreat;
  let previous = "";
  return (fight?: Encounter) => {
    if (!fight) {
      if (!panel.hidden) {
        panel.hidden = true;
      }
      return;
    }
    if (panel.hidden) {
      panel.hidden = false;
    }
    const shark = fight.wave === "shark";
    const hint = combatHint(fight);
    const stamp = [
      hint,
      fight.wave,
      fight.shield,
      ...fight.targets.map((foe) => foe.energy),
    ].join("/");
    panel.classList.toggle("injured", fight.hurt > 0.42);
    if (previous === stamp) {
      return;
    }
    previous = stamp;
    title.textContent = shark ? "Акула" : "Крабы";
    panel.dataset.wave = fight.wave;
    panel.dataset.phase = fight.hidden
      ? "hiding"
      : fight.warning
        ? "danger"
        : "visible";
    prompt.textContent = hint;
    hearts.forEach((heart, index) =>
      heart.classList.toggle("spent", index >= fight.shield),
    );
    const segments = shark ? sharkLife : crabLife;
    life.innerHTML = fight.targets
      .map((foe) => {
        const parts = Array.from({ length: segments }, (_, i) =>
          i < foe.energy ? "<i></i>" : '<i class="spent"></i>',
        );
        return "<span>" + parts.join("") + "</span>";
      })
      .join("");
  };
}

export function rescueGame(
  traveler: ReturnType<typeof travelers>,
  ui: ReturnType<typeof gameUI>,
  music: Music,
  save: Save,
  store: () => void,
  backToLake: () => void,
) {
  const water = traveler.water;
  const quest = water.rescue;
  quest.reset(save.rescue);
  let charge = shieldLife;
  function retreat() {
    traveler.rest();
    water.retreat();
    ui.close();
    music.play("lift", 0.85, -5);
  }

  const hud = document.getElementById("hud")!;
  const display = battleDisplay(hud, retreat);
  const follow = document.createElement("button");
  follow.className = "reef-follow";
  follow.innerHTML = `<kbd>${second ? "L" : "G"}</kbd> Плыть`;
  follow.title = "Удерживай, чтобы плыть по стрелке";
  follow.hidden = true;
  document.querySelector(".routeDetails")!.append(follow);
  follow.onpointerdown = (event) => {
    follow.setPointerCapture(event.pointerId);
    traveler.keys.add("KeyG");
  };
  follow.onlostpointercapture = () => traveler.keys.delete("KeyG");
  follow.onpointercancel = () => traveler.keys.delete("KeyG");

  function checkpoint(stage: Rescue) {
    save.rescue = stage;
    store();
    music.play("seal", 1.17, -4);
  }

  function command(action: string) {
    const who = water.talking;
    if (action === "reef-track") {
      ui.close();
      if (quest.stage === "pearl") {
        ui.notify("Браслет Эммы и Жемчужина Нерея · В инвентаре", 3200);
      } else if (!traveler.diving) {
        backToLake();
      } else {
        quest.track();
        music.play("pages");
      }
      return;
    }
    if (action === "reef-retry" && quest.battle?.shield === 0) {
      ui.close();
      quest.retry();
      music.play("lift");
      return;
    }
    if (action === "reef-retreat") {
      retreat();
      return;
    }
    if (!who || who.position !== throne) {
      return;
    }
    if (action === "reef-bracelet" && !quest.stage) {
      ui.offerRescue(who);
      music.play("pages", 1.14, -8);
    } else if (action === "reef-accept" && !quest.stage) {
      ui.close();
      quest.reset("crabs");
      checkpoint("crabs");
      ui.notify("Удерживай «Плыть» на компасе, чтобы попасть в пещеру", 3100);
    } else if (action === "reef-reward" && quest.stage === "return") {
      ui.close();
      quest.reset("pearl");
      checkpoint("pearl");
      ui.notify("В инвентаре · Браслет Эммы и Жемчужина Нерея", 4400);
    }
  }

  function update() {
    const diving = traveler.diving;
    const battle = diving ? quest.battle : undefined;
    const hideGuide = !diving || !quest.tracking || !!battle;
    if (follow.hidden !== hideGuide) {
      follow.hidden = hideGuide;
    }
    display(battle);
    if (!diving) {
      return;
    }
    if (quest.stage && quest.stage !== save.rescue) {
      checkpoint(quest.stage);
      if (quest.stage === "shark") {
        ui.notify("Крабы отступили! Решётка открывается", 2700);
      } else if (quest.stage === "return") {
        ui.notify("Акула уплыла! Вернись к Нерею", 3700);
      }
    }
    if (!battle) {
      charge = shieldLife;
      return;
    }
    if (battle.shield < charge) {
      music.play("wand", 0.48, -4);
    }
    charge = battle.shield;
    if (battle.shield === 0) {
      traveler.rest();
      ui.show(
        "reef-retry",
        "Щит погас",
        `
        <p>Амулет защитил тебя. ${battle.wave === "shark" ? "Решётка останется открытой." : "Крабы всё ещё охраняют решётку."}</p>
        <div class="choices"><button class="cta" data-action="reef-retry">Ещё раз</button>
        <button class="cta" data-action="reef-retreat">Отступить</button></div>`,
      );
    }
  }
  return { update, command, retreat };
}
