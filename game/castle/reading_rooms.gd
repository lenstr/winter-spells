class_name ReadingRooms
extends Node3D

## Two loops meet in the atlas room and the observatory. Only the survey
## knows which hanging can be walked through.
const NAMES: Array[String] = [
	"Старинный гербарий", "Зал карт", "Палата переписчиков",
	"Зал сказок", "Книжная обсерватория", "Нотная гостиная"
]
const SYMBOLS: Array[String] = ["spring", "map", "letter", "spellbook", "stars", "lyre"]
const DOORS: Array[int] = [
	NorthPlan.EAST | NorthPlan.NORTH,
	NorthPlan.WEST | NorthPlan.EAST | NorthPlan.NORTH | NorthPlan.SOUTH,
	NorthPlan.WEST | NorthPlan.NORTH,
	NorthPlan.SOUTH | NorthPlan.EAST,
	NorthPlan.WEST | NorthPlan.EAST | NorthPlan.SOUTH,
	NorthPlan.WEST | NorthPlan.SOUTH
]
const SPAN: float = 12.0
const LEVEL: float = 4.0 + LibraryLoft.HEIGHT
const ENTRANCE := Vector2(0, -554)
const ATLAS: int = 1
const OBSERVATORY: int = 4
const SECRET_ROOM: int = 3
const STAIR := ENTRANCE + Vector2.DOWN * 5.5
const WALL: float = 5.35
const ARCH: float = 1.7

var paths: SchoolPaths
var _rooms: Dictionary[int, Node3D] = {}


static func centre(index: int) -> Vector2:
	return ENTRANCE + Vector2(index % 3 - 1, -floori(index / 3.0)) * SPAN


static func behind_banner(at: Vector2) -> bool:
	var local: Vector2 = at - centre(SECRET_ROOM)
	return absf(local.y) < 0.96 and local.x < -5.42 and local.x >= -6.0


static func by_stairs(at: Vector2) -> bool:
	var local: Vector2 = at - STAIR
	return absf(local.x) < ARCH and local.y > -0.12


static func _barrier(body: StaticBody3D, at: Vector2, width: Vector2) -> void:
	NorthPlan._box(body, Vector3(at.x, 3, at.y), Vector3(width.x, 6, width.y))


static func _wall(body: StaticBody3D, at: Vector2, direction: Vector2, gap: float) -> void:
	var across := direction.orthogonal()
	var width: float = SPAN / 2 - gap
	var size: Vector2 = direction.abs() * 0.65 + across.abs() * width
	var mid: Vector2 = at + direction * (WALL + 0.325)
	for side: int in [-1, 1]:
		_barrier(body, mid + across * (side * (gap + width / 2)), size)


static func survey() -> SchoolPaths:
	var root := Node3D.new()
	root.position.y = LEVEL
	var walls := StaticBody3D.new()
	walls.collision_layer = SceneLayout.ACTOR | SceneLayout.LENS
	root.add_child(walls)
	var screen := StaticBody3D.new()
	screen.collision_layer = SceneLayout.LENS
	root.add_child(screen)
	var sides: Array[Vector2] = [Vector2.LEFT, Vector2.RIGHT, Vector2.UP, Vector2.DOWN]
	for index: int in range(NAMES.size()):
		var at: Vector2 = centre(index)
		var floor_area: FloorRegion = SpirePlan._floor(
			root, Vector3(at.x, 0, at.y), Vector2.ONE * SPAN, "reading%d" % index, NAMES[index], false
		)
		floor_area.camera_reach = 3.8
		floor_area.headroom = 5.9
		for i: int in range(sides.size()):
			var gap: float = ARCH if DOORS[index] & (1 << i) else 0.0
			if index == SECRET_ROOM and sides[i] == Vector2.LEFT:
				gap = 1.18
			_wall(walls, at, sides[i], gap)
		for side: int in [-1, 1]:
			_barrier(walls, at + Vector2.ONE * side * 3.9, Vector2.ONE * 2.45)
	# The hero passes the cloth and the stair threshold. The camera stays inside.
	_barrier(screen, centre(SECRET_ROOM) + Vector2.LEFT * WALL, Vector2(0.1, 2.4))
	_barrier(screen, STAIR, Vector2(3.4, 0.12))
	var result := SchoolPaths.new(null, null, root, SchoolPaths.STEP)
	root.free()
	return result


func prepare() -> void:
	if not paths:
		paths = survey()
	_build(ATLAS)
	_build(OBSERVATORY)


func _build(index: int) -> void:
	if _rooms.has(index):
		return
	var room := Node3D.new()
	room.name = NAMES[index]
	var at: Vector2 = centre(index)
	room.position = Vector3(at.x, LEVEL, at.y)
	add_child(room)
	_rooms[index] = room
	ReadingArt.build(room, index, DOORS[index])
	ReadingDetails.build(room, index)
	if index == ATLAS:
		LibraryLoft.doorway(room, Vector3(0, 0, 5.92), PI)


func arrive(hero: Traveller, from_secret: bool) -> void:
	prepare()
	show()
	hero.paths = paths
	if from_secret:
		_build(SECRET_ROOM)
		_build(5)
		hero.place(centre(SECRET_ROOM) + Vector2.LEFT * 2.45, -PI / 2)
	else:
		hero.place(ENTRANCE + Vector2.DOWN * 1.94)
	advance(hero.point)


func advance(at: Vector2) -> void:
	# Load the neighbouring stacks first, then one more room per frame.
	var nearest: int = -1
	var distance: float = INF
	for index: int in range(NAMES.size()):
		var gap: Vector2 = (at - centre(index)).abs()
		if _rooms.has(index):
			_rooms[index].visible = gap.x < 18.5 or gap.y < 6.5
		elif gap.length_squared() < distance:
			nearest = index
			distance = gap.length_squared()
	if nearest >= 0:
		_build(nearest)


func directory(menu: SchoolMenu, location: String) -> void:
	menu.open("reading-map", "Верхняя библиотека", "Вы здесь · " + location)
	menu.add("reading-stair", "К винтовой лестнице", "ascend", "Через Зал карт")
	for index: int in range(NAMES.size()):
		menu.add("reading-room/%d" % index, NAMES[index], SYMBOLS[index], "", location == NAMES[index])


func guide(hero: Traveller, key: String) -> void:
	if key == "reading-stair":
		hero.guide(key, "Винтовая лестница", STAIR + Vector2.UP * 1.15, PI)
	else:
		var index: int = key.get_slice("/", 1).to_int()
		hero.guide(key, NAMES[index], centre(index), 0)
