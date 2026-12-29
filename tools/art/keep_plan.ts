// The two halls between the reading room, the academic spine and the side
// wings. All values are metres in the frame of game/scenes/academy.tscn.
// The west and east halls mirror each other in plan. Their galleries,
// moving flights and dead ends are different on every storey.
export type Point2 = [number, number];
export type Side = -1 | 1;

export const storey = 5;
export const ceiling = 20.6;
export const wall = { out: 26.4, north: -15.6, south: 3, door: -1.75 };
export const foyer = { from: 2.4, to: 10.2, north: -18.6, height: 4.6 };
export const pivot = { x: 17.1, z: -6.3 };
export const reach = 6;
export const disc = 1.9;
export const strip = { x: 5.5, from: -12.3, to: -4.4 };
export const parlour = { from: 12.6, to: 26.4, north: 3.5, south: 14.2 };
// Joint with the upper floors of tools/art/summit.ts. The
// hall of the third floor starts at -start. Classrooms stay outside flank.
// The glasshouse moved north by garden metres.
export const atrium = { start: 36.1, flank: 10.58, garden: 10.1 };

// The reading room is a regular twelve-sided drum. The halls meet its
// north-west and north-east faces instead of cutting through the roof.
export const shoulder: [Point2, Point2] = [
  [3.61, -1.75],
  [11.84, 3],
];

export function southWall(x: number) {
  const [near, far] = shoulder;
  const t = (Math.abs(x) - near[0]) / (far[0] - near[0]);
  return near[1] + (far[1] - near[1]) * Math.min(1, Math.max(0, t));
}

export type Slab = {
  name: string;
  level: number;
  side: Side | 0;
  x: Point2;
  z: Point2;
  /** Cut the south edge along the drum of the reading room. */
  drum?: boolean;
};

const each = [-1, 1] as const;
export const slabs: Slab[] = [
  ...each.flatMap((side): Slab[] => [
    { name: "north", level: 1, side, x: [2.4, 26.4], z: [-15.6, -12.3] },
    { name: "foyer", level: 1, side, x: [2.4, 10.2], z: [-18.6, -15.6] },
    { name: "outer", level: 1, side, x: [23.1, 26.4], z: [-12.3, -0.3] },
    { name: "south", level: 1, side, x: [11.1, 26.4], z: [-0.3, 3] },
    {
      name: "inner",
      level: 1,
      side,
      x: [7.8, 11.1],
      z: [-12.3, 3],
      drum: true,
    },
  ]),
  { name: "crossing", level: 2, side: 0, x: [-26.4, 26.4], z: [-15.6, -12.3] },
  { name: "outer", level: 2, side: -1, x: [23.1, 26.4], z: [-12.3, -3.6] },
  { name: "south", level: 2, side: -1, x: [11.1, 26.4], z: [-0.3, 3] },
  { name: "perch", level: 2, side: -1, x: [7.8, 11.1], z: [-8.8, -3.8] },
  {
    name: "inner",
    level: 2,
    side: 1,
    x: [7.8, 11.1],
    z: [-12.3, 3],
    drum: true,
  },
  {
    name: "landing",
    level: 2,
    side: 1,
    x: [3.2, 7.8],
    z: [-4.4, 3],
    drum: true,
  },
  { name: "south", level: 2, side: 1, x: [14.2, 26.4], z: [-0.3, 3] },
  { name: "outer", level: 2, side: 1, x: [23.1, 26.4], z: [-9, -3.6] },
  { name: "outer", level: 3, side: -1, x: [23.1, 26.4], z: [-9, -0.3] },
  { name: "south", level: 3, side: -1, x: [11.1, 26.4], z: [-0.3, 3] },
  ...each.flatMap((side): Slab[] => [
    {
      name: "inner",
      level: 3,
      side,
      x: [7.8, 11.1],
      z: [-12.3, 3],
      drum: true,
    },
    {
      name: "landing",
      level: 3,
      side,
      x: [3.2, 7.8],
      z: [-4.4, 3],
      drum: true,
    },
    { name: "nook", level: 3, side, x: [14.1, 20.1], z: [-15.6, -12.3] },
  ]),
  { name: "bridge", level: 3, side: 0, x: [-3.2, 3.2], z: [-4.4, -1.75] },
  { name: "south", level: 3, side: 1, x: [14.2, 26.4], z: [-0.3, 3] },
  { name: "outer", level: 3, side: 1, x: [23.1, 26.4], z: [-12.3, -0.3] },
];

/** The side of a round well where a flight can come alongside. */
export type Bearing = "north" | "east" | "south" | "west";
export type Dock = { side: Side; level: number; bearing: Bearing };
export const docks: Dock[] = [
  ...(["north", "east", "south", "west"] as const).map((bearing): Dock => ({
    side: -1,
    level: 1,
    bearing,
  })),
  ...(["north", "east", "south", "west"] as const).flatMap(
    (bearing): Dock[] => [
      { side: -1, level: 2, bearing },
      { side: -1, level: 3, bearing },
      { side: 1, level: 2, bearing },
      { side: 1, level: 3, bearing },
    ],
  ),
].filter(
  (dock) => !(dock.side === -1 && dock.level === 3 && dock.bearing === "south"),
);

export function dockPoint({ side, bearing }: Pick<Dock, "side" | "bearing">) {
  const across = { north: 0, south: 0, east: 1, west: -1 }[bearing];
  const along = { north: -1, south: 1, east: 0, west: 0 }[bearing];
  return [side * pivot.x + across * reach, pivot.z + along * reach] as Point2;
}

// Openings at both ends of the two fixed flights beside the grand stair.
export const landings: { side: Side; level: number; z: number }[] = [
  { side: 1, level: 1, z: strip.from },
  { side: 1, level: 2, z: strip.to },
  { side: -1, level: 2, z: strip.from },
  { side: -1, level: 3, z: strip.to },
];

export function bounds(slab: Slab) {
  const [a, b] = slab.x;
  if (slab.side >= 0) {
    return { x0: a, x1: b, z0: slab.z[0], z1: slab.z[1] };
  }
  return { x0: -b, x1: -a, z0: slab.z[0], z1: slab.z[1] };
}

/** Seats below the windows of the ground floor. */
export const benches: { x: number; z: number; yaw: number }[] = each.flatMap(
  (side) => [
    { x: side * 25.9, z: -10.02, yaw: (-side * Math.PI) / 2 },
    { x: side * 25.9, z: -2.58, yaw: (-side * Math.PI) / 2 },
    { x: side * 20.32, z: -15.1, yaw: 0 },
    { x: side * 6.3, z: -18.1, yaw: 0 },
  ],
);

/**
 * Hangings of the quiet room. Together with the walls they make a maze of
 * sixteen cells. Every cell can be reached, two of them have one opening.
 */
export const screens: { x: number; z: number; turned: boolean }[] = [
  { x: 17.77, z: 6.2, turned: false },
  { x: 21.22, z: 6.2, turned: false },
  { x: 14.33, z: 8.85, turned: false },
  { x: 21.22, z: 8.85, turned: false },
  { x: 17.77, z: 11.5, turned: false },
  { x: 24.67, z: 11.5, turned: false },
  { x: 22.95, z: 7.52, turned: true },
  { x: 19.5, z: 10.17, turned: true },
  { x: 16.05, z: 12.85, turned: true },
];

function inHall(x: number, z: number, level: number) {
  const ax = Math.abs(x);
  if (level === 1 && z < wall.north && z > foyer.north) {
    return ax < foyer.to;
  }
  return ax < wall.out && z > wall.north && z < southWall(x);
}

function covered(x: number, z: number, level: number) {
  if (level === 1 && Math.abs(x) < 2.4 && z < strip.from) {
    return true;
  }
  return slabs.some((slab) => {
    const { x0, x1, z0, z1 } = bounds(slab);
    return slab.level === level && x > x0 && x < x1 && z > z0 && z < z1;
  });
}

function opening(x: number, z: number, level: number) {
  for (const dock of docks) {
    const [dx, dz] = dockPoint(dock);
    if (dock.level === level && Math.hypot(x - dx, z - dz) < 1.42) {
      return true;
    }
  }
  return landings.some(
    (edge) =>
      edge.level === level &&
      Math.abs(z - edge.z) < 0.1 &&
      Math.abs(x - edge.side * strip.x) < 1.36,
  );
}

export type Rail = { level: number; from: Point2; to: Point2; side: Side | 0 };

/** A balustrade follows every free edge between two walls or openings. */
export function rails(): Rail[] {
  const result: Rail[] = [];
  const step = 0.05;
  for (const slab of slabs) {
    const { x0, x1, z0, z1 } = bounds(slab);
    const edges: [Point2, Point2, Point2][] = [
      [
        [x0, z0],
        [x1, z0],
        [0, -1],
      ],
      [
        [x0, z1],
        [x1, z1],
        [0, 1],
      ],
      [
        [x0, z0],
        [x0, z1],
        [-1, 0],
      ],
      [
        [x1, z0],
        [x1, z1],
        [1, 0],
      ],
    ];
    for (const [a, b, out] of edges) {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.round(length / step);
      let start = -1;
      for (let i = 0; i <= count; i++) {
        const t = (i + 0.5) / count;
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[1] + (b[1] - a[1]) * t;
        const px = x + out[0] * 0.09;
        const pz = z + out[1] * 0.09;
        const inside = inHall(x - out[0] * 0.03, z - out[1] * 0.03, slab.level);
        const free =
          i < count &&
          inside &&
          inHall(px, pz, slab.level) &&
          !covered(px, pz, slab.level) &&
          !opening(x, z, slab.level);
        if (free && start < 0) {
          start = i;
        } else if (!free && start >= 0) {
          if (i - start > 5) {
            const at = (k: number): Point2 => [
              a[0] + ((b[0] - a[0]) * k) / count,
              a[1] + ((b[1] - a[1]) * k) / count,
            ];
            result.push({
              level: slab.level,
              side:
                slab.side || (Math.abs(x) < 3.3 ? 0 : (Math.sign(x) as Side)),
              from: at(start),
              to: at(i),
            });
          }
          start = -1;
        }
      }
    }
  }
  return result;
}

/** Slender columns carry the corners of the galleries to the ceiling. */
export const columns: Point2[] = each.flatMap((side) =>
  (
    [
      [11.42, -12.62],
      [22.78, -12.62],
      [23.42, 0.02],
      [10.78, 0.02],
      [7.5, -12.62],
    ] as Point2[]
  ).map(([x, z]): Point2 => [side * x, z]),
);
export const piers: Point2[] = each.flatMap((side) =>
  ([-4.75, -12.62] as const).map((z): Point2 => [side * 3.2, z]),
);
