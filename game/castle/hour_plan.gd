class_name HourPlan
extends RefCounted

## Each bit opens the next hall along a row or towards the next time of day.
## The two sides of each doorway, the survey and the map use the same edges.
const ACROSS: Array[int] = [0b1111, 0b1101, 0b1011, 0b1111]
const ONWARD: Array[int] = [0b10101, 0b01010, 0b10101]
const COLUMNS: int = 5
const ENTRY: int = 2
const READING: int = 16
const HEIGHT: float = 4.0
const SPAN: float = 18.0
const DAWN := Vector2(0, -450)
const EXIT := DAWN + Vector2.DOWN * 9
const TIMES: Array[String] = ["Утро", "День", "Вечер", "Ночь"]
const NAMES: Array[String] = [
	"Оранжерея росы", "Зал певчих чайников", "Сердце часов", "Солнечная почта", "Мельница туманов",
	"Сад бумажных птиц", "Зал воздушных шаров", "Рыночная площадь", "Студия живых красок",
	"Зал медовых сот", "Театр теней", "Зал медных струн", "Бальный зал", "Мастерская фонарей",
	"Пристань заката", "Кристальная пещера", "Читальня снов", "Зал звёздного дождя",
	"Зимняя беседка", "Маяк полуночи"
]


static func row(index: int) -> int:
	return floori(float(index) / COLUMNS)


static func hall(index: int) -> NorthPlan.Room:
	var col: int = index % COLUMNS
	var line: int = row(index)
	var centre: Vector2 = DAWN + Vector2(col - 2, -line) * SPAN
	var doors: int = 0
	if col > 0 and ACROSS[line] & (1 << (col - 1)):
		doors |= NorthPlan.WEST
	if ACROSS[line] & (1 << col):
		doors |= NorthPlan.EAST
	if line < ONWARD.size() and ONWARD[line] & (1 << col):
		doors |= NorthPlan.NORTH
	if index == ENTRY or (line > 0 and ONWARD[line - 1] & (1 << col)):
		doors |= NorthPlan.SOUTH
	return NorthPlan.Room.new(index, centre, Vector2.ONE * SPAN, doors, NAMES[index])


static func survey() -> SchoolPaths:
	var root := Node3D.new()
	root.position.y = HEIGHT
	var body := StaticBody3D.new()
	body.collision_layer = 3
	root.add_child(body)
	for index: int in range(NAMES.size()):
		var room: NorthPlan.Room = hall(index)
		var at := Vector3(room.at.x, 0, room.at.y)
		SpirePlan._floor(root, at, room.size, "hour%d" % index, room.title, false)
		for wall: Rect2 in room.walls:
			_box(body, room.at + wall.get_center(), wall.size)
		for side: int in [-1, 1]:
			for end: int in [-1, 1]:
				_box(body, room.at + Vector2(side, end) * 7, Vector2(4, 4))
	# The dial and its hands stand in front of the masonry. Keep the
	# camera in front of them even when the new view starts at the door.
	_box(body, EXIT, Vector2(3.6, 0.24))
	var lenses := StaticBody3D.new()
	lenses.collision_layer = SceneLayout.LENS
	root.add_child(lenses)
	_box(lenses, EXIT + Vector2.UP * 0.91, Vector2(4, 0.16))
	_box(lenses, hall(READING).at + Vector2.UP * 8.09, Vector2(3.4, 0.16))
	var paths := SchoolPaths.new(null, null, root, SchoolPaths.STEP)
	root.free()
	return paths


static func _box(body: StaticBody3D, at: Vector2, width: Vector2) -> void:
	NorthPlan._box(body, Vector3(at.x, 4, at.y), Vector3(width.x, 8, width.y))
