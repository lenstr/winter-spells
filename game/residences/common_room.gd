class_name CommonRoom
extends RefCounted

## Each animated family uses a single draw call per surface, including the
## nineteen flames of the fireplace and the fish behind all six portholes.
const WINGS: Array[Color] = [Color("ffd56c"), Color("68ffd1"), Color("ff8ad1"), Color("c0fd77")]
var hearth: WorldAnchor
var fire: MultiMesh
var flame_light: OmniLight3D
var decor: WorldPiece
var focus: WorldAnchor
var apparition: WorldPiece
var sparks: Glints
var butterflies: MultiMeshInstance3D
var bubbles: MultiMesh
var fish: MultiMesh
var rims: Array[WorldAnchor] = []
var house: String
var _history: Array[Vector3] = []


func _init(suite: Campus, id: String) -> void:
	house = id
	var pack: ArtPack = ArtPack.get_pack("lounge_" + id)
	sparks = Glints.new()
	sparks.setup(512, 1.3, 0.42)
	suite.add_child(sparks)
	for marker: WorldAnchor in suite.anchors:
		match marker.key:
			"fire":
				hearth = marker
				flame_light = marker.get_node_or_null("../Firelight")
				fire = pack.batch("flame", 19, marker).multimesh
			"porthole":
				rims.append(marker)
			"faculty_spell":
				focus = marker
				decor = marker.get_parent() as WorldPiece
				apparition = decor.get_node_or_null("Apparition")
	if id == "grove" and focus:
		butterflies = pack.batch("butterfly", 36, focus)
	elif id == "tide":
		fish = pack.batch("shoal", rims.size() * 4, suite).multimesh
		bubbles = pack.batch("bubbles", rims.size() * 11 + 72, suite).multimesh


func animate(time: float, spell: float) -> void:
	sparks.begin()
	if hearth:
		_embers(time)
	if decor:
		var progress: float = 6 - spell
		var amount: float = smoothstep(0, 0.5, spell) * smoothstep(0, 0.52, progress)
		decor.magic = amount
		decor.phase = progress - time if spell > 0 else 0
		if apparition:
			apparition.visible = spell > 0
			apparition.phase = progress
		match house:
			"wing":
				_trail(decor, time, amount, Color("ffbe4a"))
			"grove":
				_garden(time, progress)
			"star":
				_trail(apparition, time, amount, Color("c4d5ff"))
			"tide":
				_portholes(time, amount)
	sparks.end()


func _embers(time: float) -> void:
	var local: Transform3D = sparks.global_transform.affine_inverse() * hearth.global_transform
	for i: int in range(fire.instance_count):
		var x: float = 1.44 * (i / 18.0 - 0.5)
		var phase: float = time * 6.4 + 3.83 * i
		var height: float = 0.895 - 0.497 * absf(x) + 0.155 * sin(phase) + 0.137 * cos(phase * 1.63)
		var at: Vector3 = Vector3(x, 0, 0.134 * sin(i * 3.48))
		var lean: Basis = Basis(Vector3.BACK, 0.108 * sin(phase * 0.83))
		var pose: Basis = lean.scaled_local(Vector3(0.81, height, 0.736))
		fire.set_instance_transform(i, Transform3D(pose, at))
	for i: int in range(33):
		var t: float = fposmod(time * (0.575 + (i % 5) * 0.092) + i * 0.611, 1.0)
		var x: float = 0.61 * sin(i * 9.85) + 0.068 * sin(i + t * 6)
		sparks.put(local * Vector3(x, 0.25 + t * 1.41, 0.22), 0.14 * (1 - t), Color("ffb849"))
	var glow: float = 0.93 + 0.093 * sin(time * 7.2) + 0.044 * sin(time * 13.47)
	sparks.put(local * Vector3(0, 0.41, 0.28), 2.68, Color(Color("ff6513"), glow * 0.39))
	if flame_light:
		flame_light.light_energy = 2.1 * glow


func _trail(piece: WorldPiece, time: float, amount: float, tint: Color) -> void:
	if not piece or amount <= 0 or not piece.motion:
		_history.clear()
		return
	var leading: Vector3 = sparks.to_local(piece.motion.pivot(0))
	_history.push_front(leading)
	if _history.size() > 58:
		_history.pop_back()
	for i: int in range(_history.size()):
		var intensity: float = (1.0 - i / 58.0) * amount
		var radius: float = 0.036 + 0.009 * i
		for j: int in range(5):
			var seed_angle: float = i * 13.71 + j * 3.7 + time * 0.64
			var offset: Vector3 = Vector3(
				sin(seed_angle), cos(seed_angle * 1.71), sin(seed_angle * 3.2)
			)
			sparks.put(_history[i] + offset * radius, 0.19 * intensity, Color(tint, intensity))
	sparks.put(leading, 1.2 * amount, Color(tint, 0.5))


func _garden(time: float, progress: float) -> void:
	var centre: Vector3 = sparks.to_local(focus.global_position)
	for i: int in range(84):
		var angle: float = time * (0.21 + (i % 5) * 0.14) + i * 2.53
		var radius: float = 0.87 + (i % 9) * 0.26
		var y: float = 0.89 + 1.46 * cos(time * 0.49 + i * 1.41) + (i % 3)
		var at: Vector3 = (
			centre + Vector3(-1.55 + radius * cos(angle), y, -1.99 + radius * sin(angle))
		)
		var pulse: float = 0.5 + 0.5 * sin(time * 2.1 + i * 3.84)
		sparks.put(at, 0.22 * pulse, Color("ebff62"))
	butterflies.visible = progress < 6.0
	if not butterflies.visible:
		return
	for i: int in range(18):
		var t: float = clampf(progress / 6.0 * 1.48 - i * 0.025, 0, 1)
		var spread: float = sin(t * PI)
		var beat: float = sin(time * 16.8 + i * 1.27)
		var angle: float = i * 2.58 + time * 1.89
		var pos: Vector3 = (
			spread
			* Vector3(
				2.25 * cos(angle) - 1.48, 1.71 + 0.93 * sin(2.35 * angle), -2.54 + 2.42 * sin(angle)
			)
		)
		for j: int in range(2):
			var turn: float = PI * j + (1 - 2 * j) * (0.47 + 0.85 * beat)
			var axes: Basis = Basis.from_euler(
				Vector3(0.16, turn, 0.44 * cos(angle)), EULER_ORDER_ZXY
			)
			axes = axes.scaled(Vector3.ONE * clampf(spread * 4.35, 0.001, 1))
			butterflies.multimesh.set_instance_transform(i * 2 + j, Transform3D(axes, pos))
			butterflies.multimesh.set_instance_color(i * 2 + j, WINGS[i % 4])


func _portholes(time: float, amount: float) -> void:
	for index: int in range(rims.size()):
		var marker: WorldAnchor = rims[index]
		var frame: Transform3D = sparks.global_transform.affine_inverse() * marker.global_transform
		frame.basis = frame.basis.scaled(Vector3.ONE * marker.radius)
		for i: int in range(4):
			var angle: float = i * 0.88 + index * 2.9 + time * (0.597 + 0.107 * i)
			var sweep: float = sin(angle)
			var y: float = -0.302 + i * 0.194 + 0.081 * sin(angle * 2.5)
			var at: Vector3 = Vector3(0.817 * sweep, y, -0.535 + 0.26 * cos(angle))
			var yaw: float = atan2(0.31 * sweep, cos(angle)) + 0.079 * sin(time * 8 + i)
			var pose: Basis = Basis.from_euler(Vector3(0, yaw, 0.105 * sin(angle * 2.52)))
			pose = pose.scaled(Vector3.ONE * (0.29 + 0.062 * i))
			fish.set_instance_transform(index * 4 + i, frame * Transform3D(pose, at))
		for i: int in range(11):
			var phase: float = fposmod(index * 0.31 + time * (0.12 + 0.005 * i) + i * 0.493, 1)
			var x: float = 0.577 * sin(i * 5.2) + 0.04 * sin(i + phase * 12)
			var size: float = (0.009 + 0.002 * i) * sin(phase * PI)
			var axes: Basis = Basis.from_scale(Vector3.ONE * size)
			bubbles.set_instance_transform(
				index * 11 + i, frame * Transform3D(axes, Vector3(x, phase * 1.76 - 0.88, -0.141))
			)
	bubbles.visible_instance_count = rims.size() * 11
	if amount > 0:
		var center: Vector3 = sparks.to_local(focus.global_position)
		bubbles.visible_instance_count += 72
		for i: int in range(72):
			var t: float = fposmod(time * 0.58 + i * 0.61, 1)
			var offset: Vector3 = Vector3(
				-2.44 + cos(i * 1.81) * 2.22, -1.29 + t * 2.8, sin(i * 1.81) * 1.44
			)
			var size: float = (0.02 + 0.012 * (i % 4)) * amount
			var pose: Transform3D = Transform3D(
				Basis.from_scale(Vector3.ONE * size), center + offset
			)
			bubbles.set_instance_transform(rims.size() * 11 + i, pose)
