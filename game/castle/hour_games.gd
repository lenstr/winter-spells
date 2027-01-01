class_name HourGames
extends Node3D

## All five games use the usual walk controls. Crossing a room boundary
## ends the round, but a missed note or a slow step never loses progress.
signal completed(index: int)

enum Kind { GARDEN, CHIMES, SHARDS, CRANES, LANTERNS }

const Pieces = preload("res://game/castle/hour_games_pieces.gd")
const GAMES: Array[Kind] = [
	Kind.GARDEN, Kind.CHIMES, Kind.SHARDS, Kind.CRANES, Kind.LANTERNS,
	Kind.CRANES, Kind.SHARDS, Kind.CHIMES, Kind.LANTERNS, Kind.GARDEN,
	Kind.SHARDS, Kind.CHIMES, Kind.GARDEN, Kind.LANTERNS, Kind.CRANES,
	Kind.CHIMES, Kind.CRANES, Kind.SHARDS, Kind.GARDEN, Kind.LANTERNS
]
const TITLES: Array[String] = [
	"Лунные бутоны", "Поющие колокольчики", "Осколки звезды", "Бумажные журавлики", "Огонь маяка"
]
const GUIDE: Array[String] = [
	"Постой у каждого бутона в круге, пока не раскроются лепестки.",
	"Сыграй мелодию! Беги к тому колокольчику, под которым засиял круг.",
	"Собери пять осколков звезды. До каждого можно дотронуться на бегу.",
	"Догони трёх бумажных журавликов! Можно и подождать на их пути.",
	"Возьми огонёк в центре зала и отнеси к пустому фонарю. Зажги все три!"
]
const MELODIES: Array[Array] = [
	[0, 1, 2, 1, 0], [1, 0, 2, 0, 1], [2, 1, 2, 0, 1], [0, 2, 1, 0, 2]
]
const BLOOM_SECONDS: float = 0.7
const REACH: float = 1.28

var active: bool = false
var room: int = -1
var _world: Stage
var _kind: Kind
var _marks: Array[Mark] = []
var _next: int = 0
var _found: int = 0
var _goal: int
var _elapsed: float = 0
var _carrier: MeshInstance3D
var _tune: PackedInt32Array


class Mark extends Node3D:
	var circle: MeshInstance3D
	var piece: MeshInstance3D
	var flame: MeshInstance3D
	var grown: float = 0
	var done: bool = false

	func _init(key: String, build: Callable) -> void:
		circle = NorthArt.make(self, "hour_game_circle", Pieces.circle, true)
		circle.position.y = 0.077
		piece = NorthArt.make(self, "hour_game_" + key, build, true)


static func title(index: int) -> String:
	return TITLES[GAMES[index]]


func setup(world: Stage) -> void:
	_world = world
	hide()


func start(hall: NorthPlan.Room) -> void:
	stop()
	room = hall.id
	_kind = GAMES[room]
	position = Vector3(hall.at.x, HourPlan.HEIGHT, hall.at.y)
	active = true
	_elapsed = 0
	_found = 0
	_next = 0
	_goal = 3
	var row: int = HourPlan.row(room)
	if _kind == Kind.SHARDS:
		_goal = 5
	elif _kind == Kind.CHIMES:
		_tune = PackedInt32Array(MELODIES[row])
		_goal = _tune.size()
		_next = _tune[0]
	elif _kind == Kind.LANTERNS:
		_carrier = NorthArt.make(self, "hour_game_fire", Pieces.fire, true)
		_carrier.hide()
	var count: int = 5 if _kind == Kind.SHARDS else 4 if _kind == Kind.LANTERNS else 3
	for index: int in range(count):
		var mark: Mark = _make_mark(index)
		add_child(mark)
		_marks.append(mark)
		# The central lamp is the only one with a permanent flame.
		if _kind != Kind.LANTERNS or index > 0:
			var slot: int = index - 1 if _kind == Kind.LANTERNS else index
			var angle: float = TAU * slot / (5 if _kind == Kind.SHARDS else 3)
			angle += (row - 1.5) * 0.29
			var radial := Vector3.RIGHT.rotated(Vector3.UP, angle)
			mark.position = radial * (4.38 + 0.79 * sin(2 * index + row))
		_animate(index)
	show()
	_world.sound.play("lift", 0.58)
	_world.advice.emit(GUIDE[_kind], 4.7)


func _make_mark(index: int) -> Mark:
	match _kind:
		Kind.GARDEN:
			return Mark.new("flower", Pieces.flower)
		Kind.CHIMES:
			var bell := Mark.new("bell", Pieces.bell)
			bell.piece.scale = Vector3.ONE * (1.24 - 0.21 * index)
			return bell
		Kind.SHARDS:
			return Mark.new("star", Pieces.star)
		Kind.CRANES:
			return Mark.new("crane", Pieces.crane)
		_:
			var lamp := Mark.new("lamp", Pieces.lantern)
			lamp.flame = NorthArt.make(lamp, "hour_game_fire", Pieces.fire, true)
			if index == 0:
				lamp.scale = Vector3.ONE * 1.25
			return lamp


func stop() -> void:
	active = false
	room = -1
	hide()
	for mark: Mark in _marks:
		mark.queue_free()
	_marks.clear()
	if _carrier:
		_carrier.queue_free()
		_carrier = null


func progress() -> String:
	if not active:
		return ""
	var label: String = TITLES[_kind]
	if _kind == Kind.LANTERNS:
		label = "К фонарю" if _carrier.visible else "За огоньком"
	return "%s · %d из %d" % [label, _found, _goal]


func target() -> Vector2:
	if not active:
		return Vector2.INF
	return SchoolPaths.flat(position + _marks[_next].position)


func _animate(index: int) -> void:
	var mark: Mark = _marks[index]
	var phase: float = _elapsed * 2.8 + index * 3.2
	var piece: MeshInstance3D = mark.piece
	mark.circle.visible = index == _next
	if mark.circle.visible:
		mark.circle.rotation.y = _elapsed * 0.91
		mark.circle.scale = Vector3.ONE * (1.12 + 0.08 * sin(phase))
	match _kind:
		Kind.GARDEN:
			piece.scale = Vector3(0.35, 0.42, 0.35).lerp(Vector3.ONE * 1.21, mark.grown)
			piece.rotation.z = sin(phase) * 0.09
		Kind.CHIMES:
			if index == _next:
				piece.position.y = 1.59 + 0.17 * sin(phase)
				piece.rotation.z = 0.37 * sin(phase * 2)
			else:
				piece.position.y = 0.7
				piece.rotation.z = 0
		Kind.SHARDS:
			piece.position.y = 1.18 + sin(phase) * 0.22
			piece.rotation.y = phase * 0.76
		Kind.CRANES:
			_fly(mark, index)
		Kind.LANTERNS:
			mark.flame.visible = index == 0 or mark.done
			mark.flame.position.y = 0.96 + 0.062 * sin(phase)
			mark.flame.rotation.y = phase


func _fly(mark: Mark, index: int) -> void:
	var speed: float = 0.4 + index * 0.097
	var phase: float = speed * _elapsed + TAU * index / 3 + room
	var rotation_y: float = room * 0.42
	var path := Vector3(4.4 * cos(phase), 0, 3.2 * sin(phase * 2))
	var tangent := Vector3(-4.4 * sin(phase), 0, 6.4 * cos(phase * 2))
	mark.position = path.rotated(Vector3.UP, rotation_y)
	mark.piece.rotation.y = rotation_y + atan2(-tangent.x, -tangent.z)
	mark.piece.position.y = 1.27 + 0.22 * sin(phase * 4)
	mark.piece.rotation.z = 0.28 * cos(phase * 3)


func advance(delta: float) -> void:
	if not active:
		return
	_elapsed += delta
	var walker: Vector2 = _world.traveller.point - SchoolPaths.flat(position)
	if _carrier and _carrier.visible:
		_carrier.position = Vector3(walker.x, 2.38 + 0.11 * sin(_elapsed * 4), walker.y)
		_carrier.rotation.y = _elapsed * 2.1
	for index: int in range(_marks.size()):
		var mark: Mark = _marks[index]
		if mark.visible:
			_animate(index)
			# Don't let a lantern or bird fill the screen when the camera
			# swings round behind it. The circle stays on the floor.
			var eye: Vector3 = _world.camera.global_position
			var visible_piece: bool = eye.distance_squared_to(mark.piece.global_position) > 1.44
			mark.piece.visible = visible_piece
			if mark.flame and not visible_piece:
				mark.flame.hide()
		if mark.done or not _available(index):
			continue
		var distance: float = walker.distance_to(SchoolPaths.flat(mark.position))
		if distance > REACH:
			continue
		if _kind == Kind.GARDEN:
			mark.grown = minf(1, mark.grown + delta / BLOOM_SECONDS)
			if mark.grown < 1:
				continue
		_reach(index)
		return


func _available(index: int) -> bool:
	if _kind == Kind.CHIMES:
		return index == _next
	if _kind == Kind.LANTERNS:
		return index > 0 if _carrier.visible else index == 0
	return true


func _reach(index: int) -> void:
	var mark: Mark = _marks[index]
	_world.effects.burst(mark.global_position + Vector3.UP, Pieces.SUN, 27, 1.13, 0.85)
	if _kind == Kind.LANTERNS and index == 0:
		_carrier.show()
		_world.sound.play("kindle", 0.67)
	else:
		_found += 1
		if _kind == Kind.CHIMES:
			_world.sound.play("bell", 0.74, Soundscape.PITCH[index] / 2033.0)
		else:
			_world.sound.play("star", 0.73, 0.74 + 0.18 * _found)
			mark.done = true
			if _kind == Kind.LANTERNS:
				_carrier.hide()
			elif _kind != Kind.GARDEN:
				mark.hide()
	if _found == _goal:
		var finished: int = room
		stop()
		completed.emit(finished)
		return
	if _kind == Kind.CHIMES:
		_next = _tune[_found]
	else:
		# Free collection. Keep the guide steady even when two birds cross.
		for i: int in range(_marks.size()):
			if not _marks[i].done and _available(i):
				_next = i
				break
