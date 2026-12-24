import { chimeQuest } from "./chime/quest";
import { creator } from "./character/creator";
import { recital, towerHarp } from "./recital/recital";
import { pastimes } from "./castle/pastimes";
import { inventory, inventoryTray } from "./inventory";
import { rescueGame } from "./friendship/rescueGame";
import { partner } from "./partner";
import { forestChallenge } from "./estate/challenge";
import { tickets } from "./rail/tickets";
import { activityAt } from "./rail/excursion";
import { towns } from "./rail/journey";
import {
  inPass,
  landingSite,
  nearestStop,
  overCountry,
  type AirStop,
} from "./skyway/plan";
import { townStops } from "./rail/townPlan";
import { harbourKeys } from "./harbour/plan";
import { split, second, toggleDuo } from "./duo";
import { houseActions } from "./houseActions";
import { houseById } from "./houses";
import { onPitch } from "./pitchPlan";
import { tournament } from "./tournament/game";
import { friendshipQuest } from "./friendship/quest";
import { type Member } from "./friendship/kingdomPlan";
import { firstDecember } from "./friendship/story";
import { fixture } from "./tournament/ui";
import { isMatchDay, isMatchMorning } from "./tournament/schedule";
import { secretDoors, type Door } from "./quarters";
import { sorting } from "./sorting";
import {
  inSchool,
  nearbyProfessor,
  byFireflies,
  playIndex,
  firstWingIndex,
} from "./academic/plan";
import { lesson, schedule } from "./academic/lessons";
import { wingAction, wingDestinations } from "./castle/wingPlan";
import { nextDay, schoolDate } from "./calendar";
import { dream } from "./dream";
import { schoolTime } from "./daylight";
import { sharedBedtime } from "./bedtime";
import { icon } from "./icons";
import { wandFocus } from "./aim";
import { mixer, volumeScreen } from "./mixer";
import { findStar } from "./stargazing";
import { finale } from "./finale";
import { photoMode } from "./photography";
import { letterAction } from "./letter";
import { brewGame } from "./brewing";
import { siteIds, sites, distance, inCottage, type Site } from "./land";
import type { Event as AdventureEvent } from "./adventure";
import { entries } from "./journal";
import { controls } from "./controls";
import { gameUI, decorate, el } from "./interface";
import { Music } from "./music";
import { createWorld } from "./world";
import {
  Trial,
  loadSave,
  descriptions,
  hasAllAwards,
  nextHero,
  heroes,
  nameHeroes,
  newYear,
  raceTime,
  type Place,
  type Signal,
} from "./rules";

const saveOwner = split ? window.parent : window;
const storageKey = second ? "winter-spells.second.v1" : "winter-spells.v1";
function readProgress() {
  try {
    return loadSave(saveOwner.localStorage.getItem(storageKey));
  } catch {
    return loadSave(null);
  }
}

async function start() {
  decorate();
  const canvas = el("world") as HTMLCanvasElement;
  const save = readProgress();
  nameHeroes(save.profile);
  const tailor = creator();
  const music = new Music();
  const concert = recital(
    music,
    () => command("sound"),
    () => save.muted,
  );
  const preparing = music.prepare().catch((error) => {
    console.warn("Не удалось загрузить звук", error);
  });
  const daylight = schoolTime();
  const world = await createWorld(canvas, save, daylight.clock);
  await preparing;
  const refreshPartner = split ? partner(world, save, second) : undefined;
  const { view, traveler } = world;
  const { flight, pos, journey, ride } = traveler;
  const { quests, welcome } = world;
  const ui = gameUI(world, save);
  const refreshTray = inventoryTray(save, store, () => command("inventory"));
  const crafts = pastimes(world, ui, save, music, store);
  const cup = tournament(world, ui, music, save, store);
  const friends = friendshipQuest(world, ui, save, music, store, command);
  traveler.setAmulet(save.friendship === "dive");
  const rescue = rescueGame(traveler, ui, music, save, store, () =>
    travel("lake"),
  );
  const challenge = forestChallenge(world, music, ui, save, store);
  const chime = chimeQuest(world, ui, save, music, store, travel, begin);
  const aim = wandFocus(canvas, el("hud"), world);
  const studio = photoMode(world);
  const ceremony = finale(world, music);
  const night = dream();
  const sortingDay = sorting(world, music, save, store, () => command("book"));
  const bedtime = sharedBedtime({
    atBed: canSleep,
    sleep: startDream,
    notify: ui.notify,
  });
  const lodging = houseActions(world, save, music, store, ui.notify, settleIn);
  let attending = false;
  const hasProgress =
    save.chime ||
    save.friendship ||
    save.cupWins?.length ||
    save.errands ||
    save.letter ||
    save.caught.length ||
    save.seals.length ||
    save.medals.length;
  const missingHouse = !save.house && save.day === 0;
  function designHero(editing: boolean) {
    traveler.resetInputs();
    tailor.open(
      save.profile,
      schoolDate(save.day).season,
      editing,
      (profile) => {
        save.profile = profile;
        save.hero = profile.slot;
        nameHeroes(profile);
        traveler.dress(profile, schoolDate(save.day).season);
        store();
        if (editing) {
          ui.close();
          world.celebrate();
        } else {
          sortingDay.begin();
        }
      },
    );
  }
  if (missingHouse && (split || (!save.attended && !hasProgress))) {
    if (!save.profile && !save.attended && !hasProgress) {
      designHero(false);
    } else {
      sortingDay.begin();
    }
  }
  const title = el("epilogue");
  let wantsFinale = false;
  function endFinale() {
    ceremony.end();
    el("hud").hidden = false;
    title.hidden = true;
    ui.finale();
  }
  el("skip").onclick = endFinale;
  const audio = mixer(save, music, el("paper"), store);
  music.mute(save.muted);
  let contextLost = false;
  function muteForOverlay() {
    const sidebar = ui.isOpen() && !["dialogue", "mix"].includes(ui.mode());
    music.pause(contextLost || document.hidden || studio.active || sidebar);
  }
  document.addEventListener("visibilitychange", muteForOverlay);
  let place: Place = "yard";
  let trial: Trial | null = null;
  let speaker = "";
  let showResultAt = 0;
  let elapsed = 0;
  let finished = false;

  function store() {
    ui.updateProfile();
    refreshTray();
    try {
      saveOwner.localStorage.setItem(storageKey, JSON.stringify(save));
    } catch {
      ui.notify("Сохранение недоступно в этом окне браузера");
    }
  }
  function paused() {
    return (
      contextLost ||
      ui.isOpen() ||
      studio.active ||
      tailor.active ||
      concert.active
    );
  }
  function travel(to: Site, star = -1, shelf?: Door, subject?: number) {
    if (traveler.diving) {
      traveler.toggleDive();
    }
    wantsFinale = false;
    attending = false;
    welcome.disperse();
    ui.close();
    el("message").hidden = true;
    ui.cast.classList.remove("casting");
    music.release();
    trial = null;
    showResultAt = 0;
    quests.cancel();
    if (flight.voyage !== undefined) {
      if (flight.remaining < 7) {
        ui.notify("Подожди до посадки");
        return;
      }
      flight.steer();
    }
    if (ride.active) {
      ui.notify("Сначала закончи прогулку");
      return;
    }
    if (journey.sitting) {
      if (journey.to === undefined) {
        showTimetable();
      } else {
        ui.notify("Скоро остановка · " + journey.departure);
      }
      return;
    }
    const valleyPin =
      to !== "station" && !shelf && subject === undefined && star < 0;
    if (journey.onRoad || (journey.zone === "village" && valleyPin)) {
      const pin = valleyPin || to === "station" ? to : "yard";
      traveler.hike("home", pin);
      ui.notify("Пешком · " + sites[pin].title);
      return;
    }
    if (journey.locked) {
      if (journey.atStation) {
        journey.ascending = to === "station";
        if (!journey.ascending && pos.z < 90.55) {
          journey.reset();
          traveler.guide(to, star, shelf, subject);
          return;
        }
      }
      if (to !== "station") {
        ui.notify(
          journey.abroad
            ? "К замку можно вернуться пешком или на поезде"
            : "Сначала спустись с платформы",
        );
      }
      journey.landmark = "platform";
      journey.portStop = "platform";
      traveler.guide("station");
      return;
    }
    traveler.guide(to, star, shelf, subject);
  }
  function hunt() {
    const next = findStar(pos, save.caught);
    if (next >= 0) {
      travel("yard", next);
    }
  }
  function award(id: string, successMessage?: string) {
    if (!save.medals.includes(id)) {
      save.medals.push(id);
      world.celebrate();
      music.play("seal");
      const prize =
        successMessage ??
        `Награда · ${entries(save).find((item) => item.id === id)?.title}`;
      const finale = hasAllAwards(save);
      const message = finale
        ? prize + " Семь наград! Откройте дневник, чтобы увидеть финал."
        : prize;
      ui.notify(message, finale ? 6200 : successMessage ? 4100 : 2400);
    } else if (successMessage) {
      ui.notify(successMessage, 4100);
    }
    store();
  }
  const brewing = brewGame(
    world,
    music,
    () => {
      save.aurora = true;
      award("brew");
    },
    () => travel("lake"),
  );
  function handleEvent(event?: AdventureEvent) {
    switch (event) {
      case "gate":
        music.play("star", 1 + quests.count * 0.026);
        world.celebrate();
        break;
      case "finish":
        award(
          "race",
          `Гонка пройдена за ${raceTime(quests.elapsed)}! Лучшее время · ${raceTime(save.raceBest)}.`,
        );
        break;
      case "timeout":
        ui.notify("Время вышло. Попробуйте ещё раз.");
        break;
      case "fled":
        ui.notify("Вы покинули озеро");
        break;
      case "ice":
        music.play("star", 1 + quests.count * 0.045);
        break;
      case "thaw":
        world.celebrate();
        music.play("seal");
        store();
        ui.notify(
          `Все огоньки пойманы за ${raceTime(quests.elapsed)}! Вернитесь к Тиму.`,
          4100,
        );
        break;
      case "beacon":
      case "lit":
        music.play("star");
        store();
        ui.notify(
          event === "lit"
            ? "Маяки горят! Вернитесь к лесничему."
            : `Маяк зажжён · ${save.beacons.length} / 3`,
        );
        break;
    }
  }
  function talk(id: string) {
    const actor = world.speaker(id);
    if (
      welcome.active ||
      traveler.diving ||
      !actor ||
      flight.active ||
      !!quests.mode ||
      !!trial ||
      distance(pos, actor.root.position) > 10.5
    ) {
      return;
    }
    speaker = id;
    traveler.resetInputs();
    if ("story" in actor) {
      // Keep the compass. A chat at a farm should not end a long hike.
      cancelCast();
      music.play("pages", 1.14, -8);
      if (actor.friend) {
        friends.talk(actor);
        return;
      }
    } else {
      traveler.stop();
    }
    ui.talk(actor);
  }
  function startJourney(stop: AirStop) {
    ui.close();
    if (!traveler.flyTo(stop)) {
      ui.notify(
        flight.landing
          ? "Подожди до посадки"
          : "Для взлёта выйди на открытое место",
      );
      return;
    }
    cancelCast();
    attending = false;
    wantsFinale = false;
    trial = null;
    showResultAt = 0;
    quests.cancel();
    music.play("lift");
    world.celebrate();
    ui.notify("Курс · " + landingSite(stop).title);
  }
  function practice() {
    if (traveler.diving) {
      return;
    }
    if (flight.broom.active) {
      if (flight.landing) {
        return;
      }
      cup.leave();
      traveler.takeOff();
      music.play("lift", 0.86, -6);
      return;
    }
    const house = save.broom ? houseById(save.house) : undefined;
    if (trial || quests.mode || !traveler.practice(house)) {
      ui.notify("Для взлёта выйди на открытое место");
      return;
    }
    cancelCast();
    music.play("lift", 1.17, -2);
    world.burst(pos, house?.tint ?? 0x72efff, 60, 1.24, 1);
    const instructions = matchMedia("(pointer: coarse)").matches
      ? "Слева — полёт, справа — высота"
      : second
        ? "Стрелки — полёт · Правый Shift и ⌫ — высота"
        : "WASD — полёт · Пробел и C — высота";
    ui.notify(instructions, 3900);
  }
  function flightAction() {
    if (traveler.diving) {
      return;
    }
    if (flight.broom.active) {
      practice();
      return;
    }
    const approaching =
      flight.landing && (flight.voyage === undefined || flight.remaining <= 7);
    if (approaching || traveler.airborne || quests.mode === "lake") {
      return;
    }
    if (!traveler.takeOff()) {
      ui.notify("Для взлёта выйдите на открытое место");
      return;
    }
    quests.cancel();
    music.play("lift");
    world.celebrate();
    if (!flight.landing) {
      const instructions = matchMedia("(pointer: coarse)").matches
        ? "Ведите пальцем слева, меняйте высоту стрелками справа"
        : second
          ? "↑ — вперёд · ← → — поворот · Правый Shift и ⌫ — высота"
          : "W — вперёд · A и D — поворот · Пробел и C — высота";
      ui.notify(instructions, 3600);
    }
  }
  function nearSteed() {
    return (
      traveler.openSky &&
      (distance(pos, flight.body.position) < 3.2 ||
        distance(pos, sites.perch) < 2.5)
    );
  }
  function context() {
    if (cup.active) {
      return cup.hint();
    }
    if (flight.voyage !== undefined && flight.remaining > 7) {
      return "Взять управление";
    }
    if (trial || quests.mode || flight.landing || night.active) {
      return "";
    }
    if (traveler.water.rescue.battle) {
      return "";
    }
    if (traveler.diving || traveler.canDive) {
      const resident = traveler.water.nearby;
      if (traveler.diving && resident) {
        return "Поговорить · " + resident.name;
      }
      if (traveler.diving && traveler.water.instrument) {
        return traveler.water.instrument === "organ"
          ? "Сыграть на органе"
          : "Сыграть на арфе";
      }
      if (traveler.diving && traveler.water.mosaic) {
        if (traveler.water.performance === traveler.water.mosaic) {
          return "";
        }
        return traveler.water.mosaic === "harp"
          ? "Сыграть на арфе"
          : "Позвать рыбок";
      }
      return traveler.diving ? "Всплыть" : "Нырнуть";
    }
    if (flight.active) {
      if (flight.broom.active) {
        return "Приземлиться";
      }
      if (overCountry(pos)) {
        return "Сесть поблизости";
      }
      return inPass(pos)
        ? "Сесть · " + landingSite(nearestStop(pos)).title
        : "Начать гонку";
    }
    if (ride.active) {
      return ride.hint;
    }
    if (journey.hint(pos)) {
      return journey.hint(pos);
    }
    const play = activityAt(pos);
    if (play) {
      return play;
    }
    const neighbour = world.neighbours.nearby();
    if (neighbour) {
      return "Поговорить · " + neighbour.name;
    }
    if (journey.locked && !journey.onRoad) {
      return "";
    }
    const friend = friends.nearby();
    if (friend) {
      return "Поговорить · " + friend.name;
    }
    if (friends.bakery()) {
      return "Собрать булочки";
    }
    const chimeHint = chime.hint();
    if (chimeHint) {
      return chimeHint;
    }
    if (onPitch(pos)) {
      return cup.available() ? "Сыграть в квиддич" : "Взлететь на метле";
    }
    if (inCottage(pos)) {
      return "Сварить зелье";
    }
    if (quests.beacon(pos) >= 0) {
      return "Зажечь маяк";
    }
    if (!traveler.destination && traveler.guidedStar >= 0) {
      return save.caught.includes(traveler.guidedStar)
        ? "К следующей звезде"
        : "Зажечь звезду";
    }
    const letter = letterAction(pos, save);
    if (letter) {
      return letter;
    }
    if (place === "hall") {
      if (bedtime?.waiting) {
        return "Отменить ожидание";
      }
      const offer = lodging.hint();
      if (offer !== undefined) {
        return offer;
      }
    }
    if (place === "hall" && inSchool(pos)) {
      const pastime = crafts.hint();
      if (pastime) {
        return pastime;
      }
      if (towerHarp(pos)) {
        return "Сыграть на арфе";
      }
      const feature = wingAction(pos);
      if (feature) {
        return feature.action;
      }
      if (byFireflies(pos)) {
        return world.bloom === 5 ? "Ещё раз" : "Поймать светлячка";
      }
      const course = nearbyProfessor(pos);
      if (!course) {
        return "";
      }
      return save.lessons.includes(course.index)
        ? "Повторить урок"
        : "Начать урок";
    }
    const actor = world.nearby();
    if (actor) {
      return actor.name;
    }
    if (nearSteed()) {
      return second ? "Взлететь на Сумраке" : "Взлететь на Инее";
    }
    const passer = world.passers.nearby();
    if (passer) {
      return "Поговорить · " + passer.name;
    }
    if (place !== "yard" && !traveler.destination) {
      return "Начать испытание";
    }
    return "";
  }
  function playLight(x?: number, y?: number) {
    traveler.stop();
    const count = world.catchLight(x, y);
    if (count === undefined) {
      return;
    }
    if (count === 5) {
      music.play("seal");
      ui.notify("Все цветы проснулись!", 2200);
    } else {
      music.play("star", [0.72, 0.84, 0.95, 1.08, 1.27][count]);
    }
  }
  function beginLesson() {
    if (byFireflies(pos)) {
      playLight();
      return;
    }
    const course = nearbyProfessor(pos);
    if (!course || traveler.airborne || trial || flight.active) {
      return;
    }
    traveler.rest();
    cancelCast();
    const practice = lesson(
      course.index,
      save.day,
      () => {
        if (!save.lessons.includes(course.index)) {
          save.lessons.push(course.index);
          store();
        }
        world.celebrate();
        music.play("seal");
      },
      (good) => music.play(good ? "star" : "pages", good ? 0.76 : 0.6),
    );
    ui.show("lesson", course.title, practice.html);
    practice.bind(el("paper"));
  }
  function showTimetable() {
    journey.ask();
    traveler.rest();
    ui.show("train", "Куда поедем?", tickets(journey));
  }

  function trainAction(action: string) {
    if (ui.mode() !== "train" || !journey.sitting || journey.to !== undefined) {
      return;
    }
    ui.close();
    if (action === "rail-stand") {
      journey.stand();
      traveler.relocate({ ...journey.boardView(), x: journey.seatX });
      return;
    }
    const stop = action === "rail-home" ? -1 : action === "rail-0" ? 0 : 1;
    journey.depart(stop);
    music.play("seal");
  }

  function useStation() {
    traveler.rest();
    if (journey.zone === "grounds") {
      journey.enterDoor();
      traveler.guide("station");
      ui.notify("Вверх по лестнице · Держи " + (second ? "L" : "G"));
      music.play("pages");
    } else if (journey.atStation && !journey.docked) {
      journey.wait();
      ui.notify("Поезд подходит к платформе");
    } else if (journey.zone !== "coach") {
      traveler.relocate(journey.board());
      music.play("star");
      ui.notify("Займи любое из трёх купе");
    } else if (journey.to !== undefined) {
      journey.arrive();
      traveler.relocate(journey.boardView());
    } else if (journey.sitting) {
      showTimetable();
    } else if (journey.canAlight(pos)) {
      traveler.relocate(journey.alight());
      if (journey.atStation) {
        traveler.guide("station");
        ui.notify("К замку · Спустись по лестнице");
      }
      music.play("pages");
    } else {
      traveler.relocate(journey.sit(pos));
    }
  }

  function greetResident(resident: Member) {
    traveler.rest();
    ui.greet(resident);
    music.play("pages", 1.14, -8);
  }

  function perform(instrument: "harp" | "organ") {
    traveler.rest();
    cancelCast();
    concert.open(instrument);
  }

  function useWorkshop() {
    if (friends.bakery()) {
      friends.bake();
      return true;
    }
    if (crafts.use()) {
      return true;
    }
    if (towerHarp(pos)) {
      perform("harp");
      return true;
    }
    const feature = wingAction(pos);
    if (!feature) {
      return false;
    }
    if (feature.id === 2) {
      perform("organ");
    } else {
      world.animateRoom(feature);
      music.roomSound(feature.id);
    }
    return true;
  }

  function interact() {
    if (!context()) {
      return;
    }
    if (cup.active) {
      cup.act();
      return;
    }
    if (traveler.diving || traveler.canDive) {
      cancelCast();
      el("message").hidden = true;
      const resident = traveler.water.nearby;
      if (traveler.diving && resident) {
        greetResident(resident);
        return;
      }
      if (traveler.diving && traveler.water.instrument) {
        perform(traveler.water.instrument);
        return;
      }
      if (traveler.diving && traveler.enchantMosaic()) {
        music.play("star", 0.91, -4);
        return;
      }
      traveler.toggleDive();
      music.play("lift", traveler.diving ? 0.62 : 1.14, -5);
      return;
    }
    if (flight.voyage !== undefined) {
      flight.steer();
      traveler.resetInputs();
      return;
    }
    if (cup.available()) {
      cup.offer();
      return;
    }
    if (
      flight.broom.active ||
      (!flight.active && !journey.locked && onPitch(pos))
    ) {
      practice();
      return;
    }
    if (flight.active && inPass(pos)) {
      flightAction();
      return;
    }
    if (ride.active) {
      ride.finish();
      return;
    }
    if (!flight.active && activityAt(pos)) {
      if (traveler.beginRide()) {
        music.play("lift", ride.balloon ? 0.79 : 1.04, -3);
      }
      return;
    }
    if (!flight.active && journey.hint(pos)) {
      useStation();
      return;
    }
    const pupil = friends.nearby();
    if (pupil) {
      talk(pupil.id);
      return;
    }
    if (friends.bakery() && !flight.active) {
      friends.bake();
      return;
    }
    if (!flight.active) {
      const friend = world.neighbours.nearby(true);
      if (friend) {
        if (friend.rival !== undefined) {
          cancelCast();
          challenge.begin(friend.rival);
        } else {
          ui.notify(friend.name + " · " + friend.text, 5000);
          music.play("pages", 1.14, -8);
        }
        return;
      }
    }
    if (chime.open()) {
      cancelCast();
      return;
    }
    if (place === "hall" && lodging.use()) {
      return;
    }
    if (place === "hall" && inSchool(pos)) {
      if (useWorkshop()) {
        return;
      }
      beginLesson();
      return;
    }
    const actor = world.nearby();
    const passer = world.passers.nearby();
    if (flight.active) {
      traveler.stop();
      quests.begin("race");
      ui.notify(
        "Летите через золотые кольца. Стрелка укажет направление.",
        3300,
      );
    } else if (inCottage(pos)) {
      brewing.open();
    } else if (quests.beacon(pos) >= 0 || letterAction(pos, save)) {
      cast();
    } else if (!traveler.destination && traveler.guidedStar >= 0) {
      if (save.caught.includes(traveler.guidedStar)) {
        hunt();
      } else {
        collect(traveler.guidedStar);
      }
    } else if (actor) {
      talk(actor.id);
    } else if (nearSteed()) {
      flightAction();
    } else if (passer) {
      talk(passer.id);
    } else {
      begin();
    }
  }
  function begin() {
    if (place === "yard" || world.quarters.inside(pos) || inSchool(pos)) {
      return;
    }
    ui.close();
    el("message").hidden = true;
    traveler.resetInputs();
    traveler.stop();
    trial = new Trial(place);
    showResultAt = 0;
    if (place !== "bells") {
      music.play("wand");
    }
  }
  function cancelCast() {
    music.release();
    if (trial) {
      trial.lifted = false;
    }
    ui.cast.classList.remove("casting");
  }
  function canSleep() {
    return (
      !night.active &&
      !paused() &&
      !document.hidden &&
      !traveler.airborne &&
      world.quarters.bed !== undefined &&
      world.quarters.bedAt(pos) === world.quarters.bed
    );
  }
  function settleIn() {
    if (!canSleep()) {
      return;
    }
    if (bedtime) {
      bedtime.request();
      return;
    }
    startDream();
  }
  function startDream() {
    traveler.rest();
    cancelCast();
    el("message").hidden = true;
    el("hud").hidden = true;
    music.play("lift", 0.72, -6);
    night.start(schoolDate(nextDay(save.day)).label, heroes[save.hero]);
  }
  function changeDay(day: number) {
    save.day = day;
    save.lessons = [];
    world.syncCalendar();
    store();
    music.release();
    music.play("star", 0.86, -5);
    previous = performance.now();
  }
  function restart() {
    cup.leave();
    ui.close();
    cancelCast();
    el("message").hidden = true;
    wantsFinale = false;
    attending = false;
    showResultAt = 0;
    elapsed = 0;
    trial = null;
    place = "yard";
    quests.cancel();
    welcome.disperse();
    flight.reset();
    // Quests and the interface share this record. Keep the references and
    // the user's sound and graphics preferences while starting a new story.
    Object.assign(save, newYear(save));
    nameHeroes();
    traveler.dress(undefined, schoolDate(save.day).season);
    traveler.water.rescue.reset();
    traveler.water.watch.reset();
    traveler.secrets.reset();
    traveler.setAmulet(false);
    view.lanterns.reset();
    daylight.morning();
    world.syncCalendar();
    world.pose("yard");
    world.tintWand();
    designHero(false);
    store();
    music.play("pages");
    previous = performance.now();
  }
  function command(action: string) {
    if (night.active || challenge.active || chime.active) {
      return;
    }
    if (showResultAt && (action === "context" || action === "start")) {
      return;
    }
    if (action === "reef-talk") {
      const resident = traveler.water.speaker;
      if (traveler.diving && resident && !paused()) {
        greetResident(resident);
      }
      return;
    }
    if (action === "reef-exit" && traveler.water.talking) {
      ui.close();
      traveler.toggleDive();
      music.play("lift", 1.14, -5);
      return;
    }
    if (action.startsWith("reef-")) {
      rescue.command(action);
      return;
    }
    if (ui.mode() === "reef-retry" && action === "close") {
      rescue.retreat();
      return;
    }
    if (action.startsWith("friend-")) {
      friends.choose(action);
      return;
    }
    if (action.startsWith("chime-")) {
      cancelCast();
      chime.command(
        action,
        !trial && !quests.mode && !welcome.active && !cup.active,
      );
      return;
    }
    if (
      cup.active &&
      [
        "calendar",
        "map",
        "journal",
        "schedule",
        "book",
        "finale",
        "school",
      ].includes(action)
    ) {
      ui.close();
      ui.notify(
        "Сначала заверши матч или сойди с метлы · " + (second ? "0" : "X"),
      );
      return;
    }
    if (ui.mode() === "cup") {
      if (action === "cup-seeker" || action === "cup-chaser") {
        cup.join(action === "cup-seeker" ? "seeker" : "chaser");
        return;
      }
      if (action === "cup-practice") {
        ui.close();
        practice();
        return;
      }
    }
    if (ui.mode() === "calendar") {
      if (/^(month|day)-\d+$/.test(action)) {
        ui.chooseDate(action);
        return;
      }
      if (action === "time-travel" && ui.chosenDay !== save.day) {
        ui.close();
        changeDay(ui.chosenDay);
        const today = "Сегодня · " + schoolDate(save.day).label;
        if (save.day === firstDecember && !save.friendship) {
          ui.notify(today + " · Эмма ждёт на берегу Лунного озера", 5600);
        } else if (isMatchMorning(save.day, daylight.clock.milliseconds)) {
          ui.notify(today + " · Турнир! Карта → Долина → Квиддич", 4600);
        } else if (isMatchDay(save.day)) {
          ui.notify(
            "Утро прошло. Выбери в календаре день перед матчем и выспись.",
            5200,
          );
        } else {
          ui.notify(today);
        }
        return;
      }
    }
    if (action === "atlas-walk") {
      ui.map("walk");
      return;
    }
    if (action === "walk-home" || action === "walk-0" || action === "walk-1") {
      const goal =
        action === "walk-home" ? "home" : action === "walk-0" ? 0 : 1;
      ui.close();
      if (!traveler.hike(goal)) {
        ui.notify(
          flight.active
            ? "Сначала приземлись"
            : journey.atStation || journey.zone === "coach"
              ? "Сначала выйди со станции"
              : ride.active
                ? "Сначала закончи прогулку"
                : "Ты уже рядом",
        );
        return;
      }
      cancelCast();
      attending = false;
      wantsFinale = false;
      trial = null;
      showResultAt = 0;
      quests.cancel();
      ui.notify("Пешком · " + landingSite(goal).title);
      return;
    }
    if (action === "atlas-sky") {
      ui.map("sky");
      return;
    }
    if (action === "fly-home" || action === "fly-0" || action === "fly-1") {
      startJourney(action === "fly-home" ? "home" : action === "fly-0" ? 0 : 1);
      return;
    }
    if (action === "atlas-town") {
      ui.map("town");
      return;
    }
    if (
      action.startsWith("port-") &&
      journey.zone === "village" &&
      journey.town === 1 &&
      !ride.active
    ) {
      const point = harbourKeys.find((id) => action === "port-" + id);
      if (point) {
        ui.close();
        journey.portStop = point;
        traveler.guide("station");
      }
      return;
    }
    if (action.startsWith("town-") && journey.inFlowerTown && !ride.active) {
      const point = townStops.find((id) => action === "town-" + id);
      if (point) {
        ui.close();
        journey.landmark = point;
        traveler.guide("station");
      }
      return;
    }
    if (action === "atlas-wings") {
      ui.map("wings");
      return;
    }
    if (/^wing-\d+$/.test(action)) {
      const room = wingDestinations[Number(action.slice(5))];
      if (room) {
        travel("hall", -1, undefined, firstWingIndex + room.id);
      }
      return;
    }
    if (
      action === "atlas-valley" ||
      action === "atlas-castle" ||
      action === "atlas-rail"
    ) {
      ui.map(
        action === "atlas-valley"
          ? "valley"
          : action === "atlas-castle"
            ? "castle"
            : "rail",
      );
      return;
    }
    if (action === "route-0" || action === "route-1") {
      const town = action === "route-0" ? 0 : 1;
      if (journey.zone === "village" && journey.town === town) {
        ui.map("town");
        return;
      }
      travel("station");
      ui.notify(
        journey.town === town
          ? "Ты уже здесь"
          : "Сначала к поезду · " + towns[town],
      );
      return;
    }
    if (action.startsWith("rail-")) {
      trainAction(action);
      return;
    }
    if (action === "fireflies") {
      travel("hall", -1, undefined, playIndex);
      return;
    }
    if (/^class-[0-3]$/.test(action)) {
      travel("hall", -1, undefined, Number(action.at(-1)));
      return;
    }
    if (siteIds.includes(action as Site)) {
      travel(action as Site);
      return;
    }
    if (action.startsWith("talk-")) {
      talk(action.slice(5));
      return;
    }
    if (action === "ask") {
      ui.ask();
      return;
    }
    if (
      [
        "menu",
        "map",
        "close",
        "journal",
        "inventory",
        "calendar",
        "schedule",
      ].includes(action)
    ) {
      traveler.resetInputs();
      cancelCast();
    }
    switch (action) {
      case "inventory":
        if (ui.mode() === "inventory") {
          ui.close();
        } else {
          ui.show("inventory", "Инвентарь", inventory(save));
        }
        break;
      case "creator":
        if (ui.mode() === "menu") {
          if (!world.quarters.canChange(pos) || cup.active) {
            ui.close();
            ui.notify(
              cup.active
                ? "Сначала закончи матч"
                : "Спустись в гостиную, чтобы сменить героя",
            );
          } else {
            designHero(true);
          }
        }
        break;
      case "close":
        ui.close();
        break;
      case "map":
        if (ui.mode() === "map") {
          ui.close();
        } else {
          ui.map();
        }
        break;
      case "restart":
        if (ui.mode() === "menu") {
          ui.confirmRestart();
        }
        break;
      case "confirm-restart":
        if (ui.mode() === "restart") {
          restart();
        }
        break;
      case "schedule":
        if (ui.mode() === "schedule") {
          ui.close();
        } else {
          ui.show(
            "schedule",
            "Расписание",
            schedule(save.day, save.lessons) +
              fixture(save, daylight.clock.milliseconds),
          );
        }
        break;
      case "duo":
        toggleDuo();
        break;
      case "book": {
        const door = secretDoors.find((item) => item.house.id === save.house);
        if (door) {
          travel("hall", -1, door);
        }
        break;
      }
      case "school":
        if (save.day === 0 && !save.house) {
          travel("yard");
          attending = true;
        }
        break;
      case "menu":
        ui.menu();
        break;
      case "help":
        ui.help();
        break;
      case "start":
        begin();
        break;
      case "iva":
      case "hero":
        if (!world.quarters.canChange(pos)) {
          ui.close();
          ui.notify("Сменить героя можно внизу, в гостиной.");
          break;
        }
        save.hero = action === "iva" && hasAllAwards(save) ? 2 : nextHero(save);
        traveler.hero(save.hero);
        store();
        ui.close();
        world.celebrate();
        music.play("star");
        break;
      case "mix":
        ui.mix(volumeScreen(save));
        break;
      case "restoreLevels":
        audio.reset();
        ui.mix(volumeScreen(save));
        break;
      case "sound":
        save.muted = !save.muted;
        music.mute(save.muted);
        store();
        if (ui.mode() === "mix") {
          ui.mix(volumeScreen(save));
        } else if (ui.mode() === "menu") {
          ui.menu();
        }
        break;
      case "sky":
        if (save.medals.includes("brew")) {
          save.aurora = !save.aurora;
          store();
          ui.menu();
        }
        break;
      case "stargazing":
        hunt();
        break;
      case "finale":
        if (hasAllAwards(save)) {
          travel("yard");
          wantsFinale = true;
        }
        break;
      case "photo":
        ui.close();
        cancelCast();
        studio.open();
        break;
      case "graphics":
        save.economy = !save.economy;
        view.economy(save.economy);
        redraw = true;
        store();
        ui.menu();
        break;
      case "calendar":
        if (ui.mode() === "calendar") {
          ui.close();
        } else {
          ui.calendar();
        }
        break;
      case "journal":
        if (ui.mode() === "journal") {
          ui.close();
        } else {
          ui.diary();
        }
        break;
      case "jump":
        if (!paused() && !brewing.active && !ceremony.active && !showResultAt) {
          traveler.leap();
        }
        break;
      case "fly":
        flightAction();
        break;
      case "broom":
        practice();
        break;
      case "context":
        interact();
        break;
      case "accept":
        save.errands = true;
        store();
        ui.close();
        ui.notify("Огни долины · Выберите маяк в дневнике заданий", 4100);
        break;
      case "claim":
        ui.close();
        award(speaker);
        break;
      case "ice":
        ui.close();
        quests.begin("lake");
        break;
      case "replay":
        if (trial?.place === "bells" && !trial.finished) {
          trial.replay();
        }
        break;
    }
  }
  function resolve(signal: Signal) {
    if (!trial) {
      return;
    }
    if (signal === "won" || signal === "lost") {
      finished = signal === "won";
      if (finished) {
        if (!save.seals.includes(trial.place)) {
          save.seals.push(trial.place);
        }
        if (
          trial.place === "hall" &&
          (!save.record || save.record > trial.elapsed)
        ) {
          save.record = trial.elapsed;
        }
        store();
        world.celebrate();
        music.play("seal");
      } else {
        music.play("wand", 0.67, -4);
      }
      showResultAt = elapsed + (finished ? 1.38 : 0.48);
    } else if (signal === "wrong" || signal === "miss") {
      music.play("wand", 0.67, -4);
      ui.notify(
        signal === "wrong"
          ? "Ещё раз. Послушайте мелодию"
          : "Попробуйте ещё раз",
        1300,
      );
    } else if (signal === "round") {
      if (trial.place === "stars") {
        music.play("star", 1.08);
      }
      ui.notify("Получилось!", 1000);
    }
  }

  function lift() {
    if (trial?.place !== "stars" || trial.finished || paused()) {
      return false;
    }
    if (!trial.lifted) {
      trial.lifted = true;
      music.play("lift");
    }
    ui.cast.classList.add("casting");
    return true;
  }
  function release() {
    ui.cast.classList.remove("casting");
    if (!trial?.lifted || paused()) {
      return;
    }
    music.release();
    const outcome = trial.strike(0);
    if (outcome !== "miss") {
      world.flash(0);
    }
    resolve(outcome);
  }
  function collect(i: number) {
    if (save.caught.includes(i)) {
      return;
    }
    world.flash(i);
    save.caught.push(i);
    music.play("star", [1, 1.06, 1.12][save.caught.length % 3]);
    store();
    if (save.caught.length === 9) {
      if (traveler.guidedStar >= 0) {
        traveler.stop();
      }
      award("stars");
    } else if (save.caught.length === 1) {
      ui.notify("Первая звезда! Найдите ещё восемь во дворе.");
    }
  }
  function canCharmLanterns() {
    return (
      !traveler.diving &&
      !trial &&
      !quests.mode &&
      !journey.sitting &&
      !ride.active &&
      !challenge.active
    );
  }
  function cast(clientX?: number, clientY?: number, note?: number) {
    if (chime.active) {
      return;
    }
    if (
      traveler.diving &&
      !paused() &&
      clientX !== undefined &&
      clientY !== undefined
    ) {
      if (traveler.underwaterSpell(clientX, clientY)) {
        music.play("wand", 1.31, -3);
      }
      return;
    }
    if (traveler.diving || journey.sitting || ride.active || challenge.active) {
      return;
    }
    if (paused() || showResultAt || night.active || welcome.active) {
      return;
    }
    if (flight.active) {
      return;
    }
    const automatic = clientX === undefined;
    const x = clientX ?? innerWidth / 2;
    const y = clientY ?? innerHeight / 2;
    const hit =
      note === undefined
        ? world.pick(x, y, automatic, canCharmLanterns())
        : undefined;
    const lamp = hit && "lamp" in hit ? hit.lamp : undefined;
    if (lamp && !automatic) {
      world.charmLantern(lamp);
      music.play("wand");
      return;
    }
    if (place === "hall" && !trial) {
      if (byFireflies(pos)) {
        playLight(clientX, clientY);
        return;
      }
      if (!lamp && inSchool(pos) && useWorkshop()) {
        return;
      }
      if (inSchool(pos) && nearbyProfessor(pos)) {
        beginLesson();
        return;
      }
      if (lodging.use(clientX, clientY)) {
        return;
      }
      if (!lamp && (world.quarters.inside(pos) || inSchool(pos))) {
        world.miss(x, y);
        music.play("wand");
        return;
      }
    }
    if (letterAction(pos, save)) {
      if (save.letter) {
        world.enchant(world.post.blossom);
        award("letter");
      } else {
        world.enchant(world.post.mail.position);
        save.letter = true;
        store();
        music.play("pages");
        ui.notify(
          "«Мой цветок уснул. Отнеси письмо в сад напротив и разбуди его палочкой».",
          5300,
        );
      }
      return;
    }
    const beacon = quests.beacon(pos);
    if (beacon >= 0) {
      world.enchant(quests.lanterns[beacon].position);
      handleEvent(quests.kindle(beacon));
      return;
    }
    if (
      automatic &&
      note === undefined &&
      !traveler.destination &&
      traveler.guidedStar >= 0 &&
      !save.caught.includes(traveler.guidedStar)
    ) {
      collect(traveler.guidedStar);
      return;
    }
    if (note !== undefined && place !== "bells") {
      return;
    }
    if (lift()) {
      return;
    }
    if (hit && "lamp" in hit) {
      world.charmLantern(hit.lamp);
      music.play("wand");
      return;
    }
    const index = note ?? hit?.index ?? -1;
    if (place === "bells" && trial?.demoTime) {
      return;
    }
    if (index < 0) {
      world.miss(x, y);
      music.play("wand");
      return;
    }
    if (quests.mode === "lake") {
      world.flash(index);
      handleEvent(quests.strike(index));
      return;
    }
    if (place === "yard") {
      collect(index);
      return;
    }
    if (trial?.books.has(index)) {
      return;
    }
    world.flash(index);
    if (place === "bells") {
      music.bell(index);
    } else if (place === "hall") {
      music.book(index);
    } else {
      music.play("wand");
    }
    if (trial && !trial.finished) {
      resolve(trial.strike(index));
    }
  }
  const pollGamepad = controls(canvas, traveler, {
    unlock: () => music.unlock(),
    specialKey: (event) => {
      if (concert.key(event)) {
        return true;
      }
      if (challenge.key(event) || chime.key(event)) {
        return true;
      }
      if (night.active) {
        event.preventDefault();
        return true;
      }
      if (ceremony.active) {
        if (event.code === "Escape" && !event.repeat) {
          endFinale();
        }
        return true;
      }
      return sortingDay.key(event) || studio.key(event) || brewing.key(event);
    },
    paused: () =>
      paused() ||
      challenge.active ||
      chime.active ||
      brewing.active ||
      ceremony.active ||
      welcome.active ||
      night.active,
    command,
    cast,
    release,
    startLift: lift,
    cancelCast,
  });
  let previous = performance.now();

  // A resize clears the WebGL framebuffer, even when the game clock is
  // stopped. Redraw it exactly once behind the map or the pause menu.
  let redraw = false;
  window.addEventListener("resize", () => {
    redraw = true;
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    daylight.update(false);
    traveler.resetInputs();
    cancelCast();
    muteForOverlay();
    ui.notify("Восстанавливаем изображение…", 30000);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    previous = performance.now();
    redraw = true;
    ui.notify("Игра продолжена");
  });
  function frame(now: number) {
    const dt = Math.max(0.001, Math.min(0.094, (now - previous) / 1000));
    previous = now;
    pollGamepad(dt, now);
    muteForOverlay();
    if (
      paused() ||
      challenge.active ||
      chime.active ||
      ceremony.active ||
      brewing.active ||
      welcome.active ||
      document.hidden
    ) {
      aim.forget();
    }
    if (document.hidden || contextLost) {
      requestAnimationFrame(frame);
      return;
    }
    const playing =
      !paused() && !night.active && !ceremony.active && !welcome.active;
    cup.setPaused(!playing);
    daylight.update(
      playing,
      playing && !challenge.active && !chime.active && !brewing.active,
    );
    bedtime?.update();
    refreshPartner?.(
      dt,
      night.active || ceremony.active || studio.active || tailor.active,
    );
    if (tailor.active) {
      tailor.draw(now / 1000);
      requestAnimationFrame(frame);
      return;
    }
    if (night.active) {
      const transition = night.update(dt);
      if (transition === "day") {
        daylight.morning();
        changeDay(nextDay(save.day));
      } else if (transition === "end") {
        traveler.resetInputs();
        el("hud").hidden = false;
      }
      music.update(world.update(dt, null));
      ui.update(place, null, context());
      view.draw();
    } else if (ceremony.active) {
      music.update(world.update(dt, null));
      const finished = ceremony.advance(dt);
      title.classList.toggle("curtain", ceremony.age > 11.45);
      view.draw();
      if (finished) {
        endFinale();
      }
    } else if (welcome.active) {
      music.update(world.update(dt, null));
      sortingDay.update();
      if (!welcome.active) {
        world.update(0.001, null);
        ui.update(place, null, context());
      }
      view.draw();
    } else if (ui.mode() === "dialogue") {
      world.converse(dt);
      view.draw();
    } else if (challenge.active) {
      music.update(world.update(dt, null));
      challenge.update(dt);
      view.draw();
    } else if (chime.active) {
      music.update(world.update(dt, null));
      chime.update(dt);
      view.draw();
    } else if (!paused()) {
      elapsed += dt;
      if (trial && !trial.finished) {
        const signal = trial.tick(dt);
        if (signal === "note") {
          world.flash(trial.highlight, false);
          music.bell(trial.highlight);
        } else {
          resolve(signal);
        }
      }
      const approaching = flight.voyage;
      const sailing = !!ride.cruise;
      const frame = world.update(dt, trial);
      chime.walk();
      rescue.update();
      cup.update(dt);
      if (flight.broom.crossed) {
        music.play("star", 1.25, -5);
      }
      if (approaching !== undefined && !flight.active) {
        music.play("star", 1.14, -4);
      }
      if (sailing && !ride.active) {
        music.play("star", 0.9, -4);
      }
      if (journey.pendingChoice) {
        showTimetable();
      }
      if (frame.place !== place) {
        place = frame.place;
        music.release();
        ui.cast.classList.remove("casting");
        trial = null;
        showResultAt = 0;
        if (place !== "yard") {
          if (!traveler.seekingShelf && !traveler.subject) {
            ui.notify(descriptions[place], 3500);
          }
        } else if (save.seals.length === 3) {
          music.play("fireworks");
        }
      }
      handleEvent(frame.event);
      music.update(frame);
      if (!brewing.active) {
        ui.update(place, trial, context());
        aim.update(
          dt,
          traveler.diving ||
            flight.active ||
            !!trial?.demoTime ||
            !!showResultAt ||
            !!traveler.destination,
          canCharmLanterns(),
        );
        if (attending && !traveler.destination && !traveler.airborne) {
          attending = false;
          if (
            !save.house &&
            save.day === 0 &&
            !flight.active &&
            distance(pos, sites.yard) < 0.93
          ) {
            sortingDay.begin();
          }
        }
        if (wantsFinale && !traveler.destination && !traveler.airborne) {
          wantsFinale = false;
          if (!flight.active && distance(pos, sites.yard) < 0.93) {
            ceremony.start(save.hero);
            title.classList.remove("curtain");
            title.hidden = false;
            el("hud").hidden = true;
          }
        }
      }
      view.draw();
      if (showResultAt && elapsed >= showResultAt && trial) {
        ui.result(trial, finished);
        showResultAt = 0;
        trial = null;
        traveler.resetInputs();
      }
    } else if (redraw && !studio.active) {
      view.draw();
    }
    redraw = false;
    requestAnimationFrame(frame);
  }
  frame(previous);
  el("loading").classList.add("ready");
  window.setTimeout(() => el("loading").remove(), 750);
}
start().catch((error) => {
  console.error(error);
  const loading = el("loading");
  loading.classList.add("failed");
  loading.innerHTML = `
    <div class="retry" role="alert">
      <i aria-hidden="true">${icon("compass")}</i>
      <h2>Не удалось открыть замок</h2>
      <p>Для игры нужен WebGL 2. Проверьте аппаратное ускорение в настройках браузера или откройте файл в другом браузере.</p>
      <button class="cta" id="retry">Повторить запуск</button>
    </div>`;
  const retry = el("retry");
  retry.onclick = () => window.location.reload();
  retry.focus({ preventScroll: true });
});
