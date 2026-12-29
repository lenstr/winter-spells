class_name RouteArrows
extends MultiMeshInstance3D

## Golden arrows float along the chosen route under water. They lie on the
## polyline of the compass, so they turn with the corridors and climb the
## stairs. Under a current they rise or sink to show the way to the next
## storey. All of them share a single draw call.
const SPACING: float = 1.6
const REACH: float = 13.0
const ROW: int = 10
const COLUMN: int = 3
## The row is measured twenty times a second and eased in between.
const INTERVAL: float = 0.05
const SPAN: float = 2.5
## Metres to the side of the way, enough to look past the hero's back.
const ASIDE: float = 0.72
const PROGRAM: Shader = preload("res://game/shaders/route_arrow.gdshader")
var count: int = 0
## World positions and directions of the visible arrows, nearest first.
var places: PackedVector3Array = []
var courses: PackedVector3Array = []
var _strengths: PackedFloat32Array = []
var _marks: PackedInt32Array = []
var _masks: PackedInt32Array = []
var _drawn: PackedVector3Array = []
var _alphas: PackedFloat32Array = []
var _keys: PackedInt32Array = []
var _weight: float = 0
var _front: float = 0
var _goal: Vector2 = Vector2.INF
var _title: String = ""
var _rode: bool = false
var _wait: float = 0
var _shifts: PackedVector3Array = []
var _lift: BubbleLift
var _lift_from: Vector3
var _lift_down: bool = false
var _lift_gap: float = 0
var _surface: ShaderMaterial = ShaderMaterial.new()


func _init() -> void:
	name = "RouteArrows"
	layers = PlanarReflection.INTERIOR
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var plane: QuadMesh = QuadMesh.new()
	plane.size = Vector2.ONE
	_surface.shader = PROGRAM
	material_override = _surface
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.mesh = plane
	multimesh.instance_count = ROW + COLUMN
	multimesh.visible_instance_count = 0
	# The row follows the hero. Do not measure its bounds on every frame.
	custom_aabb = AABB(Vector3.ONE * -4096, Vector3.ONE * 8192)
	_drawn.resize(ROW)
	_alphas.resize(ROW)
	_keys.resize(ROW)
	_keys.fill(-1)
	hide()


func advance(stage: Stage, delta: float) -> void:
	var dive: LakeDive = stage.depths
	var walker: Traveller = stage.traveller
	var riding: bool = dive.ride.active
	if _rode and not riding and dive.below and not walker.destination.is_empty():
		# A ride taken by hand leaves the old way through the same current.
		walker.guide(
			walker.destination, walker.goal_name, walker.goal, walker.goal_angle, walker.goal_tilt
		)
	_rode = riding
	var wanted: bool = (
		dive.below
		and dive.depth == 1
		and not walker.destination.is_empty()
		and not walker.route.is_empty()
		and not (riding or dive.staged or dive.battling or stage.in_dialogue())
		and dive.trial.caught <= 0
	)
	if not dive.below:
		_weight = 0
	_weight = move_toward(_weight, 1.0 if wanted else 0.0, delta * 4)
	visible = _weight > 0
	if not visible:
		_title = ""
		_wait = 0
		_keys.fill(-1)
		multimesh.visible_instance_count = 0
		count = 0
		return
	if wanted:
		if _title != walker.destination or _goal != walker.goal:
			_title = walker.destination
			_goal = walker.goal
			_front = 0
			_keys.fill(-1)
			_wait = 0
		_front = minf(_front + delta * 13, REACH + 2)
		_wait -= delta
		if _wait <= 0:
			_wait = INTERVAL
			trace(walker)
			_shifts.clear()
			for i: int in range(places.size()):
				_shifts.append(_aside(walker, stage.camera.global_basis, i))
	_draw_row(stage.camera, walker, stage.time, delta)


## Count the places back from the goal. Then the arrows stay still in the
## water while the hero swims past them.
func trace(walker: Traveller) -> void:
	places.clear()
	courses.clear()
	_strengths.clear()
	_marks.clear()
	_masks.clear()
	_lift = null
	var depths: DepthPaths = walker.paths as DepthPaths
	var access: int = walker.secret_mask
	var storey: int = DepthPaths.storey(access)
	if depths:
		access &= ~DepthPaths.LEVELS
	var total: float = walker.remaining()
	var mark: int = ceili(total / SPACING) - 1
	var passed: float = 0
	var here: Vector2 = walker.point
	for turn: Vector2 in walker.route:
		var length: float = here.distance_to(turn)
		while mark >= 0 and total - mark * SPACING <= passed + length:
			var gap: float = total - mark * SPACING
			if gap > REACH or places.size() == ROW:
				break
			var at: Vector2 = here.move_toward(turn, gap - passed)
			var mask: int = access
			if depths:
				mask |= DepthPaths.MASKS[storey]
				var tile: SceneLayout.Shape = depths.surface(at, mask)
				# The same rule as for the swimmer on this staircase.
				if tile and tile.zone == DepthPaths.STAIRS:
					storey = 1 if tile.level(at) > tile.elevation else 0
			places.append(Vector3(at.x, walker.paths.height(at, mask), at.y))
			_strengths.append(smoothstep(1.0, 1.9, gap) * (1 - smoothstep(9.0, REACH, gap)))
			_marks.append(mark)
			_masks.append(mask)
			mark -= 1
		passed += length
		here = turn
		if passed > REACH or places.size() == ROW:
			break
		if depths and depths.rides and _is_current(depths.rides[0], turn, storey):
			# The rest of the way belongs to another storey.
			_lift = depths.rides[0]
			_lift_from = _lift.landing(storey)
			_lift_down = _lift.other(storey) < storey
			_lift_gap = passed
			break
	_aim_row(walker)


func _is_current(lift: BubbleLift, at: Vector2, storey: int) -> bool:
	return lift.serves(storey) and at.distance_to(SchoolPaths.flat(lift.global_position)) < 0.05


## Each arrow already leans into the bend that comes after it.
func _aim_row(walker: Traveller) -> void:
	var origin: Vector3 = Vector3(walker.point.x, walker.floor_y, walker.point.y)
	var last: int = places.size() - 1
	for i: int in range(places.size()):
		var from: Vector3 = places[i - 1] if i > 0 else origin
		var to: Vector3 = places[mini(i + 1, last)]
		if i == last:
			var ahead: Vector2 = SchoolPaths.flat(places[i])
			var bearing: Vector2 = _bearing(walker, i)
			to = Vector3(ahead.x + bearing.x, places[i].y, ahead.y + bearing.y)
			from = places[i]
		courses.append(from.direction_to(to))


## Direction of the straight part that holds the last visible arrow.
func _bearing(walker: Traveller, index: int) -> Vector2:
	var at: Vector2 = SchoolPaths.flat(places[index])
	var here: Vector2 = walker.point
	for turn: Vector2 in walker.route:
		if Geometry2D.get_closest_point_to_segment(at, here, turn).distance_to(at) < 0.01:
			if here.distance_to(turn) > 0.001:
				return here.direction_to(turn)
		here = turn
	return walker.point.direction_to(at)


## Straight ahead the hero would cover the whole row. Shift the nearest
## arrows towards the free half of the picture, but never into a wall.
func _aside(walker: Traveller, lens: Basis, index: int) -> Vector3:
	var course: Vector2 = SchoolPaths.flat(courses[index]).normalized()
	var right: Vector2 = SchoolPaths.flat(lens.x).normalized()
	var away: float = smoothstep(0.35, 0.95, course.dot(-SchoolPaths.flat(lens.z).normalized()))
	var gap: float = SchoolPaths.flat(places[index]).distance_to(walker.point)
	var shift: Vector2 = right * ASIDE * away * (1 - smoothstep(4.5, 11.0, gap))
	if shift.length_squared() < 0.0004:
		return Vector3.ZERO
	var at: Vector2 = SchoolPaths.flat(places[index])
	for part: float in [1.0, 0.5]:
		var beside: Vector2 = at + shift * part
		var mask: int = _masks[index]
		if not walker.paths.can_step(beside, mask):
			continue
		if absf(walker.paths.height(beside, mask) - places[index].y) < 0.3:
			return Vector3(shift.x, 0, shift.y) * part
	return Vector3.ZERO


func _draw_row(lens: Camera3D, walker: Traveller, seconds: float, delta: float) -> void:
	var eye: Vector3 = lens.global_position
	_surface.set_shader_parameter("seconds", seconds)
	count = 0
	var lift: float = 0.6 + 0.6 * walker.swimming
	var origin: Vector3 = Vector3(walker.point.x, walker.floor_y, walker.point.y)
	for i: int in range(places.size()):
		var slot: int = _marks[i] % ROW
		var target: Vector3 = places[i] + _shifts[i]
		# A new turn found by the compass moves the row by a few centimetres.
		if _keys[slot] == _marks[i] and _drawn[slot].distance_squared_to(target) < 1.2:
			_drawn[slot] = _drawn[slot].lerp(target, 1 - exp(-delta * 9))
		else:
			_drawn[slot] = target
			_alphas[slot] = 0
		_keys[slot] = _marks[i]
		var strength: float = _strengths[i]
		if _front < REACH:
			strength *= smoothstep(0.0, 1.5, _front - (places[i].distance_to(places[0])))
		_alphas[slot] = move_toward(_alphas[slot], strength, delta * 5)
		var size: float = 0.84 + 0.032 * minf(REACH, _drawn[slot].distance_to(eye))
		var bob: float = 0.05 * sin(seconds * 2.1 + _marks[i] * 0.9)
		# On a steep way down the nearest steps are below the picture. Keep
		# the first arrows in front of the swimmer and let them sink.
		var chest: float = walker.hero.position.y - 0.35 - _drawn[slot].distance_to(origin) * 0.4
		var y: float = maxf(_drawn[slot].y + lift, minf(chest, _drawn[slot].y + 3.4)) + bob
		_put(
			Vector3(_drawn[slot].x, y, _drawn[slot].z),
			courses[i],
			eye,
			size,
			fposmod(_marks[i] * 0.85, TAU),
			_alphas[slot]
		)
	if _lift:
		_draw_current(eye, seconds)
	multimesh.visible_instance_count = count


## Arrows drift along the bubbles up or down to the next landing.
func _draw_current(eye: Vector3, seconds: float) -> void:
	var near: float = 1 - smoothstep(9.0, REACH, _lift_gap)
	near *= smoothstep(0.0, 1.5, _front - _lift_gap)
	for i: int in range(COLUMN):
		var along: float = fposmod(seconds * 0.32 + float(i) / COLUMN, 1.0)
		var strength: float = near * smoothstep(0, 0.2, along) * (1 - smoothstep(0.75, 1, along))
		var y: float = 0.55 + SPAN * (1 - along if _lift_down else along)
		_put(
			_lift_from + Vector3.UP * y,
			Vector3.DOWN if _lift_down else Vector3.UP,
			eye,
			1.15,
			i * 0.85,
			strength
		)


## Lean the arrow towards the lens. Lying flat on the sand it would be a
## thin line from the height of a swimmer.
static func pose(at: Vector3, course: Vector3, eye: Vector3, size: float) -> Transform3D:
	var toward: Vector3 = at.direction_to(eye)
	var steep: bool = absf(course.y) > 0.9
	var face: Vector3 = Vector3(toward.x, 0, toward.z) if steep else Vector3.UP + toward
	face = face.normalized()
	var ahead: Vector3 = course - face * course.dot(face)
	if ahead.length_squared() < 0.0001 or face.length_squared() < 0.5:
		return Transform3D(Basis.from_scale(Vector3.ONE * size), at)
	ahead = ahead.normalized()
	return Transform3D(Basis(ahead.cross(face), ahead, face).scaled(Vector3.ONE * size), at)


func _put(
	at: Vector3, course: Vector3, eye: Vector3, size: float, phase: float, strength: float
) -> void:
	if strength * _weight < 0.01:
		return
	multimesh.set_instance_transform(count, pose(at, course, eye, size))
	multimesh.set_instance_color(count, Color(phase, 0, 0, strength * _weight))
	count += 1
