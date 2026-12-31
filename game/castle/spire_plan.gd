@tool
class_name SpirePlan
extends RefCounted

## Four flights climb each terrace. The lateral doors change on every
## landing. The survey, compass, scenery and footsteps use this one plan.
const WIDTH: float = 18.0
const DEPTH: float = 16.0
const RUN: float = 12.0
const RISE: float = 8.0
const STEPS: int = 36
const BASE: Vector2 = Vector2(0, -180.5)
const SUMMIT: Vector2 = Vector2(0, -472.5)
const GATE: Vector2 = Vector2(-8.6, -1.65)
const CROSSINGS: Array[int] = [3, 5, 6, 2, 5, 3, 4, 6, 1, 7]
const NAMES: Array[String] = [
	"Медная лестница", "Библиотека высоты", "Галерея перьев", "Зал ласточек",
	"Каменные розы", "Сад ливней", "Чертог клёна", "Зал стрекоз",
	"Маяк туманов", "Комната штиля", "Палата бурь", "Галерея молний",
	"Стеклянный хор", "Чертог струн", "Серебряный гонг", "Палата затишья",
	"Малая полночь", "Часовня затмения", "Зал трёх лун", "Лунный архив",
	"Небесный порт", "Навигатор", "Палата парусов", "Зал дальних стран",
	"Зал янтаря", "Чертог кузнеца", "Дом саламандр", "Золотое пламя",
	"Первый снег", "Ледяное зеркало", "Палата мороза", "Галерея льдин",
	"Полярная звезда", "Зал туманностей", "Комната орбит", "Путь кометы",
	"Зал рассвета", "Палата лучей", "Небесный трон", "Венец зари"
]


static func tier(id: int) -> int:
	return 1 + floori(id / 4.0)


static func level(id: int) -> float:
	return NorthPlan.HEIGHT + RISE * tier(id)


static func centre(id: int) -> Vector2:
	var z: float = BASE.y - 6 - tier(id) * (DEPTH + RUN) + DEPTH * 0.5
	return Vector2((id % 4 - 1.5) * WIDTH, z)


static func hall(id: int) -> NorthPlan.Room:
	var row: int = tier(id) - 1
	var col: int = id % 4
	var doors: int = NorthPlan.SOUTH | NorthPlan.NORTH
	if col > 0 and CROSSINGS[row] & (1 << (col - 1)):
		doors |= NorthPlan.WEST
	if col < 3 and CROSSINGS[row] & (1 << col):
		doors |= NorthPlan.EAST
	var room := NorthPlan.Room.new(id, centre(id), Vector2(WIDTH, DEPTH), doors, NAMES[id])
	# Staggered screens form switchbacks. Keep the centre free for the compass.
	var sign_x: int = 1 if (row + col) % 2 else -1
	for side: int in [-1, 1]:
		var pattern: int = (row * 3 + col) % 5
		if pattern == 0 or (side == 1 and pattern <= 2):
			continue
		var length: float = 7.4 if pattern == 2 else 11.6
		var x: float = (WIDTH - length) * 0.5 * sign_x * side
		room.walls.append(Rect2(x - length / 2, side * 4.25 - 0.25, length, 0.5))
	return room


static func foyer() -> NorthPlan.Room:
	var doors: int = NorthPlan.SOUTH
	var room := NorthPlan.Room.new(-4, BASE, Vector2(WIDTH * 4, 12), doors, "Подножие Шпиля")
	for wall: Rect2 in room.walls:
		if wall.size.x > 70:
			room.walls.erase(wall)
			break
	for col: int in range(4):
		var x: float = centre(col).x
		room._wall(true, -6, x - 9, 7.2)
		room._wall(true, -6, x + 1.8, 7.2)
	return room


static func _floor(
	root: Node3D, at: Vector3, size: Vector2, zone: String, title: String, stairs: bool
) -> FloorRegion:
	var walk := FloorRegion.new()
	walk.position = at
	walk.zone = zone
	walk.location = title
	walk.priority_order = 7
	walk.indoor = true
	walk.headroom = 7.7
	if stairs:
		walk.rise = RISE
		walk.tread_count = STEPS
		walk.camera_reach = 3.8
		walk.camera_lift = 0.66
		walk.camera_shoulder = 0
	root.add_child(walk)
	NorthPlan._box(walk, Vector3.ZERO, Vector3(size.x, 0.1, size.y))
	return walk


static func _build(root: Node3D, room: NorthPlan.Room) -> void:
	var id: int = room.id
	var elevation: float = level(id) if id >= 0 else NorthPlan.HEIGHT
	var at := Vector3(room.at.x, elevation, room.at.y)
	var zone: String = "spire%d" % id if id >= 0 else "spire_base"
	_floor(root, at, room.size, zone, room.title, false)
	var body := StaticBody3D.new()
	body.position = at
	body.collision_layer = 3
	root.add_child(body)
	for wall: Rect2 in room.walls:
		var mid: Vector2 = wall.get_center()
		NorthPlan._box(body, Vector3(mid.x, 4, mid.y), Vector3(wall.size.x, 8, wall.size.y))
	if id < 0:
		return
	var mid_z: float = (RUN + DEPTH) * 0.5
	var mid_step := Vector3(0, -RISE * 0.5, mid_z)
	var title: String = "Шпиль · Подъём на ярус %d" % tier(id)
	_floor(root, at + mid_step, Vector2(3.6, RUN), "spire_step%d" % id, title, true)
	for side: int in [-1, 1]:
		var wall := Vector3(1.9 * side, 4 - RISE / 2, mid_z)
		NorthPlan._box(body, wall, Vector3(0.2, RISE + 8, RUN))


static func _terrace(root: Node3D) -> void:
	var at := Vector3(SUMMIT.x, level(39), SUMMIT.y)
	var surface: FloorRegion = _floor(
		root, at, Vector2(WIDTH * 4, 12), "spire_sky", "Балкон над облаками", false
	)
	surface.weather_cover = 1
	var body := StaticBody3D.new()
	body.position = at
	body.collision_layer = 3
	root.add_child(body)
	NorthPlan._box(body, Vector3(0, 0.6, -6), Vector3(72, 1.2, 0.26))
	for side: int in [-1, 1]:
		NorthPlan._box(body, Vector3(side * 36, 0.6, 0), Vector3(0.26, 1.2, 12))


static func register(layout: SceneLayout) -> void:
	var root := Node3D.new()
	_build(root, foyer())
	_terrace(root)
	for id: int in range(NAMES.size()):
		_build(root, hall(id))
	layout.add_scene(root)
	root.free()
