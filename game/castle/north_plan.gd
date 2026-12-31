@tool
class_name NorthPlan
extends RefCounted

## Each side has five cross galleries. The two lanes beside the towers
## return to the same bridge, so a closed treasury is never a shortcut.
const WEST: int = 1
const EAST: int = 2
const NORTH: int = 4
const SOUTH: int = 8
const HEIGHT: float = 9.0
const WIDTH: float = 18.0
const DEPTH: float = 25.0
const ENTRANCE: float = -95.5
const CABINET: Vector3 = Vector3(1.74, 3.8, 2.66)
const CORNER: Vector3 = Vector3(7.98, 0, 10.83)
## Cell order on the four sheets of the atlas. Saved lights, riddles and
## keys belong to the exhibits, so moving a room never changes a reward.
const EXHIBITS: Array[int] = [
	12, 27, 6, 39, 20, 37, 11, 30, 0, 14, 25, 36, 16, 31, 9, 38, 19, 28, 21, 24,
	1, 13, 5, 3, 10, 33, 15, 2, 8, 17, 35, 7, 18, 34, 4, 32, 22, 26, 29, 23
]
const LOCKS: Array[int] = [3, 23, 39]
const KEYS: Array[int] = [5, 3, 23]
const PASS_BITS: Array[int] = [8192, 16384, 32768]
const NAMES: Array[String] = [
	"Медный меридиан", "Сад маятников", "Зал вечерних писем", "Тайник часовщика",
	"Читальня дождя", "Серебряное пряло", "Музей комет", "Сад под стеклом",
	"Зал моделей", "Карты ветров", "Студия витражей", "Архив сновидений",
	"Западная аркада", "Кузница звёзд", "Зал колоколов", "Палата инея",
	"Птичий чердак", "Оранжерея сумерек", "Башня фонарей", "Лунный циферблат",
	"Хор раковин", "Облачная пристань", "Зал синих свечей", "Тайник певчей раковины",
	"Утренний перезвон", "Мастерская ключей", "Шёлковый сад", "Чертоги эха",
	"Хранилище семян", "Лунный прилив", "Синяя типография", "Зал воздушных змеев",
	"Восточная аркада", "Сад метеоров", "Золотая пасека", "Зал жемчужин",
	"Капелла ветра", "Зимняя почта", "Башня рассвета", "Тайник первой зари"
]
const THEMES: Array[int] = [
	0, 0, 1, 0, 1, 2, 3, 4, 5, 6, 2, 1, 6, 3, 7, 2, 5, 4, 7, 0,
	7, 5, 3, 7, 7, 0, 4, 6, 4, 2, 1, 5, 6, 3, 4, 2, 6, 1, 0, 3
]
const ICONS: Array[String] = ["hourglass", "scroll", "pearl", "star8", "spring", "wing", "wind", "bells"]


class Room:
	var id: int
	var at: Vector2
	var size: Vector2
	var doors: int
	var title: String
	var walls: Array[Rect2] = []
	var focus: Vector2

	func _init(index: int, centre: Vector2, span: Vector2, exits: int, label: String) -> void:
		id = index
		at = centre
		size = span
		doors = exits
		title = label
		if id >= 0:
			focus = Vector2(-3.65 if id % 2 else 3.65, -3.6)
		for edge: int in [WEST, EAST, NORTH, SOUTH]:
			var across: bool = edge in [NORTH, SOUTH]
			var width: float = span.x if across else span.y
			var offset: float = (span.y if across else span.x) * 0.5
			if edge in [WEST, NORTH]:
				offset = -offset
			if exits & edge:
				var half: float = (width - 3.6) * 0.5
				_wall(across, offset, -width * 0.5, half)
				_wall(across, offset, 1.8, half)
			else:
				_wall(across, offset, -width * 0.5, width)

	func _wall(across: bool, offset: float, start: float, length: float) -> void:
		if length < 0.01:
			return
		if across:
			walls.append(Rect2(start, offset - 0.12, length, 0.24))
		else:
			walls.append(Rect2(offset - 0.12, start, 0.24, length))

	func zone() -> String:
		return "north%d" % id if id >= 0 else "north_walk"

	func origin() -> Vector3:
		return Vector3(at.x, HEIGHT, at.y)

	func entrance() -> Vector2:
		return at - Vector2(signf(at.x) * WIDTH * 0.5, 0)


static func room(index: int) -> Room:
	var cell: int = EXHIBITS.find(index)
	var side: int = -1 if cell < 20 else 1
	var col: int = cell % 4
	var row: int = floori((cell % 20) / 4.0)
	var centre: Vector2 = Vector2(side * (47 + WIDTH * col), ENTRANCE - DEPTH * row)
	var exits: int = 0
	if col < 3 and not (row == 2 and col == 1):
		exits |= WEST if side < 0 else EAST
	if (col > 0 and not (row == 2 and col == 2)) or (col == 0 and row in [0, 3]):
		exits |= EAST if side < 0 else WEST
	if row < 4 and _north_exit(cell):
		exits |= NORTH
	if row > 0 and _north_exit(cell - 4):
		exits |= SOUTH
	return Room.new(index, centre, Vector2(WIDTH, DEPTH), exits, NAMES[index])


static func _north_exit(cell: int) -> bool:
	if EXHIBITS[cell] in LOCKS or EXHIBITS[cell + 4] in LOCKS:
		return false
	return cell % 20 not in [1, 6, 9, 14]


static func rooms() -> Array[Room]:
	var result: Array[Room] = []
	for i: int in range(NAMES.size()):
		result.append(room(i))
	for side: int in [-1, 1]:
		var exits: int = NORTH | SOUTH | WEST
		if side < 0:
			exits |= EAST
		var name: String = "Вестибюль механиков" if side < 0 else "Галерея струн"
		result.append(Room.new(-1, Vector2(33 * side, -77.96), Vector2(10, 10), exits, name))
		result.append(Room.new(-2, Vector2(33 * side, -86.73), Vector2(4, 7.54), NORTH | SOUTH, name))
	result.append(Room.new(-3, Vector2(0, -170.5), Vector2(76, 8), WEST | EAST | NORTH, "Мост двух лун"))
	return result


static func _box(body: Node3D, centre: Vector3, size: Vector3) -> void:
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = size
	var collider: CollisionShape3D = CollisionShape3D.new()
	collider.position = centre
	collider.shape = shape
	body.add_child(collider)


static func _barrier(root: Node3D, at: Vector2, slot: int) -> void:
	var panel: WorldPiece = WorldPiece.new()
	panel.position = Vector3(at.x, HEIGHT, at.y)
	panel.unlock_mask = PASS_BITS[slot]
	root.add_child(panel)
	var body: StaticBody3D = StaticBody3D.new()
	body.collision_layer = 3
	panel.add_child(body)
	_box(body, Vector3.UP * 2.8, Vector3(0.44, 5.6, 3.8))


## Feed the same floor plans into the editor's route bake and runtime.
static func register(layout: SceneLayout) -> void:
	var root: Node3D = Node3D.new()
	for hall: Room in rooms():
		var walk: FloorRegion = FloorRegion.new()
		walk.position = hall.origin()
		walk.zone = hall.zone()
		walk.location = hall.title
		walk.indoor = true
		walk.priority_order = 7
		walk.headroom = 7.7
		root.add_child(walk)
		_box(walk, Vector3.ZERO, Vector3(hall.size.x, 0.1, hall.size.y))
		var body: StaticBody3D = StaticBody3D.new()
		body.position = walk.position
		body.collision_layer = 3
		root.add_child(body)
		for wall: Rect2 in hall.walls:
			var at: Vector2 = wall.get_center()
			_box(body, Vector3(at.x, 4, at.y), Vector3(wall.size.x, 8, wall.size.y))
		if hall.id >= 0:
			_box(body, Vector3(hall.focus.x, 0.75, hall.focus.y), Vector3(2.2, 1.5, 2.2))
			for side: int in [-1, 1]:
				for end: int in [-1, 1]:
					var base: Vector3 = CORNER * Vector3(side, 1, end)
					_box(body, base + Vector3.UP * CABINET.y * 0.5, CABINET)
		if hall.id in LOCKS:
			_barrier(root, hall.entrance(), LOCKS.find(hall.id))
	# The former west entrance of the music tower now faces the rock.
	var end: StaticBody3D = StaticBody3D.new()
	end.collision_layer = 3
	root.add_child(end)
	_box(end, Vector3(28, HEIGHT + 3, ENTRANCE), Vector3(0.32, 6, 4))
	layout.add_scene(root)
	root.free()
