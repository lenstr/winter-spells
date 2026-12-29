class_name MoonPath
extends RefCounted

## The flat geometry of the moonbeam. The scene supplies positions, the
## beam itself always obeys a plain mirror reflection.
const CATCH: float = 0.52
const REACH: float = 34.0
const BOUNCES: int = 8


class Mirror:
	var at: Vector2
	var normal: Vector2

	func _init(point: Vector2, facing: Vector2) -> void:
		at = point
		normal = facing


class Beam:
	var points: PackedVector2Array = []
	## Mirrors in the order they were touched.
	var touched: Array[int] = []
	## The first segment after the ring. Minus one while the light is white.
	var tinted: int = -1
	var arrived: bool = false

	func blue() -> bool:
		return tinted >= 0


static func between(at: Vector2, from: Vector2, to: Vector2) -> Vector2:
	var sum: Vector2 = at.direction_to(from) + at.direction_to(to)
	if sum.length_squared() < 0.0001:
		return at.direction_to(from).orthogonal()
	return sum.normalized()


## Distance along the ray to the point beside a target, or infinity.
static func meet(from: Vector2, along: Vector2, target: Vector2, radius: float) -> float:
	var offset: Vector2 = target - from
	var depth: float = offset.dot(along)
	if depth < 0.4 or absf(offset.cross(along)) > radius:
		return INF
	return depth


static func trace(
	source: Vector2,
	heading: Vector2,
	mirrors: Array[Mirror],
	ring: Vector2,
	ring_radius: float,
	altar: Vector2
) -> Beam:
	var beam: Beam = Beam.new()
	beam.points.append(source)
	var from: Vector2 = source
	var along: Vector2 = heading.normalized()
	for bounce: int in range(BOUNCES):
		var nearest: float = REACH
		var index: int = -1
		for i: int in range(mirrors.size()):
			var depth: float = meet(from, along, mirrors[i].at, CATCH)
			if depth < nearest:
				nearest = depth
				index = i
		var goal: bool = meet(from, along, altar, CATCH) < nearest
		if goal:
			nearest = meet(from, along, altar, CATCH)
		if beam.tinted < 0 and meet(from, along, ring, ring_radius) < nearest:
			beam.tinted = beam.points.size() - 1
		if goal:
			beam.points.append(altar)
			beam.arrived = true
			return beam
		if index < 0:
			beam.points.append(from + along * REACH)
			return beam
		var mirror: Mirror = mirrors[index]
		beam.points.append(mirror.at)
		beam.touched.append(index)
		if along.dot(mirror.normal) > -0.08:
			# The gilded back does not pass the light on.
			return beam
		along = along.bounce(mirror.normal).normalized()
		from = mirror.at
	return beam
