import * as T from "three";
import { painting, rng } from "../rooms/workshop";

// Keep the vertex tints from the hamlet batch. A faded limewash on the
// walls and overlapping scales on the roof only modulate their brightness.
function patina(roof: boolean) {
  const rand = rng(1534);
  return painting(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = roof ? "#9894a1" : "#cfc8c3";
      ctx.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++) {
        const y = row * 32;
        for (let col = -1; col < 4; col++) {
          const x = col * 64 + (row % 2) * 32;
          const light = 91 + rand() * 8;
          const tone = ctx.createLinearGradient(0, y, 0, y + 32);
          tone.addColorStop(0, roof ? "#a49fac" : "#e7e1dc");
          tone.addColorStop(0.52, `hsl(32, 8%, ${light}%)`);
          tone.addColorStop(1, roof ? "#edeaf5" : "#f7f4ed");
          ctx.fillStyle = tone;
          ctx.beginPath();
          ctx.roundRect(
            x + 0.6,
            y + 0.6,
            62.8,
            30.8,
            roof ? [1, 1, 7, 7] : 3.2,
          );
          ctx.fill();
        }
      }
      for (let i = 0; i < 5700; i++) {
        ctx.fillStyle = i % 2 ? "#ffffff65" : "#3e26381e";
        ctx.fillRect(rand() * 256, rand() * 256, 0.8 + rand() * 2.4, 1.3);
      }
    },
    roof ? "valley-tiles" : "valley-limewash",
  );
}

export function projectFinish(
  mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>,
  roof: boolean,
) {
  mesh.material.map ??= patina(roof);
  const { position, normal, uv } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const across = Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i));
    const u = across ? z : x;
    const v = Math.abs(normal.getY(i)) > 0.93 ? (across ? x : z) : y;
    uv.setXY(i, u / 3.4, v / 2.7);
  }
}
