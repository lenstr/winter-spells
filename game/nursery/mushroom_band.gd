class_name MushroomBand
extends PlayCorner

const TOP: float = 0.605
const LIFTS: Array[float] = [0.0, 0.14, 0.32, 0.5, 0.68]
const BASE: float = 0.05
## Hints wake the first mushrooms of a simple tune.
const OPENING: Array[int] = [2, 4, 5]
var _band: Array[Mushroom] = []
var _hop: float = 0.0
var _frog: Node3D
var _row: Node3D


class Mushroom:
	var root: Node3D
	var stem: Node3D
	var head: Node3D
	var hue: Color
	var lift: float = 0.0
	var mood: StringName = &""

	func _init(node: Node3D) -> void:
		root = node
		stem = node.get_node("Stem")
		head = node.get_node("Head")
		var cap: ToyModel = node.get_node("Head/Cap")
		hue = cap.palette[0]

	func pose(level: int, age: float, time: float, index: int, delta: float) -> void:
		lift = PlayCorner.ease_to(lift, LIFTS[level], 11.0, delta)
		var bounce: float = PlayCorner.jelly(age, 0.24)
		stem.scale = Vector3(1 + bounce * 0.4, maxf(0.05, BASE + lift + 0.03), 1 + bounce * 0.4)
		head.position.y = BASE + lift
		head.scale = Vector3(1 + bounce, 1 - bounce, 1 + bounce)
		var sway: float = sin(time * (2.1 if level else 1.1) + index * 1.7)
		head.rotation.z = sway * (0.05 if level else 0.09)
		head.rotation.x = 0.0 if level else 0.12 + 0.03 * sway
		var next: StringName = &"Asleep"
		if level > 0:
			next = &"Singing" if age < 0.3 else &"Awake"
		if next != mood:
			mood = next
			PlayCorner.face(head, mood)


func _begin() -> void:
	_frog = piece("Frog")
	_row = piece("Row")
	for node: Node in _row.get_children():
		_band.append(Mushroom.new(node as Node3D))
	play.tune.rang.connect(_rang)
	play.tune.landed.connect(_landed)
	play.tune.settled.connect(_settled)


func item_count() -> int:
	return _band.size()


func item_at(index: int) -> Vector3:
	return _band[index].head.to_global(Vector3.UP * 0.36)


func caption(index: int) -> String:
	match play.tune.levels[index]:
		0:
			return "Разбудить гриб"
		MushroomTune.LEVELS:
			return "Уложить гриб спать"
	return "Сделать нотку выше"


func touch(index: int) -> void:
	play.tune.touch(index)


func suggestion() -> int:
	var total: int = play.tune.awake()
	if total >= 3:
		return -1
	var next: int = OPENING[total]
	return next if play.tune.levels[next] == 0 else -1


func pointer_lift(_index: int) -> float:
	return 0.42


func _rang(index: int, level: int) -> void:
	if not watching():
		return
	var at: Vector3 = item_at(index)
	if level == 0:
		host.ring(&"pop", 0.32, 0.8, at)
		return
	var pitch: float = MushroomTune.PITCHES[level - 1] / 261.63
	host.ring(&"note", 0.62, pitch, at)
	stage.effects.burst(at + Vector3.UP * 0.32, _band[index].hue, 7, 0.55, 0.7, 0.8)
	stage.garden.pulse = 1.0


func _landed(index: int, bar: int) -> void:
	if not watching():
		return
	if bar % 4 == 0:
		host.ring(&"bass", 0.4, MushroomTune.BASS[bar >> 2] / 130.81, item_at(index))


func _settled() -> void:
	if watching():
		host.ring(&"croak", 0.4, 0.8, _frog.global_position)


func _cap(index: int) -> Vector3:
	var mushroom: Mushroom = _band[index]
	return mushroom.root.position + Vector3.UP * (BASE + mushroom.lift + TOP) + _row.position


func advance(delta: float) -> void:
	var tune: MushroomTune = play.tune
	for i: int in range(_band.size()):
		_band[i].pose(tune.levels[i], tune.since[i], play.time, i, delta)
	var from: int = MushroomTune.place(tune.beat) if tune.playing and tune.beat >= 0 else 0
	var to: int = MushroomTune.place(tune.beat + 1) if tune.playing else 0
	var start: Vector3 = _cap(from)
	var end: Vector3 = _cap(to)
	var t: float = tune.phase if tune.playing else 0.0
	# Crouch, fly and land within a single beat.
	var flight: float = smoothstep(0.12, 0.94, t)
	var arc: float = 4.0 * flight * (1.0 - flight)
	_frog.position = start.lerp(end, flight) + Vector3.UP * arc * (0.24 + absf(end.y - start.y) * 0.4)
	var squash: float = (1.0 - smoothstep(0.0, 0.16, t)) * 0.22 if tune.playing else 0.0
	squash -= arc * 0.13
	if not tune.playing:
		squash = 0.04 * sin(play.time * 1.6)
	_frog.scale = Vector3(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6)
	var along: Vector3 = end - start
	var facing: float = _row.rotation.y + _band[from].root.rotation.y
	if tune.playing and Vector2(along.x, along.z).length() > 0.05:
		facing = lerp_angle(facing, atan2(along.x, along.z), 0.55)
	_hop = lerp_angle(_hop, facing, 1.0 - exp(-delta * 13))
	_frog.rotation.y = _hop
	face(_frog, &"Awake" if tune.playing else &"Asleep")
