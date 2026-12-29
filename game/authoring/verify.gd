class_name VerifyLayout
extends RefCounted

## Checks the edited copy only. Source positions for these assertions are
## deliberately independent of the runtime navigation, lights and scene.
const BENCH_HOME: Vector2 = Vector2(-12.33, -6.38)
const BENCH: Vector2 = Vector2(-0.2, 6.6)
const LAMP_HOME: Vector2 = Vector2(-5.9, 8.5)
const LAMP: Vector2 = Vector2(2.95, 10.1)
const GATE_HOME: Vector2 = Vector2(0, 18.86)
const GATE: Vector2 = Vector2(4.75, 18.86)
const START: Vector2 = Vector2(0, 10.92)
const GOAL: Vector2 = Vector2(0, 1.93)


static func validate(paths: SchoolPaths, edited: bool) -> Array[String]:
	var errors: Array[String] = []
	for pair: Array in [[BENCH_HOME, BENCH], [LAMP_HOME, LAMP]]:
		var empty: Vector2 = pair[0 if edited else 1]
		var occupied: Vector2 = pair[1 if edited else 0]
		if not paths.can_step(empty):
			errors.append("obstacle left behind " + str(empty))
		if paths.can_step(occupied):
			errors.append("missing obstacle " + str(occupied))
		if paths.lens_blocked(Vector3(empty.x, 1.04, empty.y), 0):
			errors.append("camera hits old obstacle " + str(empty))
		if not paths.lens_blocked(Vector3(occupied.x, 1.04, occupied.y), 0):
			errors.append("camera misses moved obstacle " + str(occupied))
	var open: Vector2 = GATE if edited else GATE_HOME
	var closed: Vector2 = GATE_HOME if edited else GATE
	if not paths.can_step(open) or paths.can_step(closed):
		errors.append("wall opening does not follow gate")
	if (
		paths.lens_blocked(Vector3(open.x, 1.36, open.y), 0)
		or not paths.lens_blocked(Vector3(closed.x, 1.36, closed.y), 0)
	):
		errors.append("camera does not use door gap")
	if paths.clear_segment(START, GOAL) == edited:
		errors.append("shortcut test")
	var route: PackedVector2Array = paths.route(START, GOAL)
	if route.is_empty() or route[-1].distance_to(GOAL) > 0.01 or (edited and route.size() < 2):
		errors.append("routing around bench")
	var previous: Vector2 = START
	for next: Vector2 in route:
		if not paths.clear_segment(previous, next):
			errors.append("invalid route leg")
		previous = next
	var departure: PackedVector2Array = paths.route(START, Vector2(0, 32))
	if departure.is_empty():
		errors.append("south gate cannot be reached")
	for point: Vector2 in [BENCH, LAMP, GATE]:
		if not paths.layout.floor_at(point):
			errors.append("missing authored floor at " + str(point))
	return errors
