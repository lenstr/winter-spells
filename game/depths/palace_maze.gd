class_name PalaceMaze
extends RefCounted

## Each step or pause moves the whole watch by one tile. The illuminated
## tiles predict that very move, including a sentry passing the pupil.
const CLOISTER: Array[String] = [
	"###############",
	"#.....#......E#",
	"#.###.#.#.###.#",
	"#...#...#...#.#",
	"#.#.###.###.#.#",
	"#.............#",
	"#.#.###.#.#.#.#",
	"#...#.....#...#",
	"#.#.#.#####.#.#",
	"#.#...#.....#.#",
	"#.#.###.###.#.#",
	"#S....#.......#",
	"###############",
]
const GALLERY: Array[String] = [
	"#################",
	"#E....#.....#...#",
	"#####.#.###.#.#.#",
	"#.......#...#.#.#",
	"#.#####.#.###.#.#",
	"#...#...#.....#.#",
	"###.#.###.#.###.#",
	"#...............#",
	"#.#.#.###.###.#.#",
	"#.#...#...#...#.#",
	"#.#.#.#.###.#.#.#",
	"#...#...#...#...#",
	"#.#.###.#.#.#.#.#",
	"#.........#...#S#",
	"#################",
]
const DIRECTIONS: Dictionary[StringName, Vector2i] = {
	&"up": Vector2i.UP,
	&"right": Vector2i.RIGHT,
	&"down": Vector2i.DOWN,
	&"left": Vector2i.LEFT,
	&"wait": Vector2i.ZERO,
}

var rows: Array[String]
var gate: Vector2i
var start: Vector2i
var watches: Array[Patrol] = []
var inner: bool
var position: Vector2i
var turn: int = 0
var lit: Array[Vector2i] = []


class Patrol:
	var post: Vector2i
	var step: Vector2i
	var length: int
	var phase: int


	func at(turn_number: int) -> Vector2i:
		var cycle: int = (turn_number + phase) % (2 * length)
		return post + step * (length - absi(length - cycle))


	func facing(turn_number: int) -> Vector2i:
		return at(turn_number + 1) - at(turn_number)


func _init(gallery: bool) -> void:
	inner = gallery
	rows = GALLERY if gallery else CLOISTER
	for y: int in range(rows.size()):
		if rows[y].contains("S"):
			start = Vector2i(rows[y].find("S"), y)
		if rows[y].contains("E"):
			gate = Vector2i(rows[y].find("E"), y)
	if gallery:
		_patrol(13, 11, Vector2i.RIGHT, 2)
		_patrol(1, 13, Vector2i.RIGHT, 4)
		_patrol(7, 9, Vector2i.DOWN, 2)
		_patrol(11, 5, Vector2i.DOWN, 2)
		_patrol(1, 7, Vector2i.RIGHT, 4)
		_patrol(9, 3, Vector2i.DOWN, 4)
		_patrol(2, 3, Vector2i.RIGHT, 5)
		_patrol(13, 2, Vector2i.DOWN, 3)
	else:
		_patrol(1, 7, Vector2i.RIGHT, 2)
		_patrol(2, 5, Vector2i.RIGHT, 4)
		_patrol(11, 3, Vector2i.DOWN, 3)
		_patrol(7, 11, Vector2i.RIGHT, 3)
		_patrol(9, 1, Vector2i.DOWN, 2)
	reset()


func _patrol(x: int, y: int, direction: Vector2i, length: int) -> void:
	var patrol: Patrol = Patrol.new()
	patrol.post = Vector2i(x, y)
	patrol.step = direction
	patrol.length = length
	patrol.phase = watches.size() * 3
	watches.append(patrol)


func floor_at(tile: Vector2i) -> bool:
	return (
		tile.x >= 0 and tile.x < rows[0].length()
		and tile.y >= 0 and tile.y < rows.size()
		and rows[tile.y][tile.x] != "#"
	)


func reset() -> void:
	position = start
	turn = 0
	_light()


func move(direction: Vector2i) -> bool:
	if not floor_at(position + direction):
		return false
	position += direction
	turn += 1
	_light()
	return true


func _light() -> void:
	lit.clear()
	for patrol: Patrol in watches:
		var point: Vector2i = patrol.at(turn)
		if point not in lit:
			lit.append(point)
		var heading: Vector2i = patrol.facing(turn)
		for step: int in range(2):
			point += heading
			if not floor_at(point) or point == gate or point == start:
				break
			if point not in lit:
				lit.append(point)
