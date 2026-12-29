class_name BroomCourse
extends RefCounted

## Coordinates are resolved in each goal's own frame. Keep an existing
## rider's lane when two players are already aligned with the opening.
var goals: Array[PitchHoop] = []
var crossed: PitchHoop
var confined: bool = false
var penalty: float = 0.0
var field: BroomStadium.Field
var _last_pass: float = -1


func _init(world: Stage) -> void:
	field = world.context.paths.pitch
	for piece: WorldPiece in world.valley.pieces:
		if piece is PitchHoop:
			var goal: PitchHoop = piece
			goals.append(goal)
	goals.sort_custom(_order)


static func _order(a: PitchHoop, b: PitchHoop) -> bool:
	return a.end * 3 + a.lane < b.end * 3 + b.lane


func reset() -> void:
	penalty = 0
	confined = false
	crossed = null
	_last_pass = -1


func slow(seconds: float) -> void:
	penalty = maxf(penalty, seconds)


func pace(delta: float, age: float, fast: bool, wind: float) -> float:
	var cruise: float = 21 + 39 * wind if fast else 13 + 24 * wind
	var fatigue: float = 0.3 if penalty > 0 else 1.0
	penalty = maxf(0, penalty - delta)
	crossed = null
	return cruise * fatigue * smoothstep(0.29, 0.82, age)


func clearance(point: Vector2, roof: float) -> float:
	if not field:
		return roof
	return 0.0 if confined else roof * smoothstep(0.92, 1.0, field.distance(point))


func spot(at: Vector3) -> Vector2:
	for hoop: PitchHoop in goals:
		at = hoop.safe_landing(at)
	return SchoolPaths.flat(at)


func align(flight: Pilot, before: Vector3, altitude: float, rise: float, delta: float) -> float:
	if not field:
		return altitude
	var rider: Vector3 = flight.at
	if confined:
		var limit: Vector2 = field.confine(SchoolPaths.flat(rider))
		rider.x = limit.x
		rider.z = limit.y
	var target: float = altitude
	for hoop: PitchHoop in goals:
		var line: Vector3 = hoop.local_distance(rider)
		var heading: Vector3 = hoop.global_basis.x
		var across: Vector3 = hoop.global_basis.z
		if absf(line.z) > 3.1 or absf(line.x) > 5:
			continue
		var goal: float = hoop.center().y - 1.0
		if absf(line.z) < 1.9 and absf(altitude - goal) < 2.1 and is_zero_approx(rise):
			var strength: float = 1.0 - smoothstep(1.5, 5, absf(line.x))
			target = lerpf(altitude, goal, strength)
			var lane: float = clampf(line.z, -field.lane_offset, field.lane_offset)
			rider += across * (lane - line.z) * (1 - exp(-strength * 6 * delta))
		var old_x: float = hoop.local_distance(before).x
		var crossing: bool = old_x * line.x <= 0 and not is_zero_approx(line.x)
		if crossing or absf(line.x) < 0.86:
			var radius: float = Vector2(rider.y - goal, line.z).length()
			var frame: bool = radius > hoop.rider_radius and radius < 3.12
			var pole: bool = rider.y < goal - 2.25 and absf(line.z) < 0.67
			if frame or pole:
				rider += heading * ((-0.86 if old_x < 0 else 0.86) - line.x)
				flight.velocity = flight.velocity.slide(SchoolPaths.flat(heading).normalized())
			elif radius <= hoop.rider_radius and crossing and flight.age - _last_pass > 0.7:
				_last_pass = flight.age
				crossed = hoop
	flight.at = rider
	return target
