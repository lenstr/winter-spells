@tool
class_name TideFigure
extends RefCounted

## Bone indices are looked up once per visitor. Animation never replaces
## a mesh, even when the swimmer slows to greet a player or starts talking.
var model: Skeleton3D
var role: int
var pace: float = 0
var bank: float = 0
var wave: float = 0
var speech: float = 0
## The left hand grips a staff instead of paddling.
var holding: bool = false
var _bones: Dictionary[StringName,int] = {}
var _locks: int = 0
var _kick: float = 0


func _init(index: int, library: String = "pearllake", puppet: String = "") -> void:
	role = index
	holding = role == 3
	if puppet.is_empty():
		puppet = "citizen%d" % role
	model = ArtPack.get_pack(library).make(puppet) as Skeleton3D
	for i: int in range(model.get_bone_count()):
		_bones[model.get_bone_name(i)] = i
	while _bones.has("hair_%d" % _locks):
		_locks += 1


func joint(id: StringName) -> Vector3:
	return model.global_transform * model.get_bone_global_pose(_bones[id]).origin


func _turn(joint: StringName, angles: Vector3) -> void:
	model.set_bone_pose_rotation(
		_bones[joint], Basis.from_euler(angles, EULER_ORDER_XYZ).get_rotation_quaternion()
	)


func _shift(joint: StringName, amount: Vector3) -> void:
	var bone: int = _bones[joint]
	model.set_bone_pose_position(bone, model.get_bone_rest(bone).origin + amount)


func _size(joint: StringName, value: Vector3) -> void:
	var bone: int = _bones[joint]
	model.set_bone_pose_scale(bone, model.get_bone_rest(bone).basis.get_scale() * value)


func animate(t: float, delta: float, speaking: bool, opening: float = 0) -> void:
	speech = lerpf(speech, 1 if speaking else 0, 1.0 - exp(-delta * 6))
	if role >= 4:
		_guard(t, opening)
		return
	var king: bool = role == 3
	var phase: float = t + role * 2.1
	var breath: float = sin(phase * 1.8)
	_kick += delta * pace * 1.66
	var stroke: float = phase * (1.61 if king else 2.16) + _kick
	var lean: float = pace * (0.73 + 0.066 * sin(stroke + 0.81))
	_turn(&"hips", Vector3(-lean, 0, bank))
	_shift(&"hips", Vector3.UP * (0.012 if king else 0.041) * breath)
	_turn(&"chest", Vector3(0.023 * breath, 0.057 * sin(phase * 1.17), 0.025 * cos(phase * 1.81)))
	var nod: float = 0.71 * lean + 0.025 * breath + 0.038 * speech * sin(phase * 4.4)
	_turn(&"head", Vector3(nod, 0.064 * sin(phase * 1.51), 0.048 * sin(phase * 1.33)))
	var blink: float = minf(1, absf(fmod(phase, 3.81) - 1.77) * 12 + 0.044)
	_size(&"eyes", Vector3(1, blink, 1))
	var lip: float = speech * (0.46 + 0.42 * sin(t * 16.1 + sin(t * 6)))
	_shift(&"mouth", Vector3(0, -0.035 * lip, 0.014 * lip))
	for i: int in range(_locks):
		var sway: float = 0.134 * sin(stroke - 0.72 * i) - 0.23 * pace
		_turn("hair_%d" % i, Vector3(sway, 0, 0.103 * sin(phase * 1.77 + 0.34 * i)))
	_tail(king, stroke, breath)
	_arms(phase, stroke)


func _tail(king: bool, stroke: float, breath: float) -> void:
	if king:
		_turn(&"bend", Vector3(0.68, -0.22, 0.167))
		_turn(&"ankle", Vector3(1.05, 0, 0.12))
		_turn(&"fluke", Vector3(0.415 + 0.078 * sin(stroke), -0.07, 0.025 * breath))
		return
	_turn(&"bend", Vector3(-(0.141 + 0.13 * pace) * sin(stroke), 0, 0.154 * sin(stroke + 0.69)))
	_turn(
		&"ankle",
		Vector3(-(0.219 + 0.16 * pace) * sin(stroke - 0.66), 0, 0.237 * sin(stroke - 0.37))
	)
	_turn(
		&"fluke",
		Vector3(
			-(0.329 + 0.15 * pace) * sin(stroke - 1.42), 0.24 * breath, 0.161 * sin(stroke - 0.95)
		)
	)


func _arms(t: float, stroke: float) -> void:
	var pull: float = 0.5 + 0.5 * cos(stroke)
	for i: int in range(2):
		var prefix: String = "arm_%d_" % i
		var side: float = 2 * i - 1
		var lift: float = maxf(speech, wave) if i == 1 else 0.0
		var grips: bool = holding and i == 0
		var beat: float = sin(stroke + side * 1.72)
		var pitch: float = 0.19 + 0.158 * beat + 0.49 * lift + pace * (0.68 * pull - 0.34)
		var angle: float = (
			(0.865 if grips else 0.562)
			+ 0.122 * beat
			+ 0.498 * lift
			+ pace * (0.33 + 0.29 * sin(stroke))
		)
		var shoulder: Vector3 = Vector3(pitch, 0, side * angle)
		var elbow: Vector3 = Vector3(
			1.03 if grips else 0.335 + 1.62 * lift + pace * 0.41 * pull,
			0,
			-lift * 0.33 * sin(t * 8.15)
		)
		_turn(prefix + "shoulder", shoulder)
		_turn(prefix + "elbow", elbow)
		if grips:
			var grip: Basis = (
				Basis.from_euler(shoulder, EULER_ORDER_XYZ)
				* Basis.from_euler(elbow, EULER_ORDER_XYZ)
			)
			var hand: Basis = grip.inverse() * Basis(Vector3.BACK, 0.097)
			model.set_bone_pose_rotation(_bones[prefix + "hand"], hand.get_rotation_quaternion())


func _guard(t: float, opening: float) -> void:
	var side: float = -1 if role == 4 else 1
	var beat: float = t * 1.98 + side * 0.885
	var lift: float = smoothstep(0, 1, opening)
	var bow: float = sin(lift * PI)
	var voice: float = speech * (0.52 + 0.32 * sin(t * 16) + 0.16 * sin(t * 23))
	_shift(&"body", Vector3.UP * 0.067 * sin(beat))
	_turn(&"body", Vector3(0, 0, 0.034 * cos(beat)))
	_turn(
		&"head",
		Vector3(
			0.023 * cos(beat) + 0.245 * bow + voice * 0.071,
			-side * (0.349 + 0.249 * lift) + 0.079 * sin(beat * 0.74),
			side * 0.061 * cos(beat * 1.45)
		)
	)
	_size(&"mouth", Vector3(1 - 0.19 * voice, 0.208 + voice * 0.82, 1))
	var blink: float = clampf(absf(fposmod(t + side * 1.08, 4.18) - 2) * 13, 0.056, 1)
	for i: int in range(2):
		var eye: String = "eye_%d" % i
		var sign_now: float = 2 * i - 1
		_size(eye, Vector3(1, blink, 0.6 + 0.4 * blink))
		_shift(eye, Vector3.BACK * 0.121 * 0.571 * (1 - blink))
		_turn(eye, Vector3(0, 0.27 * sign_now, 0.092 * sign_now))
		_turn("fins_%d" % i, Vector3.UP * sign_now * 0.157 * sin(beat * 1.47))
	_turn(
		&"tail",
		Vector3(0.104 * cos(beat), 0.212 * sin(beat - 1.11), side * 0.106 * sin(beat - 0.645))
	)
	_turn(&"shield", Vector3.UP * side * (0.16 + 0.116 * sin(beat)))
	_turn(&"shoulder", Vector3.LEFT * lift * 0.62)
	_turn(&"grip", Vector3(lift * 0.62, 0, side * (0.815 - 0.783 * lift + 0.018 * cos(beat))))
