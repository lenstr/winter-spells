class_name BeastGait
extends RefCounted

## Four paws and a spine. Each paw follows a path on the ground and the leg
## is solved backwards from it, so a sitting cat, a trot and a landing all
## come from the same few numbers instead of recorded clips.
const TAIL: int = 5

## Height of the whole figure above the hero's own feet.
var lift: float = 0
var strike: int = -1
var sitting: float = 0
var run: float = 0
var phase: float = 0
var legs: Array[Leg] = []
var _rig: Skeleton3D
var _bones: Dictionary[StringName,int] = {}
var _kind: String = ""
var _time: float = 0
var _last: Vector3 = Vector3.INF
var _still: float = 0
var _swim: float = 0
var _air: float = 0
var _move: float = 0
var _high: float = 0.3
var _gaze: Vector2 = Vector2.ZERO
var _turn: float = 0
var _heading: float = INF


class Leg:
	var upper: int
	var lower: int
	var foot: int
	var parent: int
	var hip: Vector3
	var knee: Vector3
	var ankle: Vector3
	## Resting place of the ankle in the model.
	var home: Vector3
	var fold: float
	var length: float
	var down: bool = true
	## Height of a real step above the smooth ramp the hero walks on.
	var step: float = 0


func bind(rig: Skeleton3D, kind: String) -> void:
	_rig = rig
	_kind = kind
	for i: int in range(rig.get_bone_count()):
		_bones[rig.get_bone_name(i)] = i
	var index: int = 0
	while _bones.has("leg_%d_upper" % index):
		var leg: Leg = Leg.new()
		leg.upper = _bones["leg_%d_upper" % index]
		leg.lower = _bones["leg_%d_lower" % index]
		leg.foot = _bones["leg_%d_foot" % index]
		leg.parent = rig.get_bone_parent(leg.upper)
		leg.hip = rig.get_bone_rest(leg.upper).origin
		leg.knee = rig.get_bone_rest(leg.lower).origin
		leg.ankle = rig.get_bone_rest(leg.foot).origin
		leg.home = rig.get_bone_global_rest(leg.foot).origin
		leg.length = leg.knee.length() + leg.ankle.length()
		var reach: Vector3 = leg.knee + leg.ankle
		leg.fold = signf(reach.cross(leg.knee).x)
		legs.append(leg)
		index += 1
	_high = rig.get_bone_global_rest(_bones[&"body"]).origin.y


func _shift(id: StringName, offset: Vector3) -> void:
	var bone: int = _bones[id]
	_rig.set_bone_pose_position(bone, _rig.get_bone_rest(bone).origin + offset)


func _rotate(id: StringName, angles: Vector3) -> void:
	_rig.set_bone_pose_rotation(
		_bones[id], Basis.from_euler(angles, EULER_ORDER_XYZ).get_rotation_quaternion()
	)


func _resize(id: StringName, size: Vector3) -> void:
	_rig.set_bone_pose_scale(_bones[id], size)


static func _frame(along: Vector3, axis: Vector3) -> Basis:
	var side: Vector3 = axis.slide(along).normalized()
	return Basis(side, along, side.cross(along))


## Bend the leg so that its ankle reaches a point of the model.
func plant(leg: Leg, target: Vector3, pitch: float) -> void:
	var body: Transform3D = _rig.get_bone_global_pose(leg.parent)
	var parent: Basis = body.basis.orthonormalized()
	var hip: Vector3 = body * leg.hip
	var span: Vector3 = target - hip
	var a: float = leg.knee.length()
	var b: float = leg.ankle.length()
	var d: float = clampf(span.length(), absf(a - b) * 1.03 + 0.001, (a + b) * 0.998)
	var way: Vector3 = span.normalized()
	var axis: Vector3 = Vector3.RIGHT.slide(way).normalized()
	var bend: float = acos(clampf((a * a + d * d - b * b) / (2 * a * d), -1, 1))
	var thigh: Vector3 = way.rotated(axis, bend * leg.fold)
	var shin: Vector3 = (way * d - thigh * a).normalized()
	var first: Basis = _frame(thigh, axis) * _frame(leg.knee.normalized(), Vector3.RIGHT).inverse()
	var second: Basis = _frame(shin, axis) * _frame(leg.ankle.normalized(), Vector3.RIGHT).inverse()
	_rig.set_bone_pose_rotation(leg.upper, (parent.inverse() * first).get_rotation_quaternion())
	_rig.set_bone_pose_rotation(leg.lower, (first.inverse() * second).get_rotation_quaternion())
	var sole: Basis = Basis(Vector3.RIGHT, pitch)
	_rig.set_bone_pose_rotation(leg.foot, (second.inverse() * sole).get_rotation_quaternion())


## Common clocks, measured from the distance the hero has really covered.
func _measure(actor: SchoolActor, delta: float, stride: float, quickest: float) -> void:
	_time += delta
	strike = -1
	var at: Vector3 = actor.global_position if actor.is_inside_tree() else actor.position
	var travel: float = 0
	if _last.is_finite():
		travel = SchoolPaths.flat(at - _last).length()
	_last = at
	if travel > 0.9:
		travel = 0
	var soft: float = 1 - exp(-delta * 9)
	_swim = lerpf(_swim, actor.swimming, soft)
	run = lerpf(run, smoothstep(0.42, 0.86, actor.pace), soft)
	_move = lerpf(_move, smoothstep(0.02, 0.16, actor.pace) * (1 - _swim), soft)
	_air = lerpf(_air, 1.0 if actor.jump > 0 else 0.0, 1 - exp(-delta * 16))
	var turns: float = minf(travel / stride, quickest * delta)
	phase += lerpf(turns, delta * (1.1 + 0.9 * actor.pace), _swim)
	if actor.pace > 0.05 or _swim > 0.1 or _air > 0.1 or actor.spell > 0:
		_still = 0
	_still += delta
	var facing: float = actor.rotation.y
	if _heading == INF or delta <= 0:
		_heading = facing
	var rate: float = angle_difference(_heading, facing) / maxf(delta, 0.001) if delta > 0 else 0.0
	_heading = facing
	_turn = lerpf(_turn, clampf(rate * 0.09, -0.42, 0.42), 1 - exp(-delta * 6))


func advance(actor: SchoolActor, delta: float, submerged: bool) -> void:
	var small: bool = _kind == "mouse"
	var reach: float = legs[0].length
	_measure(actor, delta, reach * lerpf(2.5, 5.2, run), 7.2 if small else 4.4)
	var rest: float = smoothstep(2.6, 3.5, _still)
	sitting = lerpf(sitting, rest, 1 - exp(-delta * 5.5))
	lift = lerpf(lift, 0.62 * _swim if submerged else 0.0, 1 - exp(-delta * 7))
	_spine(actor, small)
	_paws(actor, small)
	_tail(actor)
	_head(actor, delta)


func _spine(actor: SchoolActor, small: bool) -> void:
	var cycle: float = phase * TAU
	var breath: float = sin(_time * (5.2 if small else 2.4))
	var bound: float = run * _move
	var bob: float = 0.011 * absf(sin(cycle)) * _move * (1 - run) + 0.055 * bound * sin(cycle + 2.2)
	bob += 0.03 * _swim * sin(_time * 3.1) - 0.3 * actor.landing
	bob += 0.006 * breath * (1 - _move)
	var pitch: float = 0.075 * bound * sin(cycle + 0.7)
	# A leap points up, then the front paws look for the ground.
	pitch += _air * lerpf(0.42, -0.42, actor.jump) + 0.13 * _swim - 0.11 * actor.landing
	var sit: float = sitting * (0.62 if small else 0.52)
	pitch += sit
	var sway: float = 0.045 * sin(cycle) * _move * (1 - run)
	var down: float = -sit * (0.09 if small else 0.27)
	_shift(&"body", Vector3(0, (bob + down) * _high, sit * 0.05 * _high))
	_rotate(&"body", Vector3(pitch, 0, sway + _turn * 0.35 * _move))
	var arch: float = 0.24 * bound * cos(cycle + 0.4) + 0.2 * _air * (0.5 - actor.jump)
	var hunch: float = sitting * (0.5 if small else 0.12)
	_rotate(&"hips", Vector3(arch + hunch * 0.6, -_turn * 0.5 - sway, 0))
	_rotate(&"chest", Vector3(-arch * 0.8 - hunch * 0.55, _turn * 0.6 + sway, 0))
	_resize(&"chest", Vector3.ONE * (1 + 0.012 * breath))


## Trot keeps diagonal pairs, a gallop gathers the front and hind paws.
func _paws(actor: SchoolActor, small: bool) -> void:
	var trot: Array[float] = [0.0, 0.5, 0.5, 0.0]
	var gallop: Array[float] = [0.0, 0.13, 0.52, -0.35]
	var duty: float = lerpf(0.58, 0.36, run)
	for i: int in range(4):
		var leg: Leg = legs[i]
		var front: bool = i < 2
		var u: float = fposmod(phase + lerpf(trot[i], gallop[i], run), 1)
		var amount: float = leg.length * lerpf(0.36, 0.66, run) * _move
		var along: float = 0
		var up: float = 0
		var curl: float = 0
		var grounded: bool = u < duty
		if grounded:
			along = lerpf(-amount, amount, u / duty)
		else:
			var v: float = (u - duty) / (1 - duty)
			along = lerpf(amount, -amount, smoothstep(0, 1, v))
			up = sin(PI * v) * leg.length * lerpf(0.2, 0.34, run) * _move
			curl = sin(PI * minf(1, v * 1.25)) * lerpf(0.55, 1.05, run) * _move
		if grounded and not leg.down and _move > 0.4 and _air < 0.2 and front:
			strike = i
		leg.down = grounded
		var goal: Vector3 = leg.home + Vector3(0, up + leg.step, along)
		if _air > 0.001:
			var ahead: float = (
				lerpf(-0.3, -0.62, actor.jump) if front else lerpf(0.62, -0.2, actor.jump)
			)
			var tuck: float = 0.38 + 0.26 * sin(PI * actor.jump)
			if front and actor.jump > 0.6:
				tuck *= 1 - 0.5 * smoothstep(0.6, 1, actor.jump)
			var leap: Vector3 = leg.home + Vector3(0, tuck, ahead) * leg.length
			goal = goal.lerp(leap, _air)
			curl = lerpf(curl, 0.7 if front else 0.95, _air)
		if _swim > 0.001:
			var stroke: float = (phase + trot[i]) * TAU
			var paddle: Vector3 = (
				Vector3(0, 0.3 + 0.2 * sin(stroke), -0.36 * cos(stroke)) * leg.length
			)
			if not front:
				paddle.z += 0.16 * leg.length
			goal = goal.lerp(leg.home + paddle, _swim)
			curl = lerpf(curl, 0.45 + 0.4 * cos(stroke), _swim)
		if sitting > 0.001:
			if small and front:
				# A mouse sits up and folds its hands under the chin.
				var rub: float = (
					0.05 * sin(_time * 11 + i) * smoothstep(0.55, 0.9, sin(_time * 0.7))
				)
				var hands: Vector3 = (
					Vector3(-0.38 * signf(leg.home.x), 1.05 + rub, -0.18) * leg.length
				)
				goal = goal.lerp(leg.home + hands, sitting)
				curl = lerpf(curl, 1.1, sitting)
			elif not front:
				goal += Vector3(0.12 * signf(leg.home.x), 0, -0.24) * leg.length * sitting
		plant(leg, goal, -curl)


func _tail(actor: SchoolActor) -> void:
	var stream: float = maxf(run * _move, 0.85 * _swim)
	for i: int in range(TAIL):
		var lag: float = i * 0.72
		var yaw: float = 0
		var pitch: float = 0
		match _kind:
			"dog":
				# Happier still when the wizard stops to look around.
				var glad: float = lerpf(1.0, 0.45, stream)
				yaw = 0.24 * glad * sin(_time * lerpf(9.5, 6.0, sitting) - lag * 0.6)
				pitch = (0.3 if i == 0 else 0.1) * stream
			"cat":
				yaw = 0.13 * sin(_time * 1.7 - lag) * (1 - 0.5 * stream)
				pitch = 0.07 * sin(_time * 1.1 - lag) + (0.62 if i == 0 else -0.06) * stream
				pitch += (0.75 if i == 0 else -0.22) * sitting
			"fox":
				yaw = 0.1 * sin(_time * 1.9 - lag) + 0.09 * sin(phase * TAU - lag) * stream
				pitch = 0.05 * sin(_time * 1.4 - lag) + 0.07 * stream * sin(phase * TAU - lag)
				yaw += 0.34 * sitting
				pitch += (0.16 if i == 0 else -0.03) * sitting
			_:
				yaw = 0.17 * sin(_time * 2.6 - lag) + 0.12 * sin(phase * TAU - lag) * _move
				pitch = 0.08 * sin(_time * 1.9 - lag) - 0.12 * stream
				if i == 0:
					pitch -= 0.6 * sitting
		yaw -= _turn * 0.42
		pitch -= 0.13 * _air * (1 - 2 * actor.jump)
		_rotate("tail_%d" % i, Vector3(pitch, yaw, 0))


func _head(actor: SchoolActor, delta: float) -> void:
	var idle: float = 1 - _move
	var slow: float = sin(_time * 0.53) + 0.6 * sin(_time * 0.91 + 1)
	var yaw: float = 0.34 * idle * smoothstep(0.35, 1.2, absf(slow)) * signf(slow) + _turn * 0.8
	var pitch: float = -0.05 * run * _move + 0.04 * sin(_time * 1.3) * idle
	# The gaze stays level while the spine pumps and the hips sit down.
	var spine: Vector3 = _rig.get_bone_global_pose(_bones[&"chest"]).basis.get_euler()
	pitch -= spine.x * 0.92
	if actor.target.is_finite() and actor.is_inside_tree():
		var local: Vector3 = actor.to_local(actor.target) - Vector3.UP * (_high * 1.5 + lift)
		yaw = clampf(atan2(-local.x, -local.z), -1.1, 1.1)
		pitch += clampf(atan2(local.y, SchoolPaths.flat(local).length()), -0.5, 0.75)
	_gaze = _gaze.lerp(Vector2(pitch, yaw), 1 - exp(-delta * 12))
	var tilt: float = 0.17 * sitting * smoothstep(0.75, 0.95, sin(_time * 0.43 + 2))
	_rotate(&"neck", Vector3(_gaze.x * 0.45, _gaze.y * 0.4, 0))
	_rotate(&"head", Vector3(_gaze.x * 0.55, _gaze.y * 0.6, tilt))
	var blink: float = minf(1.0, absf(fmod(_time + 0.7, 3.7) - 2.4) * 13.0 + 0.05)
	_resize(&"eyes", Vector3(1, blink, 1))
	for i: int in range(2):
		var side: float = i * 2 - 1
		var flick: float = pow(maxf(0, sin(_time * (1.7 + 0.45 * i) + i)), 26)
		var back: float = 0.42 * run * _move + 0.3 * _swim
		if _bones.has("ear_%d" % i):
			if _kind == "dog":
				var flop: float = 0.16 * sin(phase * TAU + 0.8 * i) * _move
				_rotate(
					"ear_%d" % i, Vector3(0.12 * flop, 0, side * (absf(flop) * 1.6 + 0.2 * _air))
				)
			else:
				_rotate("ear_%d" % i, Vector3(back, -side * 0.45 * flick, side * 0.17 * flick))
		var wind: float = -(0.5 * run * _move + 0.45 * _swim) - 0.05 * sin(_time * 2.3 + i)
		wind -= spine.x * (1 - 0.6 * run)
		_rotate(
			"scarf_%d" % i,
			Vector3(wind + 0.12 * run * sin(_time * 13 + i), 0, 0.05 * side * sin(_time * 2))
		)
