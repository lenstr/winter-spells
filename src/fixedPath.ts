import { Curve, Vector3 } from "three";

type Cubic = [number, number, number, number];

function coefficients(
  a: number,
  b: number,
  c: number,
  d: number,
  before: number,
  length: number,
  after: number,
): Cubic {
  const secant = (c - b) / length;
  const start =
    ((b - a) / before - (c - a) / (before + length) + secant) * length;
  const end = (secant - (d - b) / (length + after) + (d - c) / after) * length;
  return [
    b,
    start,
    -3 * b + 3 * c - 2 * start - end,
    2 * b - 2 * c + start + end,
  ];
}

function segment(a: Vector3, b: Vector3, c: Vector3, d: Vector3) {
  function knot(left: Vector3, right: Vector3, fallback: number) {
    const value = left.distanceToSquared(right) ** 0.25;
    return value < 1e-4 ? fallback : value;
  }
  // Repeated or almost coincident control points use Three’s fallback
  // interval. Keep the same evaluation order at the first and last span.
  const length = knot(b, c, 1);
  const before = knot(a, b, length);
  const after = knot(c, d, length);
  return {
    x: coefficients(a.x, b.x, c.x, d.x, before, length, after),
    y: coefficients(a.y, b.y, c.y, d.y, before, length, after),
    z: coefficients(a.z, b.z, c.z, d.z, before, length, after),
  };
}
type Segment = ReturnType<typeof segment>;

function evaluate(cubic: Cubic, t: number, square: number, cube: number) {
  return cubic[0] + cubic[1] * t + cubic[2] * square + cubic[3] * cube;
}

// Fixed, open, centripetal Catmull–Rom curves. Three samples each one
// hundreds of times to space the rings of a tube. Keep its exact knots,
// arithmetic order and distance sampling, with one polynomial per span.
export class FixedPath extends Curve<Vector3> {
  private readonly spans: Segment[] = [];
  private distances: number[] = [];
  constructor(points: readonly Vector3[]) {
    super();
    for (let i = 0; i < points.length - 1; i++) {
      const b = points[i];
      const c = points[i + 1];
      const a = points[i - 1] ?? new Vector3().subVectors(b, c).add(b);
      const d = points[i + 2] ?? new Vector3().subVectors(c, b).add(c);
      this.spans.push(segment(a, b, c, d));
    }
  }

  override getPoint(fraction: number, out = new Vector3()) {
    const position = fraction * this.spans.length;
    const i = Math.min(Math.floor(position), this.spans.length - 1);
    const span = this.spans[i];
    const t = position - i;
    const square = t * t;
    const cube = square * t;
    return out.set(
      evaluate(span.x, t, square, cube),
      evaluate(span.y, t, square, cube),
      evaluate(span.z, t, square, cube),
    );
  }

  override getLengths(divisions = this.arcLengthDivisions) {
    if (this.distances.length === divisions + 1) {
      return this.distances;
    }

    // Chord lengths are cached for getPointAt and getTangentAt. Reuse
    // two vectors for all 201 samples of each short decorative curve.
    const previous = this.getPoint(0);
    const point = new Vector3();
    const values = new Array<number>(divisions + 1);
    values[0] = 0;
    for (let i = 1; i <= divisions; i++) {
      this.getPoint(i / divisions, point);
      values[i] = values[i - 1] + point.distanceTo(previous);
      previous.copy(point);
    }
    this.distances = values;
    return values;
  }
}
