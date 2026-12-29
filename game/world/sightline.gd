class_name Sightline
extends RefCounted


## Shared by the overhead labels and the wand. A ray can meet the moving
## part of a gate before it reaches its static frame.
static func impact(
	stage: Stage, first: Vector3, last: Vector3, padding: float = 0.0, strike: SpellImpact = null
) -> float:
	var walker: Traveller = stage.traveller
	var access: int = stage.depths.trial.access() if stage.depths.below else walker.secret_mask
	var layout: SceneLayout = walker.paths.layout_at(walker.point)
	var nearest: float = layout.first_hit(
		first, last, SceneLayout.LENS, access, padding, false, strike
	)
	return minf(nearest, door_impact(walker.doors, first, last, padding, strike))


static func door_impact(
	doors: Array[SchoolDoor],
	first: Vector3,
	last: Vector3,
	padding: float = 0,
	strike: SpellImpact = null
) -> float:
	var nearest: float = INF
	for door: SchoolDoor in doors:
		if not door.is_visible_in_tree():
			continue
		var point: Vector3 = door.global_position
		var near: Vector3 = Geometry3D.get_closest_point_to_segment(point, first, last)
		if near.distance_squared_to(point) > pow(door.opening + 4, 2):
			continue
		var hit: float = _panels(door, first, last, padding, strike)
		nearest = minf(nearest, hit)
	return nearest


static func _panels(
	door: SchoolDoor, first: Vector3, last: Vector3, padding: float, strike: SpellImpact = null
) -> float:
	if door.sliding and door.amount >= 0.988:
		return INF
	var a: Vector3 = door.to_local(first)
	var b: Vector3 = door.to_local(last)
	var amount: float = School.smooth(0.0, 1.0, door.amount)
	var angle: float = 0 if door.sliding else 1.49 * amount
	var half: float = door.opening * 0.25
	var outward: float = (
		half + door.slide_offset * amount if door.sliding else half * (2 - cos(angle))
	)
	var panel: SceneLayout.Shape = SceneLayout.Shape.new()
	panel.elevation = 1.9
	panel.half_height = 1.9
	panel.extent = Vector2(half, 0.105)
	var nearest: float = INF
	for side: float in [-1, 1]:
		var origin: Vector2 = Vector2(side * outward, sin(angle) * half)
		panel.inverse = Transform2D(-side * angle, origin).affine_inverse()
		var value: float = panel.impact(a, b, SceneLayout.LENS, padding)
		if strike and value < nearest:
			var local_face: Vector3 = panel.face_at(a.lerp(b, value))
			strike.accept(value, door.global_basis.inverse().transposed() * local_face)
		nearest = minf(nearest, value)
	return nearest


## Free casts are sighted from the player's eye and then checked again
## from the end of the wand. Either ray may encounter a nearer obstacle.
static func spell(stage: Stage, first: Vector3, last: Vector3) -> SpellImpact:
	var answer: SpellImpact = SpellImpact.new(first, last)
	impact(stage, first, last, 0, answer)
	stage.lights.trace(answer)
	var walker: Traveller = stage.traveller
	var ray: Vector3 = last - first
	if ray.y < -0.001:
		_ground(answer, walker)
	return answer


## The straight line to the indicated point is already clear. Test the
## rising part against the same walls, arches and door leaves before
## committing to its height. A low ceiling can flatten a cast.
static func arc_limit(stage: Stage, first: Vector3, last: Vector3) -> float:
	var rise: float = minf(1.48, first.distance_to(last) * 0.125)
	if rise < 0.064:
		return 0
	for _pass: int in range(2):
		var start: Vector3 = first
		var clear: bool = true
		for i: int in range(1, 9):
			var t: float = float(i) / 8
			var end: Vector3 = first.lerp(last, t) + Vector3.UP * rise * sin(PI * t)
			var ray: SpellImpact = SpellImpact.new(start, end)
			impact(stage, start, end, 0, ray)
			stage.lights.trace(ray)
			if ray.has_surface():
				clear = false
				break
			start = end
		if clear:
			return rise
		rise *= 0.35
	return 0


static func _ground(result: SpellImpact, walker: Traveller) -> void:
	var step: float = result.fraction / 18
	var start: float = 0
	var previous: float = _clearance(result.origin, walker)
	for i: int in range(1, 19):
		var finish: float = i * step
		var gap: float = _clearance(result.origin.lerp(result.end, finish), walker)
		if previous >= 0 and gap <= 0:
			for pass_index: int in range(9):
				var mid: float = (start + finish) * 0.5
				if _clearance(result.origin.lerp(result.end, mid), walker) > 0:
					start = mid
				else:
					finish = mid
			result.accept(finish, Vector3.UP)
			return
		previous = gap
		start = finish


static func _clearance(at: Vector3, walker: Traveller) -> float:
	var flat: Vector2 = SchoolPaths.flat(at)
	var floor_piece: SceneLayout.Shape = walker.paths.surface(flat, walker.secret_mask)
	if floor_piece:
		if floor_piece.storey > 0 and not floor_piece.flags & SceneLayout.ACTOR:
			# The open well of a hall has no surface at this storey.
			return at.y - walker.paths.machine().base
		var y: float = floor_piece.step_surface(flat)
		if y > walker.floor_y + 1.6:
			return INF
		return at.y - y
	return at.y - walker.paths.height(flat, walker.secret_mask)
