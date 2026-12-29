class_name Centaur
extends Joints

var piece: ForestKeeper
var index: int
var name: String
var speaking: float = 6
var attack: float = 0
var hit: float = 0
var defeated: float = 0
var challenge: bool = false
var game_time: float = 0
var step: float = 0
var next_line: int = 0
var _greeted: bool = false
var _arrived: float = -10
var _glint: Glints
var _turn: float = 0
var _glance: float = 0
var _bearing: float = 0
var _hips: Vector3
var _hooves: Array[Vector3] = []
var _buds: Array[StringName] = []
var _warmth: Color


func _init(marker: ForestKeeper) -> void:
	piece = marker
	index = piece.identity
	name = piece.description.name
	_bearing = piece.global_rotation.y
	_warmth = School.color(piece.description.glow)
	_glint = Glints.new()
	_glint.setup(1, 1.26, 0.18, 0.08)
	piece.add_child(_glint)


func say() -> String:
	speaking = 0
	var lines: Array = piece.description.lines
	var text: String = lines[next_line]
	next_line = (next_line + 1) % lines.size()
	return text


func stop() -> void:
	challenge = false
	attack = 0
	hit = 0
	defeated = 0


func _fit() -> void:
	bind(piece.rig)
	_hooves.clear()
	_buds.clear()
	for i: int in range(4):
		_hooves.append(rest("legs_%d_shoulder" % i))
	_hips = _hooves[2]
	for key: StringName in bones:
		if String(key).begins_with("buds_"):
			_buds.append(key)
	for child: Node in rig.get_children():
		var mesh: MeshInstance3D = child as MeshInstance3D
		if mesh:
			mesh.extra_cull_margin = 1.6


func update(delta: float, hero: Vector3, paths: SchoolPaths) -> float:
	var at: Vector3 = piece.global_position
	var gap: float = hero.distance_to(at)
	if not piece.rig:
		return INF
	if rig != piece.rig:
		_fit()
	rig.visible = gap < piece.draw_distance
	_glint.visible = rig.visible
	if not rig.visible:
		_greeted = false
		return INF
	game_time += delta
	speaking += delta
	var t: float = game_time + index * 2.7
	if gap < 6.65 and not _greeted:
		_greeted = true
		_arrived = game_time
	elif gap > 9:
		_greeted = false
	var age: float = game_time - _arrived
	var breath: float = sin(t * 1.78)
	var talking: bool = speaking < 4.88 and gap < 6.4
	var greeting: float = smoothstep(0, 0.55, age) * (1.0 - smoothstep(1.58, 2.4, age))
	greeting = 0 if challenge else maxf(greeting, 0.31 if talking else 0.0)
	var attention: float = 1.0 - smoothstep(4.1, 9.3, gap)
	var look: float = atan2(at.x - hero.x, at.z - hero.z)
	var profile: float = -0.32 if challenge else 0.83 if index == 1 else -0.91
	var target: float = angle_difference(_bearing, look + profile) * attention
	var change: float = clampf(
		angle_difference(_turn, target) * (1.0 - exp(-delta * 3.1)), -delta * 1.54, delta * 1.54
	)
	_turn += change
	rig.rotation.y = _turn
	var turning: float = minf(1, absf(change) / maxf(0.0001, delta))
	step += delta * (2 + turning * 7)
	_glance = clampf(angle_difference(_bearing + _turn, look), -1.08, 1.08) * attention
	var rear: float = 0.23 * hit + 0.085 * attack
	var shift: float = 1 - cos(rear)
	turn(&"body", Vector3(rear, 0, 0))
	move(
		&"body",
		Vector3(0, _hips.y * shift + _hips.z * sin(rear), _hips.z * shift - _hips.y * sin(rear))
	)
	move(&"chest", Vector3(0, 1.276 + 0.017 * breath - defeated * 0.088, -0.634))
	turn(
		&"chest",
		Vector3(
			0.023 * breath - 0.34 * attack + 0.16 * hit - 0.45 * defeated,
			_glance * 0.43 + 0.044 * sin(t) + 0.22 * attack,
			0.018 * cos(t) + 0.15 * hit
		)
	)
	_face(t, talking, attention, greeting, breath)
	_arms(t, breath, greeting)
	_steps(t, paths, turning, rear)
	turn(
		&"tail",
		Vector3(0.079 * sin(t * 1.96), 0.18 * breath, 0.18 * sin(t * 2.28) + 0.29 * pow(sin(t), 11))
	)
	return gap if absf(at.y - hero.y) < 1.9 else INF


func _face(t: float, talking: bool, attention: float, greeting: float, breath: float) -> void:
	var nod: float = 0.041 * sin(speaking * 5.61) if talking else 0
	var tilt: float = 0.054 * breath + nod - 0.215 * attention + 0.19 * attack - 0.35 * defeated
	turn(&"head", Vector3(tilt, 0.56 * _glance + 0.063 * sin(t * 1.33), -0.072 * greeting))
	var blink: float = clampf(absf(fmod(t, 3.61) - 1.51) * 13, 0.041, 1)
	if index >= 3:
		blink *= (0.92 - 0.19 * attention) * (1.0 - 0.90 * maxf(hit, defeated))
	resize(&"eyes", Vector3(1, blink, 1))
	var syllable: float = 0.5 + 0.5 * sin(speaking * 21.78 + 0.8 * sin(speaking * 7.37))
	var opening: float = syllable * (0.74 + 0.26 * sin(speaking * 4.32)) if talking else 0.0
	move(&"mouth", Vector3(0, -0.035 * opening, 0.014 * opening))


func _arms(t: float, breath: float, greeting: float) -> void:
	if index >= 3:
		var warn: float = 1.0 - maxf(hit, maxf(attack, defeated)) if challenge else greeting
		var block: float = warn * (0.81 + 0.14 * breath)
		turn(&"free_shoulder", Vector3(0.27 + block + 0.91 * hit, 0, -0.32 - 0.48 * attack))
		turn(&"free_elbow", Vector3(0.41 + 0.93 * block + 0.52 * hit, 0, -0.16))
		turn(&"free_hand", Vector3(0, 0, PI * block))
		turn(
			&"carrying_shoulder",
			Vector3(0.47 + 0.77 * attack - 0.21 * defeated, 0, 0.38 + 0.67 * hit + 0.16 * greeting)
		)
		turn(
			&"carrying_elbow",
			Vector3(1.06 + 0.048 * breath - 0.51 * attack - 0.49 * defeated, 0, 0)
		)
	else:
		turn(&"free_shoulder", Vector3(0.16 + 0.19 * greeting, 0, -0.221 - 0.97 * greeting))
		turn(
			&"free_elbow",
			Vector3(0.28 + 0.09 * breath, 0, -0.083 - greeting * (1.71 + 0.36 * sin(t * 8)))
		)
		turn(&"free_hand", Vector3(0, 0, -0.08 + greeting * 0.24 * cos(t * 7.9)))
		turn(&"carrying_shoulder", Vector3(0.173, 0, 0.383))
		turn(&"carrying_elbow", Vector3(1.06 + 0.048 * breath, 0, 0))
	var arm: Quaternion = rotation(&"carrying_shoulder") * rotation(&"carrying_elbow")
	orient(&"carrying_hand", arm.inverse())
	if index >= 3:
		var swing: float = 1.19 if index == 5 else 0.72
		var lift: float = 0.045 * sin(t * 1.82) - greeting * 0.21
		turn(&"tool", Vector3(lift - 0.37 - attack * swing - defeated * 0.14, 0.81, -0.1))
		for i: int in range(_buds.size()):
			var start: float = (i % 3) * 0.17
			resize(_buds[i], Vector3.ONE * maxf(0.001, smoothstep(start, start + 0.62, defeated)))
	elif index == 1:
		move(&"tool", Vector3(0.044, 0.302 + 0.037 * sin(t * 1.63), -0.106))
		turn(&"tool", Vector3(0.27 * cos(t * 1.4), t * 1.12, 0.48 * sin(t)))
	else:
		turn(&"arrows", Vector3(0, 0, -0.437))
		turn(&"tool", Vector3(-0.09 + 0.027 * sin(t), 0.38, 0.07))
	if index != 2:
		_glint.begin()
		_glint.put(
			piece.to_local(piece.hand_light()),
			0.92 + attack * 0.57,
			Color(_warmth, 0.77 - 0.51 * defeated)
		)
		_glint.end()


func _steps(t: float, paths: SchoolPaths, turning: float, rear: float) -> void:
	for i: int in range(4):
		var hoof: Vector3 = rig.to_global(_hooves[i])
		var ground: float = paths.height(SchoolPaths.flat(hoof))
		var paw: float = pow(maxf(0, sin(t * 0.93)), 17) if i == index % 2 else 0
		var side: float = 0 if i == 0 or i == 3 else PI
		var lift: float = maxf(maxf(0, sin(step + side)) * turning, paw)
		if i < 2:
			lift = maxf(lift, hit)
		if i == 0:
			lift = maxf(lift, attack)
		var upper: StringName = "legs_%d_shoulder" % i
		var height: float = clampf(1 + (piece.global_position.y - ground) / 1.15, 0.69, 1.31)
		resize(upper, Vector3(1, height, 1))
		turn(upper, Vector3(0.42 * lift if i < 2 else -0.24 * lift - rear, 0, 0))
		turn("legs_%d_knee" % i, Vector3((-0.95 if i < 2 else 0.68) * lift, 0, 0))
