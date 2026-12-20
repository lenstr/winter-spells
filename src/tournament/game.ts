import { schoolDate } from "../calendar";
import { second, split } from "../duo";
import { houseById, houses, type House } from "../houses";
import type { gameUI } from "../interface";
import type { Music } from "../music";
import { onPitch, pitch } from "../pitchPlan";
import type { Save } from "../rules";
import type { createWorld } from "../world";
import { createTournamentArt } from "./art";
import { Match, seeker, team, type Role } from "./match";
import { isMatchMorning } from "./schedule";
import { invite, outcome, scoreboard, type Teams } from "./ui";

interface Fixture {
  match: Match;
  teams: Teams;
  paused: [boolean, boolean];
}

interface League {
  matches: Map<number, Fixture>;
  houses: (House["id"] | undefined)[];
}

type Host = Window & { winterSpellsCup?: League };

export function tournament(
  world: Awaited<ReturnType<typeof createWorld>>,
  ui: ReturnType<typeof gameUI>,
  music: Music,
  save: Save,
  store: () => void,
) {
  const { traveler, view, clock } = world;
  const { pos, flight } = traveler;
  const art = createTournamentArt(view.scene);
  const panel = scoreboard(view.camera);
  const slot = second ? 1 : 0;
  const host = (split ? window.parent : window) as Host;
  const league: League = (host.winterSpellsCup ??= {
    matches: new Map(),
    houses: [],
  });
  let playing: Fixture | undefined;
  let waiting: Fixture | undefined;
  let shown: Fixture | undefined;
  let previousHits = 0;
  let previousSaves = 0;
  let previousGoals = 0;

  function lineup() {
    const current = league.matches.get(save.day);
    if (current && !current.match.finished) {
      return current;
    }
    const home = houseById(save.house) ?? houses[0];
    const other = houseById(league.houses[1 - slot]);
    const round = schoolDate(save.day).month;
    const opponent =
      houses[(houses.indexOf(home) + 1 + (round % 3)) % houses.length];
    const away = other && other.id !== home.id ? other : opponent;
    if (
      !waiting ||
      waiting.match.day !== save.day ||
      waiting.teams[0] !== home ||
      waiting.teams[1] !== away
    ) {
      waiting = {
        match: new Match(save.day),
        teams: [home, away],
        paused: [false, false],
      };
    }
    return waiting;
  }

  function tournamentOpen() {
    const shared = league.matches.get(save.day);
    return (
      (shared && !shared.match.finished) ||
      isMatchMorning(save.day, clock.milliseconds)
    );
  }

  function available() {
    return (
      onPitch(pos) && !flight.active && !traveler.airborne && tournamentOpen()
    );
  }

  function offer() {
    if (!available()) {
      return;
    }
    const { match, teams } = lineup();
    traveler.rest();
    ui.show("cup", "Выбери роль", invite(save.day, teams, match.owner >= 0));
  }

  function join(role: Role) {
    if (ui.mode() !== "cup" || playing) {
      return;
    }
    ui.close();
    if (!available()) {
      ui.notify("Утро закончилось. Следующий турнир отмечен в календаре.");
      return;
    }
    const fixture = lineup();
    const { match, teams } = fixture;
    const side = teams[1].id === save.house ? 1 : 0;
    const id = match.join(slot, role, side);
    const colours = teams[team(id)];
    if (!traveler.practice(colours)) {
      match.leave(slot);
      return;
    }
    playing = fixture;
    fixture.paused[slot] = false;
    waiting = undefined;
    league.matches.set(save.day, fixture);
    flight.broom.confine(true);
    match.riders[id].position.copy(pos);
    previousHits = match.riders[id].hits;
    previousSaves = match.saves;
    previousGoals = match.score[0] + match.score[1];
    panel.show(teams);
    music.play("lift", 1.12, -3);
    const tip =
      role === "seeker" ? "Лети за золотым снитчем!" : "Веди квоффл к кольцам!";
    ui.notify(colours.name + " · " + tip, 2200);
  }

  function leave() {
    if (!playing) {
      return;
    }
    const { match } = playing;
    playing.paused[slot] = false;
    match.leave(slot);
    if (match.owner < 0 && league.matches.get(match.day) === playing) {
      league.matches.delete(match.day);
    }
    playing = undefined;
    panel.hide();
    flight.broom.confine(false);
    traveler.resetInputs();
  }

  function finish(id: number, fixture: Fixture) {
    const { match, teams } = fixture;
    const side = team(id);
    const won = match.score[side] > match.score[1 - side];
    if (won) {
      const wins = (save.cupWins ??= []);
      if (!wins.includes(match.day)) {
        wins.push(match.day);
        store();
      }
      world.celebrate();
    }
    music.play(won ? "seal" : "star");
    const result = outcome(match, id, teams, save.cupWins?.length ?? 0);
    leave();
    traveler.takeOff();
    ui.show("cup-result", result.title, result.html);
  }

  function act() {
    if (!playing) {
      return;
    }
    const match = playing.match;
    const id = match.players[slot]!;
    if (seeker(id)) {
      return;
    }
    const message = match.action(id);
    if (message) {
      ui.notify(message, 1200);
    } else {
      music.play("lift", 1.65, -8);
    }
  }

  function hint() {
    if (!playing) {
      return "";
    }
    const match = playing.match;
    const id = match.players[slot]!;
    if (seeker(id) || match.riders[id].slowed > 0) {
      return "";
    }
    return match.actionLabel(id);
  }

  function feedback(match: Match, id: number) {
    const rider = match.riders[id];
    if (previousHits !== rider.hits) {
      previousHits = rider.hits;
      flight.broom.slow(rider.slowed);
      music.play("wand", 0.6, -6);
      world.burst(pos, 0x908fea, 28);
    }
    const total = match.score[0] + match.score[1];
    if (previousGoals !== total) {
      previousGoals = total;
      music.play("star", 1.14);
      ui.notify("Гол!  +10", 1200);
    }
    if (previousSaves !== match.saves) {
      previousSaves = match.saves;
      ui.notify("Вратарь отбил квоффл!", 1300);
    }
  }

  function update(dt: number) {
    league.houses[slot] = save.house;
    const nearby =
      Math.abs(pos.x - pitch.x) < 90 && Math.abs(pos.z - pitch.z) < 78;
    const preview = nearby && tournamentOpen();
    const fixture = playing ?? (preview ? lineup() : undefined);
    if (!fixture) {
      if (shown) {
        art.hide();
        shown = undefined;
      }
      return;
    }
    if (shown !== fixture) {
      art.show(...fixture.teams);
      shown = fixture;
    }
    const { match } = fixture;
    const id = match.players[slot];
    if (playing && id !== undefined) {
      if (!flight.broom.active || flight.landing) {
        leave();
        return;
      }
      const rider = match.riders[id];
      rider.position.copy(pos);
      rider.yaw = flight.yaw;
      // Only one viewport advances the shared match. Its partner can
      // keep playing when the first rider opens a menu or leaves.
      if (slot === match.owner || fixture.paused[match.owner]) {
        match.update(dt);
      }
      if (match.finished) {
        finish(id, fixture);
      } else {
        panel.update(match, id);
        feedback(match, id);
      }
    }
    art.update(world.elapsed, match.riders, match.balls, match.cheer);
  }

  return {
    available,
    offer,
    join,
    leave,
    update,
    setPaused(paused: boolean) {
      if (playing) {
        playing.paused[slot] = paused;
      }
    },
    hint,
    act,
    get active() {
      return !!playing;
    },
  };
}
