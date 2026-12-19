import { distance, pathways, type Point } from "./land";

// A short record of the walk through the last doorway lets the cub round
// corners behind the player. On open ground it runs a little ahead again.
export function companion(paths: ReturnType<typeof pathways>) {
  const waypoints: Point[] = [];
  const from = { x: 0, z: 0 };
  const target = { x: 0, z: 0 };
  const reachable = (a: Point, b: Point) => paths.clearLine(a, b, 0.307);
  let speed = 0;
  let heading = 0;
  let blockedTime = 0;
  function chooseSpot(player: Point, yaw: number) {
    const right = Math.cos(yaw);
    const forward = Math.sin(yaw);
    for (const [side, lead] of [
      [1.76, 1.62],
      [1.27, 0.95],
      [0.8, -0.97],
      [-0.74, -0.89],
      [0, -1.16],
    ]) {
      const x = player.x + side * right - lead * forward;
      const z = player.z - side * forward - lead * right;
      target.x = x;
      target.z = z;
      if (reachable(player, target)) {
        return;
      }
    }
    target.x = player.x;
    target.z = player.z;
  }
  function reset(fox: Point, player: Point, yaw: number) {
    chooseSpot(player, yaw);
    fox.x = target.x;
    fox.z = target.z;
    heading = yaw + 2.2;
    speed = 0;
    blockedTime = 0;
    waypoints.length = 0;
  }
  function nextCorner(fox: Point, player: Point) {
    if (reachable(fox, target)) {
      waypoints.length = 0;
      return target;
    }
    if (reachable(fox, player)) {
      waypoints.length = 0;
    }
    const last = waypoints.at(-1);
    if (!last || distance(last, player) > 0.26) {
      waypoints.push({ x: player.x, z: player.z });
    }
    if (blockedTime > 0.125 || waypoints.length > 64) {
      blockedTime = 0;
      const route = paths.route(fox, player);
      waypoints.splice(0, waypoints.length, ...route);
    }
    while (
      waypoints.length > 1 &&
      (distance(fox, waypoints[0]) < 0.18 || reachable(fox, waypoints[1]))
    ) {
      waypoints.shift();
    }
    return waypoints[0] ?? player;
  }
  function follow(fox: Point, player: Point, yaw: number, dt: number) {
    chooseSpot(player, yaw);
    const destination = nextCorner(fox, player);
    const gap = distance(fox, destination);
    const ahead = waypoints.length > 1 ? distance(fox, player) : gap;
    const goalSpeed = Math.min(11.9, Math.max(0, ahead - 0.09) * 4.19);
    speed += (goalSpeed - speed) * (1 - Math.exp(-dt * 13.8));
    from.x = fox.x;
    from.z = fox.z;
    if (gap > 0.058) {
      const step = Math.min(1, (dt * speed) / gap);
      fox.x += (destination.x - fox.x) * step;
      fox.z += (destination.z - fox.z) * step;
      paths.slide(fox, from);
    }
    const movement = distance(fox, from);
    if (gap > 0.25 && movement < dt * Math.min(2.4, speed * 0.72)) {
      blockedTime += dt;
    } else {
      blockedTime = 0;
    }
    if (movement > 0.001) {
      const angle = Math.atan2(from.x - fox.x, from.z - fox.z) - heading;
      heading +=
        Math.atan2(Math.sin(angle), Math.cos(angle)) *
        (1 - Math.exp(-dt * 9.3));
    }
    return Math.min(1, movement / Math.max(0.001, dt * 4.5));
  }
  return {
    follow,
    reset,
    get heading() {
      return heading;
    },
  };
}
