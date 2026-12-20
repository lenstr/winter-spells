// Local furniture footprints. Multiple discs follow the long edges of
// cabinets and leave the floor beside their ends available for walking.
type Footprint = readonly [x: number, z: number, radius: number];

const post: Footprint[] = [
  [-5.4, 2.95, 0.79],
  [-4.3, 2.95, 0.79],
  [-3.2, 2.95, 0.79],
  [-5.7, -3.32, 0.92],
  [1.73, -4.46, 0.76],
  [2.91, -4.46, 0.76],
  [4.1, -4.46, 0.76],
  [5.26, -4.46, 0.76],
  [5.62, 3.28, 0.86],
];

const tea: Footprint[] = [
  [-4.6, -4.25, 0.87],
  [-3.2, -4.25, 0.87],
  [-1.8, -4.25, 0.87],
  [4.26, 3.23, 1.07],
  [2.56, 2.93, 0.71],
  [5.86, 2.74, 0.71],
  [-5.44, 3.75, 0.74],
  [-5.46, -2.57, 0.71],
];

const atlas: Footprint[] = [
  [-3.11, -3.5, 1.34],
  [3.53, -3.97, 0.84],
  [3.53, -2.65, 0.84],
  [-3.54, 3.86, 0.91],
  [3.78, 4.12, 0.76],
];

const garden: Footprint[] = [
  [-3.15, -3.4, 1.33],
  [3.17, -3.61, 1.24],
  [3.52, 4.23, 0.94],
  [-3.62, 3.63, 0.93],
];

const music: Footprint[] = [
  [-2.4, -4.24, 0.8],
  [-1.25, -4.24, 0.8],
  [0, -4.24, 0.84],
  [1.25, -4.24, 0.8],
  [2.4, -4.24, 0.8],
  [0, -2.92, 0.56],
  [-3.49, 2.95, 0.92],
  [3.53, 3.28, 0.78],
];

const clocks: Footprint[] = [
  [-1.29, -4.43, 0.69],
  [0, -4.38, 0.82],
  [1.29, -4.43, 0.69],
  [3.47, 2.42, 0.75],
  [3.47, 3.5, 0.75],
  [-3.54, 3.22, 0.84],
  [3.95, -2.9, 0.73],
];

const west = [post, atlas, music];
const east = [tea, garden, clocks];

export function fittings(side: -1 | 1, index: number): readonly Footprint[] {
  return (side < 0 ? west : east)[index];
}
