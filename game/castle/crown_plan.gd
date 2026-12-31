class_name CrownPlan
extends RefCounted

## Each landing lies directly above the previous one. Only the two surveys
## meeting on a stair know that stair, with identical positions and treads.
const STOREYS: int = 20
const COLUMNS: int = 10
const COUNT: int = 2 * COLUMNS
const CENTRE: float = -251
const SPAN: float = 18
const RISE: float = 8
const RUN: float = 12
const ROW: float = (SPAN + RUN) / 2
const STAIRS: Array[int] = [1, 3, 6, 8]
const GATE: Vector2 = Vector2(8.6, -1.65)
const ENTRY: int = 14
const CLASSES: Array[int] = [12, 0, 6, 8, 3, 18, 7, 9, 21, 14, 11, 5, 13, 1, 10, 4, 19, 2, 20, 16]
const HALLS: Array[String] = [
	"Мастерская", "Архив", "Оранжерея", "Хранилище", "Галерея",
	"Капелла", "Библиотека", "Лаборатория", "Музей", "Гостиная",
	"Зал", "Театр", "Читальня", "Кузница", "Комната",
	"Башня", "Обсерватория", "Палата", "Сад", "Часовня"
]
const SIGNS: Array[String] = [
	"светлячков", "листопада", "лунного камня", "тихих вод", "ветров",
	"мотыльков", "семи колоколов", "блестящих крыльев", "сапфиров", "дальних стран",
	"полярной ночи", "хрустальных сов", "морских звёзд", "огненных птиц", "маятников",
	"янтарного света", "заблудших снов", "комет", "зорь", "первого снега"
]
const COLLECTION: Array[int] = [
	0, 1, 4, 2, 6, 7, 1, 3, 5, 2, 3, 7, 1, 0, 5, 6, 3, 2, 4, 7
]


static func height(floor_index: int) -> float:
	return NorthPlan.HEIGHT + RISE * floor_index


static func centre(room: int) -> Vector2:
	return Vector2((room % COLUMNS - 4.5) * SPAN, CENTRE + (-ROW if room < COLUMNS else ROW))


static func balcony(room: int) -> Vector2:
	var point: Vector2 = centre(room)
	return point + Vector2.RIGHT * signf(point.x) * (SPAN / 2 + 3.5)


static func has_balcony(room: int) -> bool:
	return room % COLUMNS in [0, COLUMNS - 1]


static func theme(level: int, room: int) -> int:
	# Two coprime strides redistribute rooms and their contents at each turn.
	return posmod(room * 7 + level * 13, COUNT)


static func title(level: int, room: int) -> String:
	return HALLS[theme(level, room)] + " " + SIGNS[level]


static func school_door(level: int) -> int:
	return (level * 9 + 12) % COUNT


static func lantern(level: int) -> int:
	return (school_door(level) + 1) % COUNT


static func note_door(level: int, side: int) -> int:
	return (school_door(level) + (5 if side == 0 else 14)) % COUNT


static func note_room(level: int, room: int) -> int:
	for side: int in range(2):
		if room == note_door(level, side):
			return level * 2 + side
	return -1


static func adjacent(level: int, column: int) -> int:
	if column not in STAIRS:
		return level
	var next: int = level + (1 if (level + column) % 2 == 0 else -1)
	return next if next >= 0 and next < STOREYS else level


static func _through(level: int, row: int, edge: int) -> bool:
	# Between each pair of bridges, close only one side of the loop.
	# Every hall remains reachable, but the dead ends change with height.
	# A bridge column is never a stair. The central two bridges meet
	# directly; each other pair has one stair column between them.
	var first: int = edge - 1 if edge in STAIRS else edge
	var block: int = (first + 1) >> 1
	var cut: int = first
	if first + 1 in STAIRS:
		cut += posmod(level + block, 2)
	var closed_row: int = posmod((level >> 1) + block + level * block, 2)
	return edge != cut or row != closed_row or (block + level) % 4 == 0


static func hall(level: int, room: int) -> NorthPlan.Room:
	var col: int = room % COLUMNS
	var row: int = 0 if room < COLUMNS else 1
	var doors: int = 0
	if col == 0 or _through(level, row, col - 1):
		doors |= NorthPlan.WEST
	if col == COLUMNS - 1 or _through(level, row, col):
		doors |= NorthPlan.EAST
	var other: int = adjacent(level, col)
	if row == 0 and other <= level:
		doors |= NorthPlan.SOUTH
	if row == 1 and other >= level:
		doors |= NorthPlan.NORTH
	var span: Vector2 = Vector2.ONE * SPAN
	return NorthPlan.Room.new(room, centre(room), span, doors, title(level, room))


static func _barrier(body: StaticBody3D, at: Vector2, width: Vector2, height_now: float) -> void:
	var position := Vector3(at.x, height_now / 2, at.y)
	NorthPlan._box(body, position, Vector3(width.x, height_now, width.y))


static func _room(root: Node3D, body: StaticBody3D, level: int, index: int) -> void:
	var chamber: NorthPlan.Room = hall(level, index)
	var mid := Vector3(chamber.at.x, 0, chamber.at.y)
	SpirePlan._floor(root, mid, chamber.size, "crown%d" % index, chamber.title, false)
	for wall: Rect2 in chamber.walls:
		_barrier(body, chamber.at + wall.get_center(), wall.size, RISE)
	for side: int in [-1, 1]:
		for end: int in [-1, 1]:
			var corner := Vector2(side * 7.3, end * 7.55)
			_barrier(body, chamber.at + corner, Vector2(3.2, 2.7), 3.9)
	if not has_balcony(index):
		return
	var edge: Vector2 = balcony(index)
	var name: String = "Западный балкон" if edge.x < 0 else "Восточный балкон"
	SpirePlan._floor(
		root, Vector3(edge.x, 0, edge.y), Vector2(7, 12), "crown_view", name, false
	)
	for side: int in [-1, 1]:
		_barrier(body, edge + Vector2(0, side * 6), Vector2(7, 0.26), 1.24)
	_barrier(body, edge + Vector2(signf(edge.x) * 3.5, 0), Vector2(0.26, 12), 1.24)


static func _crossing(root: Node3D, body: StaticBody3D, level: int, col: int) -> void:
	var mid := Vector2(centre(col).x, CENTRE)
	var other: int = adjacent(level, col)
	var stairs: bool = other != level
	var title_now: String = "Переход между башнями"
	if stairs:
		title_now = "Лестница · Этажи %d и %d" % [mini(level, other) + 1, maxi(level, other) + 1]
	var y: float = (other - level) * RISE / 2
	SpirePlan._floor(
		root, Vector3(mid.x, y, mid.y), Vector2(3.6, RUN), "crown_link%d" % col, title_now, stairs
	)
	for side: int in [-1, 1]:
		var wall := Vector3(mid.x + side * 1.9, y + (4.0 if stairs else 0.65), mid.y)
		NorthPlan._box(body, wall, Vector3(0.2, 16.0 if stairs else 1.3, RUN))


static func survey(level: int) -> SchoolPaths:
	var root := Node3D.new()
	root.position.y = height(level)
	var solids := StaticBody3D.new()
	solids.collision_layer = 3
	root.add_child(solids)
	for room: int in range(COUNT):
		_room(root, solids, level, room)
	for column: int in range(COLUMNS):
		_crossing(root, solids, level, column)
	var paths := SchoolPaths.new(null, null, root, SchoolPaths.STEP)
	root.free()
	return paths
