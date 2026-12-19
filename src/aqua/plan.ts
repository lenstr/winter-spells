import * as T from "three";

export const parkCentre = { x: 43, y: 2.2, z: 262 };
export const parkEntry = { x: 0, z: -26 };
export const parkRadius = 28;

export const pools = [
  { x: -14.6, z: -4.4, radius: 5.38 },
  { x: 0, z: -10, radius: 7.07 },
  { x: 14.6, z: -4.4, radius: 5.38 },
];

type Waypoint = [number, number, number];

function path(points: Waypoint[]) {
  const spline = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  spline.arcLengthDivisions = 360;
  return spline;
}

function flume(
  title: string,
  color: number,
  x: number,
  z: number,
  route: Waypoint[],
) {
  const [mouth, seat, lip] = route[0];
  const height = seat - 0.5;
  const landing = lip + 1.24;
  const direction = Math.sign(mouth - x);
  const slope = height / (landing - z);
  const climb = path([
    [x, 0, z],
    [x, slope, z + 1],
    [x, height - slope, landing - 1],
    [x, height, landing],
    [x + 0.62 * direction, height, landing + 0.64],
    [mouth - 0.65 * direction, height, landing + 0.64],
    [mouth, height, landing],
    [mouth, height, lip],
  ]);
  return {
    title,
    color,
    entry: { x, z },
    climb,
    curve: path(route),
    height,
    landing,
  };
}

// Points on each descent are seat positions. The final straight skims
// the pool surface, leaving room for the splash and the swimming camera.
export const slides = [
  flume("Лазурная волна", 0x079fd7, -11.6, 2.4, [
    [-15.4, 8.82, 11.6],
    [-15.7, 8.65, 10.1],
    [-17.2, 8.01, 8.6],
    [-19.26, 6.86, 7.29],
    [-19.77, 5.69, 5.43],
    [-18.59, 4.93, 3.97],
    [-15.43, 4.02, 3.53],
    [-13.72, 3.48, 2.49],
    [-13.23, 2.55, 0.99],
    [-13.89, 1.14, -0.75],
    [-14.6, 0.36, -2.37],
    [-14.6, 0.04, -4.55],
  ]),
  flume("Звёздная спираль", 0x9d42e3, -6.4, 1.3, [
    [0, 15, 13.4],
    [2.65, 14.55, 12.6],
    [4.3, 13.35, 10.05],
    [4.15, 12.4, 6.65],
    [1.7, 11.52, 4.35],
    [-1.53, 10.95, 4.37],
    [-3.72, 10.1, 6.58],
    [-3.8, 9.1, 9.61],
    [-1.97, 8.45, 11.94],
    [0.83, 7.88, 12.08],
    [3.02, 6.96, 9.74],
    [3.35, 6.41, 6.65],
    [1.98, 5.48, 3.55],
    [0, 2.77, -1.1],
    [0, 0.91, -4],
    [0, 0.26, -6.2],
    [0, 0.04, -8.5],
  ]),
  flume("Огненная комета", 0xff4c35, 11.6, 2.4, [
    [15.4, 11.95, 11.6],
    [15.49, 11.78, 10.4],
    [15.73, 10.64, 9.2],
    [16.12, 6.57, 7.54],
    [16.12, 3.82, 5.86],
    [15.86, 3.31, 4.71],
    [15.39, 3.35, 3.36],
    [14.85, 2.92, 1.64],
    [14.6, 0.98, -0.83],
    [14.6, 0.25, -2.61],
    [14.6, 0.04, -4.52],
  ]),
];

export type Slide = (typeof slides)[number];
export const palms = [
  [-20.72, -10.73],
  [20.68, -10.67],
  [-21.71, 8.44],
  [20.36, 9.65],
  [-8.87, -20.83],
  [8.8, -20.99],
  [-8.74, 18.21],
  [9.18, 17.4],
];
export const parasols = [
  [-13.91, -15.16],
  [13.91, -15.16],
  [-22.89, 0.57],
  [22.89, 0.57],
].map(([x, z]) => ({ x, z, angle: z > 0 ? (-Math.sign(x) * Math.PI) / 2 : 0 }));
export const loungers = parasols.flatMap(({ x, z, angle }) =>
  [-1.14, 1.14].map((offset) => ({
    x: x + offset * Math.cos(angle) + 0.59 * Math.sin(angle),
    z: z - offset * Math.sin(angle) + 0.59 * Math.cos(angle),
    angle,
  })),
);
export const gateZ = -23.64;
export const gatePosts = [-4.56, 4.56];

// The same footings support the geometry and the walking collision grid.
// Keep each approach clear of the first tread so the action is reachable.
export const supports = slides.flatMap(({ curve, entry, landing }, index) => {
  const top = curve.points[0];
  const posts = [
    { x: top.x, z: landing + 1.35, height: top.y - 0.7 },
    { x: entry.x, z: landing + 1.35, height: top.y - 0.7 },
  ];
  if (index === 1) {
    posts.push({ x: 0, z: 8.3, height: 15.86 });
  } else {
    for (const i of [3, 6]) {
      const { x, y, z } = curve.points[i];
      posts.push({ x, z, height: y - 0.59 });
    }
  }
  return posts;
});

function obstacle(x: number, z: number, radius: number) {
  return [parkCentre.x + x, parkCentre.z + z, radius];
}

export const parkBlocks = [
  ...palms.map(([x, z]) => obstacle(x, z, 0.55)),
  ...parasols.map(({ x, z }) => obstacle(x, z, 0.2)),
  ...loungers.flatMap(({ x, z, angle }) =>
    [-0.62, 0.02, 0.69].map((t) =>
      obstacle(x + t * Math.sin(angle), z + t * Math.cos(angle), 0.51),
    ),
  ),

  ...gatePosts.map((x) => obstacle(x, gateZ, 0.44)),
  ...supports.map(({ x, z }) => obstacle(x, z, 0.36)),
  ...slides.flatMap(({ entry, landing }) => {
    const footings: number[][] = [];
    for (let z = entry.z + 1.81; z < landing; z += 1.34) {
      footings.push(obstacle(entry.x, z, 1.08));
    }
    return footings;
  }),
];
