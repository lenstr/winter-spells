import { randomSequence } from "../random";
import type { Point } from "../land";

export const forestBounds = { west: -112, north: 201, width: 126, depth: 136 };
export const resolution = 1024;
export interface FloorPlan {
  palette: { floor: string; path: string };
  woodlandTrees: (Point & { height: number })[];
  trails: Point[][];
  motherTree: Point;
}

// This painter runs both in the embedded worker and synchronously when
// entering the forest immediately. Keep the entire stroke order intact.
export function paintFloor(
  pen: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  { palette, woodlandTrees, trails, motherTree }: FloorPlan,
) {
  const { west, north, width, depth } = forestBounds;
  const tau = Math.PI * 2;
  const random = randomSequence(9184);
  pen.scale(resolution / width, resolution / depth);
  pen.translate(-west, -north);
  pen.fillStyle = palette.floor;
  pen.fillRect(west, north, width, depth);
  for (const tree of woodlandTrees) {
    const r = tree.height * 0.49;
    const shade = pen.createRadialGradient(
      tree.x,
      tree.z,
      0,
      tree.x,
      tree.z,
      r,
    );
    shade.addColorStop(0, "#13112e88");
    shade.addColorStop(1, "#13112e00");
    pen.fillStyle = shade;
    pen.fillRect(tree.x - r, tree.z - r, r * 2, r * 2);
  }
  pen.lineCap = "round";
  pen.lineJoin = "round";
  const lanes = new Path2D();
  for (const trail of trails) {
    lanes.moveTo(trail[0].x, trail[0].z);
    for (const point of trail) {
      lanes.lineTo(point.x, point.z);
    }
  }
  lanes.moveTo(motherTree.x + 7.5, motherTree.z);
  lanes.arc(motherTree.x, motherTree.z, 7.5, 0, tau);
  for (const [i, w] of [4.8, 4.05, 3.56, 2.94, 2.43].entries()) {
    pen.lineWidth = w;
    pen.strokeStyle = palette.path + ["1c", "29", "43", "73", "d6"][i];
    pen.stroke(lanes);
  }
  for (let i = 0; i < 32000; i++) {
    const x = west + width * random();
    const z = north + depth * random();
    const patch = i % 7 === 0;
    const size = patch ? 0.31 + random() * 1.04 : 0.065 + random() * 0.16;
    pen.fillStyle = patch
      ? i % 2
        ? "#fffba114"
        : "#211b4618"
      : i % 2
        ? "#bc967a58"
        : "#140d333b";
    pen.beginPath();
    pen.ellipse(x, z, size, size * 0.44, random() * tau, 0, tau);
    pen.fill();
  }
}
