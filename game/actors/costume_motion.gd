class_name CostumeMotion
extends RefCounted

## All phases belong to one pupil. Toggling a menu freezes the fabric
## with that pupil. The second viewport copies the same parameters.
var waves: Vector4
var response: Vector3
var _speed: Vector3
var _clock: float = 0
var _last_yaw: float = INF
var _wind: float = 0


func bind(rig: Skeleton3D, material: ShaderMaterial) -> void:
	var bones: Vector4 = Vector4(
		rig.find_bone(&"cape"),
		rig.find_bone(&"head"),
		rig.find_bone(&"scarf_0"),
		rig.find_bone(&"scarf_1")
	)
	material.set_shader_parameter("fabric_joints", bones)
	apply(material)


func apply(material: ShaderMaterial) -> void:
	material.set_shader_parameter("fabric_waves", waves)
	material.set_shader_parameter("fabric_response", response)


func advance(actor: SchoolActor, delta: float, walk: float, tuck: float) -> void:
	var yaw: float = actor.rotation.y
	var turn: float = 0
	if is_finite(_last_yaw) and delta > 0.00001:
		turn = clampf(angle_difference(_last_yaw, yaw) / delta, -5.7, 5.7)
	_last_yaw = yaw
	var airborne: float = lerpf(0.62 * tuck, 0.34 + actor.pace, actor.riding)
	var motion: float = actor.pace * (1.0 - 0.64 * actor.swimming)
	var draft: float = 0.16 + 0.061 * sin(actor.time * 1.438)
	var weight: float = minf(1, draft + 0.76 * motion + airborne * 0.91)
	_wind = lerpf(_wind, weight, 1 - exp(-delta * 11))
	_clock = fposmod(_clock + delta * (2.76 + 4.8 * motion + 8.45 * airborne), TAU * 100)
	waves = Vector4(
		_clock + walk * 0.54,
		_clock * 1.28,
		_clock * 0.86 + 1.23 + motion * sin(2 * actor.phase - 0.51),
		_wind
	)
	var height: float = 1 - 2 * actor.jump
	var cape: float = (
		-0.09 * motion - 0.19 * actor.riding + 0.19 * actor.landing - 0.18 * actor.seated
	)
	cape += (0.13 * height - 0.05) * tuck
	var scarf: float = -motion * 0.47 - actor.riding * (0.65 + 0.26 * actor.pace)
	scarf += (0.61 * height - 0.19) * tuck - 0.09 * actor.landing
	var swing: float = turn * 0.042 - actor.bank * 0.13
	_follow(Vector3(cape, scarf, swing), delta)
	apply(actor.coat)


func _follow(target: Vector3, delta: float) -> void:
	# Closed form of a critically damped spring. Changes of frame rate
	# cannot accumulate energy on a fast turn or a hard landing.
	var frequency: float = 18
	var settle: float = exp(-frequency * delta)
	var distance: Vector3 = response - target
	var rate: Vector3 = _speed + distance * frequency
	response = target + (distance + rate * delta) * settle
	_speed = (_speed - rate * frequency * delta) * settle
