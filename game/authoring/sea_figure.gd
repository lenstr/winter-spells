@tool
class_name SeaFigure
extends TideFigure

## Swimming gaits for everybody who has no human shoulders. Joint names are
## shared with tools/art/villagers.ts, and a missing joint is simply skipped.
enum Kind {
	MERFOLK,
	OCTOPUS,
	HERMIT,
	ANGLER,
	TURTLE,
	SEAHORSE,
	FISH,
	PUFFER,
	PERIWINKLE,
	RAY,
	ANEMONE,
}

var kind: Kind
## An anemone closes and a puffer inflates as this grows to one.
var startled: float = 0
## The borrowed shell travels with the joint on a hermit crab's back.
var _burden: Node3D
var _burden_pose: Transform3D


func _init(
	species: Kind, puppet: String, variety: int = 0, library: String = "village"
) -> void:
	super(variety % 3, library, puppet)
	kind = species


func wear(shell: Node3D, pose: Transform3D) -> void:
	if _burden:
		_burden.hide()
		_burden.queue_free()
	_burden = shell
	_burden_pose = pose
	if shell:
		model.add_child(shell)


func has(joint: StringName) -> bool:
	return _bones.has(joint)


func _bend(joint: StringName, axis: Vector3, angle: float) -> void:
	if _bones.has(joint):
		model.set_bone_pose_rotation(_bones[joint], Quaternion(axis, angle))


func _swivel(joint: StringName, angles: Vector3) -> void:
	if _bones.has(joint):
		_turn(joint, angles)


func animate(t: float, delta: float, speaking: bool, opening: float = 0) -> void:
	if kind == Kind.MERFOLK:
		super.animate(t, delta, speaking, opening)
		return
	speech = lerpf(speech, 1 if speaking else 0, 1.0 - exp(-delta * 6))
	var phase: float = t + role * 2.1
	_kick += delta * pace * 2.2
	match kind:
		Kind.OCTOPUS:
			_octopus(phase)
		Kind.HERMIT:
			_hermit(phase)
		Kind.ANGLER:
			_angler(phase)
		Kind.TURTLE:
			_turtle(phase)
		Kind.SEAHORSE:
			_seahorse(phase)
		Kind.FISH, Kind.PUFFER:
			_fish(phase)
		Kind.PERIWINKLE:
			_periwinkle(phase)
		Kind.RAY:
			_ray(phase)
		Kind.ANEMONE:
			_anemone(phase)
	_face(phase)
	if _burden:
		var back: Transform3D = model.get_bone_global_pose(_bones[&"back"])
		_burden.transform = back * _burden_pose


func _face(t: float) -> void:
	var blink: float = clampf(absf(fposmod(t, 4.3) - 2.1) * 12.0, 0.06, 1)
	for eye: StringName in [&"eye_0", &"eye_1"]:
		if _bones.has(eye):
			_size(eye, Vector3(1, blink, 1))
	if _bones.has(&"mouth") and kind != Kind.ANGLER:
		var chatter: float = speech * (0.5 + 0.5 * sin(t * 15.0 + sin(t * 6.4)))
		_size(&"mouth", Vector3(1 - 0.14 * chatter, 0.72 + 0.62 * chatter, 1))


func _octopus(t: float) -> void:
	_shift(&"hips", Vector3.UP * 0.05 * sin(t * 1.7))
	_turn(&"hips", Vector3(-0.16 * pace, 0, 0.03 * sin(t * 1.1)))
	var nod: float = 0.03 * sin(t * 1.9) + speech * 0.05 * sin(t * 5.2)
	_turn(&"head", Vector3(nod, 0.09 * sin(t * 0.7), 0.05 * sin(t * 1.3)))
	for i: int in range(8):
		var angle: float = (i + 0.5) / 8.0 * TAU
		# A positive turn around this tangent raises the arm outwards.
		var across: Vector3 = Vector3(cos(angle), 0, -sin(angle))
		var roll: float = t * 1.8 + i * 1.72 + _kick
		var front: bool = i == 0 or i == 7
		var hail: float = wave if i == 7 else 0.55 * speech if front else 0.0
		var lift: float = 0.07 + 0.1 * sin(roll) + 0.34 * pace * sin(roll) + 0.62 * hail
		_bend("arm_%d_a" % i, across, lift)
		_bend("arm_%d_b" % i, across, 0.16 * sin(roll - 0.8) + 0.85 * hail)
		var tip: float = 0.3 * sin(roll - 1.7) + hail * (0.5 + 0.42 * sin(t * 8.4))
		_bend("arm_%d_c" % i, across, tip)


func _hermit(t: float) -> void:
	var trot: float = t * 9.0
	_shift(&"body", Vector3.UP * (0.012 * sin(t * 2.2) + 0.026 * pace * absf(sin(trot))))
	_turn(&"body", Vector3(0, 0.05 * sin(t * 0.9), 0.05 * pace * sin(trot)))
	_turn(&"head", Vector3(0.05 * sin(t * 1.8), 0.13 * sin(t * 0.83), 0))
	for i: int in range(2):
		var side: float = 2 * i - 1
		var hail: float = wave if i == 1 else 0.35 * speech
		var idle: float = 0.11 * sin(t * 1.5 + i * 2.0)
		_turn("claw_%d" % i, Vector3(0.95 * hail + idle, side * 0.12 * sin(t * 1.1), 0))
		_turn("fist_%d" % i, Vector3(0.5 * hail + 0.1 * sin(t * 1.9 + i), 0, 0))
		var snap: float = maxf(0, sin(t * (8.0 if hail > 0.3 else 1.3) + i * 1.7))
		_turn("pinch_%d" % i, Vector3(0, -side * 0.34 * snap, 0))
	for i: int in range(6):
		var side: float = -1.0 if i < 3 else 1.0
		var gait: float = sin(trot + (i % 3) * 2.09 + (0.0 if i < 3 else PI))
		_turn("leg_%d" % i, Vector3(0.34 * pace * gait, 0, side * 0.16 * pace * maxf(0, gait)))


func _angler(t: float) -> void:
	_shift(&"body", Vector3.UP * 0.055 * sin(t * 1.4))
	_turn(&"body", Vector3(0.04 * sin(t * 1.1), 0.07 * sin(t * 1.6 + _kick), 0.04 * sin(t * 1.3)))
	var chatter: float = speech * (0.5 + 0.5 * sin(t * 14.0 + sin(t * 5.7)))
	_turn(&"mouth", Vector3(-0.05 - 0.2 * chatter - 0.03 * sin(t * 1.9), 0, 0))
	_turn(&"tail", Vector3(0, 0.36 * sin(t * 2.4 + _kick), 0))
	_turn(&"rod", Vector3(0.09 * sin(t * 1.5) - 0.1 * wave, 0, 0.1 * sin(t * 1.15)))
	_turn(&"lamp", Vector3(0.24 * sin(t * 1.5 - 0.7), 0, 0.26 * sin(t * 1.15 - 0.6)))
	for i: int in range(2):
		var side: float = 2 * i - 1
		var flap: float = 0.2 * sin(t * 3.4) + 0.75 * (wave if i == 1 else 0.0) * sin(t * 9.0)
		_turn("fins_%d" % i, Vector3(0, side * 0.2 * sin(t * 2.6), side * flap))


func _turtle(t: float) -> void:
	var stroke: float = t * (1.25 + 0.9 * pace)
	_shift(&"body", Vector3.UP * 0.06 * sin(stroke - 0.7))
	_turn(&"body", Vector3(0.05 * sin(stroke), 0, bank + 0.02 * sin(t * 0.9)))
	_turn(&"neck", Vector3(0.09 * sin(t * 0.9), 0.12 * sin(t * 0.63), 0))
	_turn(&"head", Vector3(0.05 * sin(t * 1.3) + 0.05 * speech * sin(t * 5), 0.08 * sin(t * 0.8), 0))
	for i: int in range(4):
		var side: float = 1.0 if i % 2 else -1.0
		var front: bool = i < 2
		var beat: float = sin(stroke + (0.0 if front else 1.8))
		var swing: float = (0.24 + 0.3 * pace) * beat * (1.0 if front else 0.5)
		if i == 1:
			swing += wave * (0.62 + 0.32 * sin(t * 7.6))
		_turn("flipper_%d" % i, Vector3(0.1 * beat, side * 0.16 * cos(stroke), side * swing))
	_turn(&"tail", Vector3(0, 0.25 * sin(t * 1.9), 0))


func _seahorse(t: float) -> void:
	_shift(&"body", Vector3.UP * 0.035 * sin(t * 2.6))
	_turn(&"body", Vector3(-0.2 * pace + 0.05 * sin(t * 1.7), 0.1 * sin(t * 1.1), 0.07 * sin(t * 2.0)))
	_turn(&"head", Vector3(0.16 * pace + 0.06 * sin(t * 2.3), 0.2 * wave * sin(t * 6), 0))
	_turn(&"tail", Vector3(0.1 * sin(t * 2.1) - 0.24 * pace, 0, 0.05 * sin(t * 1.4)))
	_turn(&"curl", Vector3(0.22 * sin(t * 2.1 - 0.9), 0, 0))
	_turn(&"fan", Vector3(0, 0.42 * sin(t * 19.0), 0))
	for i: int in range(2):
		_turn("ear_%d" % i, Vector3(0, (2 * i - 1) * 0.34 * sin(t * 13.0 + i), 0))


func _fish(t: float) -> void:
	var beat: float = t * (5.6 + 3.0 * pace)
	var puffed: float = startled if kind == Kind.PUFFER else 0.0
	_size(&"body", Vector3.ONE * (1 + 0.42 * puffed))
	_turn(&"body", Vector3(0.04 * sin(t * 1.4), 0.11 * sin(beat), 0.05 * sin(t * 1.9)))
	_turn(&"tail", Vector3(0, 0.55 * sin(beat - 0.9), 0))
	for i: int in range(2):
		var side: float = 2 * i - 1
		var flap: float = (0.32 + 0.4 * puffed) * sin(t * (8.0 + 9.0 * puffed) + i * 1.1)
		_turn("fins_%d" % i, Vector3(0, side * 0.3 * flap, side * flap))


func _periwinkle(t: float) -> void:
	_turn(&"body", Vector3(0, 0, 0.035 * sin(t * 0.9)))
	_turn(&"head", Vector3(0.12 * sin(t * 0.7), 0.3 * sin(t * 0.43), 0))


func _ray(t: float) -> void:
	var beat: float = t * 1.15
	_shift(&"body", Vector3.UP * -0.09 * sin(beat))
	_turn(&"body", Vector3(0.05 * cos(beat), 0, bank))
	for i: int in range(2):
		var side: float = 2 * i - 1
		_turn("wing_%d" % i, Vector3(0, 0, side * (0.12 + 0.36 * sin(beat))))
		_turn("tip_%d" % i, Vector3(0, 0, side * 0.5 * sin(beat - 0.85)))
	_turn(&"tail", Vector3(0.1 * sin(beat - 1.2), 0.16 * sin(t * 0.7), 0))


func _anemone(t: float) -> void:
	var fold: float = smoothstep(0, 1, startled)
	_size(&"body", Vector3(1 - 0.1 * fold, 1 - 0.28 * fold, 1 - 0.1 * fold))
	for row: int in range(2):
		var count: int = 7 if row else 11
		for i: int in range(count):
			var angle: float = (i + row * 0.5) / count * TAU
			# Petals stand along (sin, 0, cos), so this axis folds them in.
			var across: Vector3 = Vector3(cos(angle), 0, -sin(angle))
			var sway: float = 0.15 * sin(t * 1.5 + i * 1.9 + row) * (1 - fold)
			_bend("petal_%d_%d" % [row, i], across, sway - fold * (0.55 if row else 1.0))
