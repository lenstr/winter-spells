class_name BirdGait
extends BeastGait

## The eagle walks with dignity and takes wing as soon as the hero hurries.
## During free flight even a hovering bird has to keep beating its wings.
const CRUISE: float = 0.82
var flight: float = 0
var beat: float = 0
var _open: float = 0


func advance(actor: SchoolActor, delta: float, submerged: bool) -> void:
	_measure(actor, delta, legs[0].length * 2.3, 3.4)
	var wish: float = 1.0 if actor.pace > 0.6 or actor.jump > 0 or actor.swimming > 0.2 else 0.0
	if actor.guise.soaring:
		wish = 1
	# Hold the altitude through a short stop, so a corner is not a landing.
	if wish == 0 and flight > 0.5 and _still < 0.28:
		wish = 1
	flight = lerpf(flight, wish, 1 - exp(-delta * (6.5 if wish > flight else 4.2)))
	if absf(flight - wish) < 0.002:
		flight = wish
	_open = smoothstep(0.06, 0.42, flight)
	var hover: float = CRUISE - 0.35 * _air
	if submerged:
		hover = 0.55 * _swim
	lift = hover * smoothstep(0.1, 1, flight)
	var gliding: float = smoothstep(0.25, 0.8, sin(_time * 0.83)) * run
	var power: float = (1 - 0.78 * gliding) * (1.15 - 0.3 * run)
	beat += delta * TAU * lerpf(2.9, 2.2, run) * (0.55 if submerged else 1.0)
	_body(actor, power)
	_legs(actor)
	_wings(actor, power)
	_look(actor, delta)


func _body(actor: SchoolActor, power: float) -> void:
	var step: float = sin(phase * TAU) * _move * (1 - flight)
	var breath: float = sin(_time * 2.2)
	var heave: float = -0.045 * sin(beat - 0.5) * power * flight
	var sink: float = -0.24 * actor.landing * _high * (1 - flight)
	_shift(&"body", Vector3(0.012 * step, heave + sink + 0.004 * breath, 0))
	var pitch: float = -flight * lerpf(0.42, 0.82, run) + 0.05 * absf(step)
	pitch += _air * lerpf(0.3, -0.25, actor.jump)
	_rotate(&"body", Vector3(pitch, 0.07 * step, 0.09 * step + _turn * 0.9 * flight))
	var fan: float = lerpf(1.0, 1.65, flight * (1 - 0.45 * run) + _air * 0.3)
	_resize(&"tail_0", Vector3(fan, 1, 1))
	_rotate(
		&"tail_0",
		Vector3(0.2 * flight + 0.07 * sin(beat - 1.2) * flight + 0.03 * breath, _turn * 0.5, 0)
	)


func _legs(actor: SchoolActor) -> void:
	var body: Transform3D = _rig.get_bone_global_pose(_bones[&"body"])
	var rest: Transform3D = _rig.get_bone_global_rest(_bones[&"body"])
	for i: int in range(2):
		var leg: Leg = legs[i]
		var u: float = fposmod(phase + 0.5 * i, 1)
		var amount: float = leg.length * 0.42 * _move
		var along: float = lerpf(-amount, amount, u / 0.6)
		var up: float = 0
		var curl: float = 0
		if u >= 0.6:
			var v: float = (u - 0.6) / 0.4
			along = lerpf(amount, -amount, smoothstep(0, 1, v))
			up = sin(PI * v) * leg.length * 0.3 * _move
			curl = 0.7 * sin(PI * v) * _move
		if u < 0.6 and not leg.down and _move > 0.4 and flight < 0.3:
			strike = i
		leg.down = u < 0.6
		var ground: Vector3 = leg.home + Vector3(0, up + leg.step, along)
		# Folded under the tail in the air, reaching out before a landing.
		var reach: float = _air * smoothstep(0.62, 0.95, actor.jump)
		var tucked: Vector3 = Vector3(leg.home.x, 0.225, lerpf(0.115, -0.06, reach))
		var air: Vector3 = body * (rest.affine_inverse() * tucked)
		plant(
			leg,
			ground.lerp(air, smoothstep(0.1, 0.8, flight)),
			-lerpf(curl, 1.25 - 1.1 * reach, flight)
		)


func _wings(actor: SchoolActor, power: float) -> void:
	var level: float = -_rig.get_bone_global_pose(_bones[&"body"]).basis.get_euler().x
	var stroke: float = sin(beat) * power
	for i: int in range(2):
		var side: float = i * 2 - 1
		var shut: float = 1 - smoothstep(0.0, 0.55, _open)
		_resize("fold_%d" % i, Vector3.ONE * maxf(0.001, shut))
		_rotate(
			"fold_%d" % i,
			Vector3(0, side * 0.05 * _open, side * 0.4 * _open + side * 0.02 * sin(_time * 2.2))
		)
		var grown: float = maxf(0.001, _open)
		_resize(
			"wing_%d_arm" % i,
			(
				Vector3(grown, lerpf(0.4, 1, grown), lerpf(0.55, 1, grown))
				if _open > 0.001
				else Vector3.ONE * 0.001
			)
		)
		var raise: float = 0.13 + 0.62 * stroke + 0.6 * (1 - _open)
		var sweep: float = side * (0.12 * run + 0.55 * (1 - _open) - 0.12 * cos(beat) * power)
		_rotate("wing_%d_arm" % i, Vector3(level + 0.16 * cos(beat) * power, -sweep, side * raise))
		var fore: float = 0.42 * sin(beat - 0.75) * power - 0.04
		_rotate("wing_%d_fore" % i, Vector3(0, -side * 0.1 * run, side * fore))
		var tip: float = 0.5 * sin(beat - 1.45) * power + 0.1 + 0.1 * run
		_rotate(
			"wing_%d_hand" % i, Vector3(0, -side * 0.2 * maxf(0, cos(beat)) * power, side * tip)
		)
	# One short shrug of the wings when the eagle has stood still for a while.
	if _still > 5 and flight == 0:
		var shrug: float = pow(maxf(0, sin(_time * 0.8)), 40)
		for i: int in range(2):
			_rotate("fold_%d" % i, Vector3(0, 0, (i * 2 - 1) * 0.28 * shrug))


func _look(actor: SchoolActor, delta: float) -> void:
	# A bird turns its head in quick steps, then holds the picture still.
	var glance: float = _time * 0.62
	var hold: float = floorf(glance)
	var next: float = lerpf(
		sin(hold * 12.99), sin((hold + 1) * 12.99), smoothstep(0.86, 1.0, glance - hold)
	)
	var yaw: float = next * 0.75 * (1 - _move) * (1 - flight) + _turn * 0.6
	var level: float = -_rig.get_bone_global_pose(_bones[&"body"]).basis.get_euler().x
	var pitch: float = level - 0.05 * run
	if actor.target.is_finite() and actor.is_inside_tree():
		var local: Vector3 = actor.to_local(actor.target) - Vector3.UP * (0.65 + lift)
		yaw = clampf(atan2(-local.x, -local.z), -1.2, 1.2)
		pitch += clampf(atan2(local.y, SchoolPaths.flat(local).length()), -0.5, 0.75)
	_gaze = _gaze.lerp(Vector2(pitch, yaw), 1 - exp(-delta * 14))
	var nod: float = 0.02 * sin(phase * TAU * 2) * _move * (1 - flight)
	_shift(&"head", Vector3(0, 0, nod - 0.018 * flight))
	_rotate(&"neck", Vector3(_gaze.x * 0.5, _gaze.y * 0.45, 0))
	_rotate(&"head", Vector3(_gaze.x * 0.5, _gaze.y * 0.55, 0.12 * next * (1 - flight)))
	var blink: float = minf(1.0, absf(fmod(_time + 0.4, 4.6) - 2.4) * 15.0 + 0.05)
	_resize(&"eyes", Vector3(1, blink, 1))
	for i: int in range(2):
		var wind: float = level * 0.9 - 0.95 * flight - 0.1 * sin(_time * 11 + i) * flight
		_rotate("scarf_%d" % i, Vector3(wind - 0.04 * sin(_time * 2.1 + i), 0, 0))
