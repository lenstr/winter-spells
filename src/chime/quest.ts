import { Vector3 } from "three";
import { el, type gameUI } from "../interface";
import { distance, sites, type Site } from "../land";
import type { Music } from "../music";
import type { Save } from "../rules";
import type { createWorld } from "../world";
import { EchoDuel, reflections, returnTime } from "./duel";
import { chimePanel } from "./panel";
import { chimeStage, baronSpot } from "./stage";
import {
  errand,
  felixLine,
  finished,
  riddles,
  tones,
  type Chime,
} from "./story";

type World = Awaited<ReturnType<typeof createWorld>>;

export function chimeQuest(
  world: World,
  ui: ReturnType<typeof gameUI>,
  save: Save,
  music: Music,
  store: () => void,
  travel: (site: Site) => void,
  regularTrial: () => void,
) {
  const { traveler, felix } = world;
  const { pos } = traveler;
  const stage = chimeStage(world);
  const panel = chimePanel(choose, cast, pick);
  let question: number | undefined;
  let duel: EchoDuel | undefined;
  const duetNotes = [2, 0, 1, 2, 1, 0, 1, 2];
  let duetIndex = duetNotes.length;
  let nextNote = 0;
  const glint = new Vector3();

  function saveStage(value: Chime) {
    save.chime = value;
    store();
  }

  function guide() {
    const { site, step } = errand(save.chime);
    travel(site);
    if (traveler.destination === site) {
      ui.notify(step, 3000);
    }
  }

  function nearby() {
    if (
      traveler.flight.active ||
      traveler.airborne ||
      traveler.diving ||
      traveler.ride.active ||
      traveler.journey.locked
    ) {
      return;
    }
    if (save.chime === "bells" && distance(pos, sites.bells) < 3.05) {
      return "bells";
    }
    if (save.chime === "stones" && distance(pos, baronSpot) < 7.1) {
      return "stones";
    }
    if (pos.distanceTo(felix.root.position) < 3.5 && traveler.guidedStar < 0) {
      return "felix";
    }
  }

  function hint() {
    switch (nearby()) {
      case "bells":
        return "Разгадать записку";
      case "stones":
        return "Вызвать Барона";
      case "felix":
        return "Поговорить · Феликс";
      default:
        return "";
    }
  }

  function talk() {
    traveler.rest();
    felix.confess(false);
    ui.show(
      "dialogue",
      felix.name,
      `<div id="chime-story">${felixLine(save.chime)}</div>`,
    );
    world.chat(felix.id);
    music.play("pages", 0.9, -6);
  }

  function command(action: string, free: boolean) {
    const canTalk =
      free &&
      !traveler.flight.active &&
      !traveler.airborne &&
      !traveler.journey.locked &&
      !traveler.ride.active &&
      pos.distanceTo(felix.root.position) < 10.5;
    if (action === "chime-talk") {
      if (canTalk) {
        talk();
      }
      return;
    }
    if (action === "chime-guide") {
      const { site } = errand(save.chime);
      if (site === "yard" && canTalk) {
        talk();
      } else if (free && nearby() === site) {
        // Sonya and the forester can have an errand at the same stop.
        // Picking this story explicitly bypasses the shared action key.
        ui.close();
        open();
      } else {
        guide();
      }
      return;
    }
    const script = document.getElementById("chime-story");
    if (ui.mode() !== "dialogue" || !script) {
      return;
    }
    if (action === "chime-ask" && !save.chime) {
      felix.confess(true);
      script.innerHTML = felixLine("confess");
      music.play("bell", 0.137, -6);
    } else if (action === "chime-accept" && !save.chime) {
      saveStage("bells");
      music.play("star");
      guide();
      return;
    } else if (
      (action === "chime-friends" || action === "chime-truth") &&
      save.chime === "return"
    ) {
      saveStage(action === "chime-friends" ? "friends" : "truth");
      script.innerHTML = felixLine(save.chime);
      music.play("seal");
    } else if (action === "chime-duet" && finished(save.chime)) {
      ui.close();
      duetIndex = 0;
      nextNote = world.elapsed;
      return;
    } else {
      return;
    }
    script.querySelector("button")?.focus({ preventScroll: true });
    world.answer();
  }

  function open() {
    const offer = nearby();
    if (!offer) {
      return false;
    }
    if (offer === "bells") {
      traveler.relocate({ ...sites.bells, y: 0 });
      question = 0;
      panel.puzzle(question, false);
    } else if (offer === "stones") {
      stage.enter();
      duel = new EchoDuel();
      panel.duel(duel);
    } else {
      talk();
      return true;
    }
    el("hud").hidden = true;
    el("message").hidden = true;
    music.play("pages", 0.78);
    return true;
  }

  function close() {
    duel = undefined;
    question = undefined;
    traveler.resetInputs();
    stage.leave();
    panel.hide();
    el("hud").hidden = false;
  }

  function choose(action: string) {
    if (action === "exit") {
      close();
    } else if (
      action === "trial" &&
      question !== undefined &&
      save.chime === "bells"
    ) {
      close();
      regularTrial();
    } else if (duel && action === "fight") {
      duel.start();
      panel.duel(duel);
      music.play("wand", 0.68);
    } else if (
      (action === "stones" || action === "return") &&
      action === save.chime
    ) {
      close();
      guide();
    }
  }

  function pick(x: number, y: number) {
    const target = world.pick(x, y, false, false);
    if (target && !("lamp" in target)) {
      cast(target.index);
    }
  }

  function cast(index: number) {
    if (question !== undefined && question < riddles.length) {
      world.flash(index);
      music.bell(index);
      const mistake = riddles[question].answer !== index;
      if (!mistake) {
        question++;
        if (question === riddles.length) {
          saveStage("stones");
          music.play("seal");
          world.celebrate();
        }
      }
      panel.puzzle(question, mistake);
    } else if (duel?.phase === "attack") {
      duel.cast(index);
      if (duel.hits === reflections) {
        // Even if Escape is pressed during the last flash, the player
        // has already earned the bell and can head back to the courtyard.
        saveStage("return");
      }
      transition(duel);
    }
  }

  function transition(game: EchoDuel) {
    switch (game.phase) {
      case "attack":
        music.play("wand", 0.66, -3);
        break;
      case "counter":
        world.enchant(stage.origin);
        music.bell(game.symbol);
        break;
      case "hurt":
        world.burst(stage.mark, 0xd559a9, 70, 1);
        music.play("pages", 0.6);
        break;
      case "vanish":
        music.play("seal");
        world.burst(stage.origin, 0xffcf70, 150, 1.8, 1.8);
        break;
      case "won":
        world.celebrate();
        music.bell(2);
        break;
    }
    panel.duel(game);
  }

  function update(dt: number) {
    if (question !== undefined) {
      stage.bells();
      return;
    }
    if (!duel) {
      return;
    }
    const { age, phase } = duel;
    duel.tick(dt);
    if (phase !== duel.phase) {
      transition(duel);
    }
    if (duel.phase === "attack") {
      panel.progress(1 - duel.travel);
    }
    if (phase === "counter" && age < returnTime && duel.age >= returnTime) {
      world.burst(stage.origin, tones[duel.symbol].tint, 64);
    }
    stage.update(duel);
  }

  function walk() {
    stage.approach(save.chime === "stones");
    if (duetIndex >= duetNotes.length || world.elapsed < nextNote) {
      return;
    }
    if (!finished(save.chime) || pos.distanceTo(felix.root.position) > 12) {
      duetIndex = duetNotes.length;
      return;
    }
    const tone = duetNotes[duetIndex];
    const fromFelix = duetIndex % 2 === 0;
    glint.copy(fromFelix ? felix.root.position : pos);
    glint.y += 1.88;
    music.bell(tone);
    world.burst(glint, tones[tone].tint, 46, 0.82, 1.32);
    if (!fromFelix) {
      traveler.face(felix.root.position);
    }
    duetIndex++;
    nextNote = world.elapsed + (duetIndex === 3 ? 0.57 : 0.31);
    if (duetIndex === duetNotes.length) {
      world.celebrate();
      ui.notify("Дуэт звонарей · Сыграть снова можно у Феликса", 3600);
    }
  }

  return {
    command,
    hint,
    open,
    update,
    walk,
    key: panel.key,
    get active() {
      return question !== undefined || !!duel;
    },
  };
}
