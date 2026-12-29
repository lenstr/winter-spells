// The upper floors behind the grand staircase, the tower and the cellar.
// All values are metres in the frame of game/scenes/academy.tscn. No two
// rooms overlap in plan: the compass and the pupils know a single floor
// under every point outside the halls with turning stairs.
export type Range = [number, number];

/** Third floor. It replaces a corridor four metres wide. */
export const atriumHall = {
  x: [-10.5, 10.5] as Range,
  z: [-51, -36.2] as Range,
  y: 10,
  classes: -39,
  niche: -48.6,
};
/** Two flights beside the glasshouse. */
export const lanes = {
  x: 8.62,
  half: 1.87,
  from: -51.3,
  to: -65,
  foot: -52.3,
  head: -64.3,
};
/** Fourth floor with the northern lights under the ceiling. */
export const aurora = {
  x: [-14, 14] as Range,
  z: [-81.5, -65.3] as Range,
  y: 15,
  classes: -73.4,
  niche: 11.4,
};
/** The classrooms of the fourth floor, door at the origin. */
export const study = { width: 12, depth: 13, door: 14.3, height: 6.2 };
/** The tower. Angles grow from the south door towards the east. */
export const tower = {
  z: -91.6,
  outer: 9.4,
  inner: 6.6,
  room: 6.3,
  low: 15,
  high: 20,
  /** Lower landing, flight and upper landing in degrees. */
  start: -42,
  rise: 24,
  crest: 264,
  end: 318,
  door: 291,
  steps: 32,
};
/**
 * Potion cellar beside the western wing. It has a frame of its own: the
 * stairs descend along +Z, game/rooms/class21.tscn turns them to the west.
 */
export const vault = {
  y: -3.9,
  x: [-29, -16.4] as Range,
  z: [4.9, 16.5] as Range,
  lane: [-16, -12.6] as Range,
  foot: 12.6,
  head: 5.8,
  opening: 14.5,
};
