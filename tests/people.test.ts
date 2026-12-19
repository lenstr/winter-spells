import { expect, test } from "bun:test";
import { Color, Vector3 } from "three";
import { Parts } from "../src/character/model";
import { gilt, palette, pattern, type Swatch } from "../src/people/palette";
import { Puppet, type Look } from "../src/people/rig";

const pupil: Look = {
  job: "pupil",
  coat: 0x613875,
  trim: 0x256543,
  scarf: 0xf0cd73,
  hair: 0x76452b,
  skin: 0xf2bc76,
  eyes: 0x6ab491,
};

test("У жителей общий крой, но независимые позы, расцветки и смена одежды", () => {
  const rig = new Puppet();
  const root = rig.joint(null, [0, 0, 0]);
  const hand = rig.joint(root, [1, 0, 0]);
  const parts = new Parts<Swatch>();
  const coat = parts.oval([0, 0, 0], [1, 1, 1], "coat", "wool");
  rig.dress(root, parts);
  const mitten = parts.oval([0, 0, 0], [0.2, 0.3, 0.1], "scarf");
  rig.dress(hand, parts, ["winter"]);
  const fit = rig.seasonalGeometry();
  const first = fit(palette(pupil));
  const second = fit(palette({ ...pupil, coat: 0x35aaff }));
  const a = first.geometry;
  const b = second.geometry;
  expect(a.index).toBe(b.index);
  expect(a.attributes.position).toBe(b.attributes.position);
  expect(a.attributes.color).not.toBe(b.attributes.color);
  expect(a.attributes.color.getX(0)).toBe(Math.fround(new Color(pupil.coat).r));
  expect(b.attributes.color.getX(0)).toBe(Math.fround(new Color(0x35aaff).r));
  first.setSeason("spring");
  expect(a.drawRange.count).toBe(coat.index!.count);
  expect(b.drawRange.count).toBe(coat.index!.count + mitten.index!.count);
  const left = rig.instantiate(a);
  const right = rig.instantiate(b);
  left.bone(hand).position.y = 3;
  left.mesh.updateMatrixWorld(true);
  right.mesh.updateMatrixWorld(true);
  const i = coat.attributes.position.count;
  const point = new Vector3().fromBufferAttribute(a.attributes.position, i);
  const moved = left.mesh.applyBoneTransform(i, point.clone());
  expect(moved.y).toBeCloseTo(point.y + 3);
  expect(right.mesh.applyBoneTransform(i, point.clone())).toEqual(point);
  expect(hand.position.y).toBe(0);
});

test("Цвет не меняет шаблон, пока не меняется материал золотой отделки", () => {
  const cut = pattern(pupil);
  expect(pattern({ ...pupil, skin: 0xedcc87, coat: 0 })).toEqual(cut);
  expect(pattern({ ...pupil, trim: gilt })).not.toEqual(cut);
  expect(pattern({ ...pupil, job: "mentor" })).not.toEqual(cut);
});

test("Номер кости не переполняется в большой модели", () => {
  const rig = new Puppet();
  const root = rig.joint(null, [0, 0, 0]);
  const bones = Array.from({ length: 256 }, () => rig.joint(root, [0, 1, 0]));
  const parts = new Parts();
  parts.oval([0, 0, 0], [1, 1, 1], 0xffffff);
  rig.dress(bones[255], parts);
  const geometry = rig.geometry();
  expect(geometry.attributes.skinIndex.getX(0)).toBe(256);
  expect(geometry.attributes.skinWeight.getX(0)).toBe(1);
});
