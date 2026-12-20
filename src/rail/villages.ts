import * as T from "three";
import { inscription } from "../academic/gallery";
import type { Season } from "../calendar";
import { markLantern } from "../lanterns";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  panel,
  turn,
} from "../rooms/workshop";
import {
  prepareStreet,
  hillside,
  paintVillage,
  type Paint,
} from "./villageCraft";
import { outskirts, skyline, streets } from "./villageHouses";
import { alpine, harbour } from "./villageSights";
import { cottages } from "./cottages";
import { quay } from "../harbour/quay";

function station(root: T.Group, p: Paint) {
  if (!p.sea) {
    block(root, p.stone, 0, -0.17, 14.98, 42, 0.31, 4.14);
    block(root, p.iron, 0, -0.083, 18.64, 122, 0.24, 3.2);
    for (let i = -73; i <= 73; i++) {
      block(root, p.wood, 0.82 * i, 0.056, 18.64, 0.25, 0.13, 2.7);
    }
    for (const z of [17.82, 19.46]) {
      block(root, p.iron, 0, 0.148, z, 122, 0.16, 0.12);
      block(root, p.brass, 0, 0.23, z, 122, 0.038, 0.15);
    }
  }
  for (let i = 0; i < 60; i++) {
    block(
      root,
      i % 3 === 0 ? p.wood : p.iron,
      (i - 29.5) * 0.6,
      -0.077,
      15,
      0.592,
      0.167,
      4,
    );
  }
  for (const z of [13, 16.79]) {
    block(root, p.brass, 0, 0.005, z, 36, 0.021, 0.12);
  }
  const sign = inscription("К поезду");
  const frame = group(root, 0, 6.45, 16.66);
  block(frame, p.brass, 0, 0, 0, 4.74, 0.94, 0.18);
  panel(frame, sign, 0, 0, -0.106, 4.64, 0.85).rotation.y = Math.PI;
  panel(frame, sign, 0, 0, 0.106, 4.64, 0.85);
  for (const side of [-1, 1]) {
    cylinder(root, p.iron, side * 17.64, 4.7, 16.66, 0.08, 0.2, 9.4, 8);
    bar(frame, p.iron, [side * 17.64, 2.95, 0], [side * 1.6, 0.47, 0], 0.037);
    for (let i = 0; i < 18; i++) {
      const t = i / 18;
      const bulb = ball(
        frame,
        i % 4 === 0 ? p.azure : p.lamp,
        side * (16.04 * t + 1.6),
        0.32 + 2.48 * t,
        0,
        0.093,
      );
      markLantern(bulb);
    }
  }
}

function garlands(root: T.Group, p: Paint) {
  for (const z of [-14.6, 8.8]) {
    const anchor = (x: number) => 7.4 + x * x * 0.012;
    for (let i = -21; i <= 21; i++) {
      const x = i * 0.87;
      bar(
        root,
        p.iron,
        [x, anchor(x), z],
        [x + 0.87, anchor(x + 0.87), z],
        0.024,
      );
      markLantern(ball(root, p.lamp, x, anchor(x) - 0.096, z, 0.079));
      if (i % 2 === 0) {
        const flag = block(
          root,
          i % 4 ? p.berry : p.tiles[0],
          x,
          anchor(x) - 0.48,
          z,
          0.54,
          0.54,
          0.052,
        );
        flag.rotation.z = turn / 8;
        ball(root, p.brass, x, anchor(x) - 0.85, z, 0.059);
      }
    }
  }
}

export type Village = {
  root: T.Group;
  palette: Paint;
  update(time: number, season: Season, visitor: { x: number; z: number }): void;
};

export function* village(index: number): Generator<void, Village> {
  const sea = index === 1;
  const root = new T.Group();
  root.name = sea ? "Лунная Гавань" : "Цветогорье";
  const square = prepareStreet(sea ? "port" : "market");
  const street = prepareStreet(sea ? "quay" : "avenue");
  const p = paintVillage(sea, square.material());
  yield;
  const fixed = group(root);
  const backdrop = group(root);
  // A continuous foundation below the apron and the visitor's train.
  const length = sea ? 200 : 360;
  const ground = panel(
    backdrop,
    p.lawn,
    0,
    sea ? -0.16 : -0.017,
    180 - length / 2,
    360,
    length,
  );
  ground.rotation.x = -Math.PI / 2;
  if (!sea) {
    p.lawn.map = hillside();
    p.lawn.bumpMap = p.lawn.map;
    p.lawn.bumpScale = 0.082;
    yield;
    panel(fixed, street.material(), 0, -0.006, -28, 112, 96).rotation.x =
      -Math.PI / 2;
    yield;
    yield* outskirts(backdrop, p);
    yield;
  }
  panel(fixed, p.pavingStone, 0, 0, 0, 36, 36).rotation.x = -Math.PI / 2;
  if (!sea) {
    block(fixed, p.stone, 0, -0.32, -1, 40, 0.58, 38);
  }
  station(fixed, p);
  garlands(fixed, p);
  yield;
  streets(fixed, p);
  yield;
  const shops = sea ? undefined : yield* cottages(root, fixed, p);
  const waterfront = sea
    ? yield* quay(root, fixed, p, street.material())
    : undefined;
  yield;
  yield* skyline(backdrop, p);
  yield;
  panel(fixed, p.shadow, 0, 0.026, 0, 8.94, 8.94).rotation.x = -Math.PI / 2;
  const animate = sea ? harbour(root, fixed, p) : alpine(root, fixed, p);
  yield;
  bake(fixed);
  yield;
  bake(backdrop);
  yield;
  yield* square.finish();
  yield;
  yield* street.finish();
  let current: Season | undefined;
  function update(
    time: number,
    season: Season,
    visitor?: { x: number; z: number },
  ) {
    if (season !== current) {
      p.season(season);
      current = season;
    }
    animate(time);
    waterfront?.(time);
    shops?.(time, visitor);
  }
  return { root, update, palette: p };
}
