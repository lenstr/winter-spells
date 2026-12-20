import { Group, MathUtils, TorusGeometry } from "three";
import { lightSprite, starMap } from "../art";
import { Parts, tau } from "../character/model";

// The bell has a dark slit and two sound holes on both faces. Its stars
// turn with the metal, while the thirteen sparks orbit independently.
export function laughingBell() {
  const root = new Group();
  root.name = "Смех Феликса";
  const bell = new Group();
  const parts = new Parts();
  const gold = 0xffae28;
  const edge = 0xffea8c;
  const hollow = 0x502039;
  parts.oval([0, 0, 0], [0.39, 0.41, 0.39], gold, "gold", 0, 40);
  parts.add(
    new TorusGeometry(0.393, 0.022, 10, 48).rotateX(Math.PI / 2),
    edge,
    "gold",
  );
  parts.add(
    new TorusGeometry(0.113, 0.028, 10, 36).translate(0, 0.48, 0),
    edge,
    "gold",
  );

  for (const side of [-1, 1]) {
    parts.oval([0, -0.212, side * 0.333], [0.074, 0.071, 0.025], hollow);
    parts.cord(
      [
        [0, -0.215, side * 0.332],
        [0, -0.318, side * 0.249],
        [0, -0.388, side * 0.131],
        [0, -0.41, 0],
      ],
      0.018,
      hollow,
    );
    parts.oval(
      [side * 0.119, 0.385, 0.087],
      [0.159, 0.09, 0.074],
      0xc31e48,
      "gloss",
      side * 0.38,
      22,
    );
    parts.cord(
      [
        [0, 0.384, 0.08],
        [side * 0.214, 0.34, 0.156],
        [side * 0.37, 0.228, 0.094],
        [side * 0.505, 0.215, 0.094],
      ],
      [0.048, 0.053, 0.046, 0.001],
      0xb91245,
      "gloss",
    );
  }
  parts.oval([0, 0.39, 0.127], [0.078, 0.073, 0.072], 0xf02b58, "gloss");
  for (let i = 0; i < 10; i++) {
    const angle = (tau * i) / 10;
    parts.jewel(
      [0.369 * Math.sin(angle), 0.141, 0.369 * Math.cos(angle)],
      0.086,
      angle,
      -0.36,
    );
  }
  parts.attach(bell);
  const halo = lightSprite(0xff9827, 2.85, 0.82);
  halo.position.z = -0.46;
  const sparks = Array.from({ length: 13 }, () =>
    lightSprite(0xffed91, 0.16, 1, starMap),
  );
  root.add(halo, bell, ...sparks);
  root.visible = false;
  function update(time: number, defeat: number) {
    const reveal = MathUtils.smootherstep(defeat, 0.35, 1);
    root.visible = reveal > 0;
    if (!root.visible) {
      return;
    }
    root.scale.setScalar(reveal);
    bell.rotation.set(
      -0.15,
      0.47 * Math.sin(1.67 * time) + tau * reveal,
      0.18 * Math.sin(3.28 * time),
    );
    sparks.forEach((star, i) => {
      const a = (i * tau) / sparks.length + time * 0.79;
      star.position.set(
        0.83 * Math.cos(a),
        0.69 * Math.sin(a),
        0.29 * Math.sin(2 * a),
      );
      star.scale.setScalar(0.16 + 0.1 * Math.sin(3 * a + time));
    });
  }
  return { root, update };
}
