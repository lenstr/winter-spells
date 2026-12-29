class_name Footwork
extends RefCounted

## Solve the two rigid links of each leg against the actual walking surface.
## The camera follows the continuous ramp. The shoes use the individual
## treads. Only the local pose changes; navigation keeps its original origin.
var legs: Array[Leg] = []
var contacts: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var strike: int = -1
var _root: int
var _rig_id: int
var _last: Vector3 = Vector3.INF
var _velocity: Vector3
var _stance: float = 0
var _phase: float
var _cycle: float
var _hip_height: float
var _stair: SceneLayout.Shape
var _uphill: float
var _stride_axis: Vector3
var _steps: int = 1
var _grade: float
var _height: float
var _width: float
var _size: float
var _offset: Vector3


class Leg:
	var hip: int
	var knee: int
	var ankle: int
	var thigh: float
	var shin: float
	var origin: Vector3
	var side: float
	var locked: bool = false
	var bend: Vector3
	var anchor: Vector3
	var aim: Vector3
	var sole: Basis
	var lift: float
	var surface: float
	var swing: float
	var approach: float

	func _init(rig: Skeleton3D, index: int) -> void:
		side = 1.0 if index else -1.0
		bend = Vector3(side * 0.095, 0, -1)
		var prefix: String = "leg_%d_" % index
		hip = rig.find_bone(prefix + "hip")
		knee = rig.find_bone(prefix + "knee")
		ankle = rig.find_bone(prefix + "ankle")
		origin = Vector3(rig.get_bone_rest(hip).origin.x, 0, 0)
		thigh = rig.get_bone_rest(knee).origin.length()
		shin = rig.get_bone_rest(ankle).origin.length()

	func rotation(rig: Skeleton3D, id: int, basis: Basis, weight: float) -> void:
		var goal: Quaternion = basis.get_rotation_quaternion()
		if weight < 1:
			goal = rig.get_bone_pose_rotation(id).slerp(goal, weight)
		rig.set_bone_pose_rotation(id, goal.normalized())

	func solve(rig: Skeleton3D, height: float, weight: float) -> void:
		var offset: Vector3 = aim - (origin + Vector3.UP * height)
		var distance: float = clampf(
			offset.length(), absf(thigh - shin) + 0.01, thigh + shin - 0.00005
		)
		var direction: Vector3 = offset.normalized()
		# The knee always bends forwards. Project its pole onto the
		# plane normal to the hip-to-ankle segment.
		var pole: Vector3 = bend.slide(direction).normalized()
		var along: float = (thigh * thigh + distance * distance - shin * shin) / (2.0 * distance)
		var depth: float = sqrt(maxf(0, thigh * thigh - along * along))
		var hinge: Vector3 = direction * along + pole * depth
		var high: Basis = Basis(Quaternion(Vector3.DOWN, hinge.normalized()))
		var low: Basis = Basis(
			Quaternion(Vector3.DOWN, (direction * distance - hinge).normalized())
		)
		rotation(rig, hip, high, weight)
		rotation(rig, knee, high.transposed() * low, weight)
		rotation(rig, ankle, low.transposed() * sole, weight)


func reset() -> void:
	_last = Vector3.INF
	_velocity = Vector3.ZERO
	_stair = null
	_hip_height = 0
	strike = -1
	for leg: Leg in legs:
		leg.locked = false


func _bind(rig: Skeleton3D) -> void:
	reset()
	legs.clear()
	_rig_id = rig.get_instance_id()
	_root = rig.find_bone(&"pelvis")
	if _root < 0 or rig.find_bone(&"leg_1_ankle") < 0:
		return
	for i: int in range(2):
		legs.append(Leg.new(rig, i))
	_height = rig.get_bone_rest(_root).origin.y
	_width = absf(legs[0].origin.x) + 0.029
	_offset = Vector3(0, -0.113, -0.042) if legs[0].thigh < 0.26 else Vector3(0, -0.117, -0.044)


func _rhythm(
	paths: SchoolPaths, mask: int, point: Vector3, velocity: Vector3, period: float
) -> float:
	var position: Vector2 = SchoolPaths.flat(point)
	var region: SceneLayout.Shape = paths.surface(position, mask)
	var progress: float = _velocity.length() * period / _size
	_stance = clampf(0.17 / maxf(progress, 0.01), 0.34, 1.39)
	_cycle = _phase
	_grade = 0
	if not region or region.treads == 0:
		_stair = null
		return period
	var local: Vector2 = region.inverse * position
	var slope_speed: float = -region.inverse.basis_xform(SchoolPaths.flat(velocity)).y
	var run: float = 2 * region.extent.y / region.treads
	_grade = absf(region.rise) * region.units / (2 * region.extent.y)
	if absf(slope_speed) < 0.31:
		_stair = null
		return period
	# Match the contact phase to the centre of a real tread. An integer
	# number of treads per stride keeps this alignment along the flight.
	var ideal: float = absf(slope_speed) * PI * period / run
	# A winding stair has a separate region for each wedge. Its steps share
	# one count, otherwise the feet would trade places on every riser.
	var wedge: bool = region.treads == 1
	var chained: bool = wedge and _stair and _stair.treads == 1
	if (_stair != region and not chained) or absf(ideal - _steps) > 1.16:
		_steps = clampi(roundi(ideal), 1, 3)
	_stair = region
	var span: float = run * _steps
	var climbed: float = region.extent.y - local.y - run * 0.5
	if wedge:
		climbed += run * floorf(region.elevation / region.rise)
	var phase: float = climbed / span * PI
	_cycle = phase * signf(slope_speed)
	period = span / (PI * absf(slope_speed))
	_uphill = signf(slope_speed * region.rise)
	_stride_axis = velocity * period
	var window: float = clampf(0.158 - 0.058 * _grade, 0.087, 0.15)
	_stance = clampf(window * PI * region.units * _size / span, 0.26, 1.24)
	return period


func apply(actor: SchoolActor, paths: SchoolPaths, mask: int, delta: float) -> void:
	var rig: Skeleton3D = actor.rig
	strike = -1
	if not rig:
		return
	if _rig_id != rig.get_instance_id():
		_bind(rig)
	if legs.is_empty():
		return
	if actor.jump > 0 or actor.swimming >= 0.15 or actor.seated > 0.1 or actor.riding > 0.1:
		reset()
		return
	var world: Transform3D = rig.global_transform
	_size = world.basis.y.length()
	var velocity: Vector3 = Vector3.ZERO
	var period: float = 0.1
	if _last.is_finite() and delta > 0.00001:
		var movement: Vector3 = world.origin - _last
		movement.y = 0
		if movement.length_squared() < 1.0:
			velocity = movement / delta
		var speed: float = (actor.phase - _phase) / delta
		period = 1.0 / clampf(speed, 6, 22)
	_phase = actor.phase
	_last = world.origin
	_velocity = _velocity.lerp(velocity, 1.0 - exp(-delta * 23.0))
	period = _rhythm(paths, mask, world.origin, velocity, period)
	if _stair:
		# Ease the shoulders into the cadence of the current staircase.
		actor.phase += clampf(angle_difference(actor.phase, _cycle), -delta * 6, delta * 8)
		_phase = actor.phase
	var weight: float = 1.0 - smoothstep(0.02, 0.15, actor.swimming)
	var base: float = _height - 0.002 - 0.128 * actor.landing
	base -= actor.glide * 0.084
	base -= clampf(_grade * 0.11 + 0.022, 0, 0.126) * smoothstep(0, 0.23, _grade)
	base += 0.038 * actor.pace * actor.pace * pow(sin(_cycle), 4)
	var height: float = base
	var local: Transform3D = world.affine_inverse()
	for i: int in range(2):
		var leg: Leg = legs[i]
		var phase: float = wrapf(_cycle - i * PI, -PI, PI)
		var foot: Vector3 = _stride(actor, leg, phase, period, world)
		var placed: Vector3 = _plant(paths, mask, leg, foot, world, actor.glide)
		var touch: bool = absf(phase) <= _stance and actor.glide < 0.2
		if touch and not leg.locked and actor.pace > 0.15 and actor.landing < 0.01:
			strike = i
		leg.locked = touch
		leg.sole = world.basis.orthonormalized().transposed() * leg.sole
		leg.aim = local * placed - leg.sole * _offset
		if touch or actor.pace < 0.2:
			var side: Vector3 = leg.aim - leg.origin
			var across: float = side.x * side.x + side.z * side.z
			var length: float = leg.thigh + leg.shin - 0.0003
			var available: float = sqrt(maxf(0.01, length * length - across))
			height = minf(height, leg.aim.y + available)
	# If the boot is leaving a descending tread, let the rear foot lift
	# instead of pulling the entire torso down a riser in a single frame.
	height = maxf(height, base - 0.124)
	if _hip_height > 0:
		height = move_toward(_hip_height, height, delta * (2.1 if actor.landing <= 0 else 4.5))
	_hip_height = height
	var pelvis: Vector3 = rig.get_bone_pose_position(_root)
	pelvis.y = lerpf(pelvis.y, height, weight)
	rig.set_bone_pose_position(_root, pelvis)
	for i: int in range(2):
		var leg: Leg = legs[i]
		leg.solve(rig, pelvis.y, weight)
		contacts[i] = world * (rig.get_bone_global_pose(leg.ankle) * _offset)


func _stride(
	actor: SchoolActor, leg: Leg, phase: float, period: float, world: Transform3D
) -> Vector3:
	var magnitude: float = absf(phase)
	var t: float = clampf((magnitude - _stance) / (PI - _stance), 0, 1)
	var outside: float = sin(t * 0.5 * PI)
	var rise: float = outside * outside
	if _grade > 0 and not _stair and _velocity.length_squared() < 0.03:
		rise = 0
		outside = 0
	var slip: float = actor.glide
	# A cubic starts with zero world speed at lift-off. Its velocity
	# matches the returning stroke when crossing the midpoint.
	var reach: float = minf(magnitude, _stance)
	if t > 0:
		var u: float = 1.0 - t
		reach = _stance * u * u * (1 + 2 * t) + (PI - _stance) * t * u * u + 1.12 * t * t * u
	var travel: Vector3 = -_velocity * period * signf(phase) * reach
	if _stair:
		travel = -_stride_axis * signf(phase) * reach
	leg.swing = t
	leg.approach = signf(phase) * _uphill
	var width: float = _width + 0.035 * actor.landing
	width += slip * (0.092 + 0.123 * (1.0 - leg.side * sin(_phase)))
	var foot: Vector3 = world * Vector3(leg.side * width, 0, 0.0 if _stair else _offset.z)
	foot += travel.limit_length(0.248 * _size) * (1.0 - slip)
	leg.lift = rise * actor.pace * (0.136 + 0.057 * actor.pace) * (1.0 - slip)
	if _stair:
		leg.lift *= 0.52
	var rotation: float = -leg.side * (0.078 + 0.33 * slip)
	var toe: float = -actor.pace * (1.0 - slip) * outside * (0.41 + 0.29 * signf(phase))
	if _stair:
		toe *= 0.17
	leg.sole = (
		world.basis.orthonormalized() * Basis(Vector3.UP, rotation) * Basis(Vector3.RIGHT, toe)
	)
	return foot


func _plant(
	paths: SchoolPaths, mask: int, leg: Leg, point: Vector3, world: Transform3D, glide: float
) -> Vector3:
	var at: Vector2 = SchoolPaths.flat(point)
	var region: SceneLayout.Shape = paths.surface(at, mask)
	var step: bool = region and region.treads > 0
	if step and (not _stair or leg.swing <= 0.001):
		var centre: Vector2 = region.tread_centre(at)
		var grip: float = 1.0 - smoothstep(0.001, 0.044, leg.lift)
		at = at.lerp(centre, grip)
		point.x = at.x
		point.z = at.y
	var floor_y: float = region.step_surface(at) if step else paths.height(at, mask)
	if absf(floor_y - world.origin.y) > 0.59 * _size:
		floor_y = world.origin.y
	var lock: bool = leg.locked and leg.lift < 0.011 and glide < 0.11
	if (
		lock
		and SchoolPaths.flat(leg.anchor).distance_squared_to(at) < 0.004
		and absf(leg.anchor.y - floor_y) < 0.09
	):
		point = leg.anchor
	else:
		point.y = floor_y
		leg.anchor = point
	leg.surface = point.y
	if not step and (not region or region.rise != 0) and glide < 0.1:
		var normal: Vector3 = paths.normal(at, mask)
		leg.sole = Basis(Quaternion(Vector3.UP, normal)) * leg.sole
	if step and _stair and leg.swing > 0:
		# Lift before the toe crosses a riser. On the way down the
		# heel remains over the higher stair for a little longer.
		var riser: float = absf(region.rise) / region.treads
		var length: float = 0.113 * _size
		var allowance: float = riser * 0.5 + length * (_grade + absf(leg.sole.z.y))
		var run: float = region.extent.y * 2 / region.treads / region.units
		var margin: float = maxf(0.01, 0.5 - length / run)
		var rise_time: float = clampf(
			sqrt(margin * PI / (_steps * (TAU + _stance - 1.12))), 0.08, 0.36
		)
		var cover: float = smoothstep(0, 0.54, leg.swing)
		if leg.approach > 0:
			var progress: float = clampf(leg.swing / rise_time, 0.0, 1.0)
			cover = lerpf(progress, smoothstep(0, 1, progress), 0.29)
		var deck: float = region.level(at) + region.tread_offset
		var fore: Vector3 = leg.sole.z * length
		var high: float = maxf(
			region.step_surface(at + SchoolPaths.flat(fore)) - fore.y,
			region.step_surface(at - SchoolPaths.flat(fore)) + fore.y
		)
		point.y = maxf(high, deck + allowance * cover)
	elif step and leg.lift > 0:
		var deck: float = region.level(at)
		var touch: float = smoothstep(0, 0.041, leg.lift)
		point.y = lerpf(point.y, deck + absf(region.rise) / region.treads * 0.6, touch)
	point.y += leg.lift * _size
	return point
