import * as T from "three";
import type { House } from "../houses";
import { matchBalls } from "./balls";
import { crowd } from "./crowd";
import { team } from "./match";
import { teams, type RiderPose } from "./riders";

export type { RiderPose };

function assemble(scene: T.Scene, home: House, away: House) {
  const root = new T.Group();
  root.name = "Турнир по квиддичу";
  root.userData.mobile = true;
  const supporters = crowd(root);
  const players = teams(root, home, away);
  const equipment = matchBalls(root);
  scene.add(root);
  return { root, supporters, players, equipment, home, away };
}

export function createTournamentArt(scene: T.Scene) {
  let match: ReturnType<typeof assemble> | undefined;
  function show(home: House, away: House) {
    if (!match) {
      match = assemble(scene, home, away);
      return;
    }
    if (match.root.visible && match.home === home && match.away === away) {
      return;
    }
    match.home = home;
    match.away = away;
    match.root.visible = true;
    match.players.forEach((player, index) =>
      player.dress(team(index) === 0 ? home : away),
    );
  }
  function update(
    time: number,
    riders: readonly RiderPose[],
    balls: readonly T.Vector3[],
    cheer: number,
  ) {
    if (!match?.root.visible) {
      return;
    }
    match.supporters(time, cheer);
    match.equipment(time, balls);
    for (const [index, player] of match.players.entries()) {
      player.update(time, riders[index], balls);
    }
  }
  function hide() {
    if (match) {
      match.root.visible = false;
    }
  }
  return { show, update, hide };
}
