class_name LibraryLoft
extends Node3D

## The stair follows the west wall of the circular reading room. The
## shelves below the balcony and each side of the stair enclose a solid
## plinth, so the school compass can route both up and down in one survey.
const Art = preload("res://game/castle/library_loft_art.gd")
const CENTRE := Vector2(0, -37.4)
const HEIGHT: float = 3.8
const RADIUS: float = 5.85
const WIDTH: float = 3.18
const ARC: float = 1.025
const STEPS: int = 20
const INNER: float = RADIUS - WIDTH / 2
const OUTER: float = RADIUS + WIDTH / 2
const EAST: float = -2.85
const BACK: float = -5.48
const DOOR := Vector2(-5.18, -4.92)
const THRESHOLD: float = 0.43

var _built: bool = false


static func at_door(walker: Traveller) -> bool:
	var local: Vector2 = walker.point - CENTRE
	return (
		absf(local.x - DOOR.x) < 1.34 and local.y < DOOR.y + THRESHOLD
		and local.y >= BACK and walker.floor_y > 7.6
		and walker.paths.zone(walker.point, walker.secret_mask) == "library_upper"
	)


static func return_point() -> Vector2:
	return CENTRE + DOOR + Vector2.DOWN * 2.12


static func approach() -> PackedVector2Array:
	var trail := PackedVector2Array()
	for i: int in range(-2, STEPS + 1):
		var angle: float = ARC * (1.0 - float(i) / STEPS)
		trail.append(CENTRE + Vector2(-cos(angle), sin(angle)) * RADIUS)
	trail.append(return_point())
	trail.append(CENTRE + DOOR)
	return trail


## Construct the survey at instantiation. SchoolPaths reads the same
## shapes from the scene without ever adding it to a viewport.
func _init() -> void:
	var side := StaticBody3D.new()
	side.collision_layer = 3
	side.collision_mask = 0
	add_child(side)
	var tread: float = HEIGHT / STEPS
	var sweep: float = ARC / STEPS
	for index: int in range(STEPS):
		var angle: float = ARC - sweep * (index + 0.5)
		var y: float = (index + 0.5) * tread
		var centre := Vector3(-RADIUS * cos(angle), y, RADIUS * sin(angle))
		var step: FloorRegion = _surface("library_stair", "Винтовая лестница библиотеки")
		step.tread_count = 1
		step.rise = tread
		step.priority_order = 4 + index
		_box(step, centre, Vector3(WIDTH, 0.1, OUTER * sweep + 0.01), angle)
	for radius: float in [INNER, OUTER]:
		for i: int in range(6):
			var angle: float = ARC * (i + 0.5) / 6
			var centre := Vector3(-radius * cos(angle), HEIGHT / 2, radius * sin(angle))
			_box(side, centre, Vector3(0.13, HEIGHT + 1.85, radius * ARC / 6 + 0.04), angle)
	var top: FloorRegion = _surface("library_upper", "Верхняя галерея библиотеки")
	top.priority_order = 30
	var middle: float = (EAST - OUTER) / 2
	var span: float = EAST + OUTER
	_box(top, Vector3(middle, HEIGHT, BACK / 2), Vector3(span, 0.1, -BACK))
	for edge: float in [EAST, -OUTER]:
		_box(side, Vector3(edge, 2.95, BACK / 2), Vector3(0.16, 6, -BACK))
	_box(side, Vector3(middle, 3.4, BACK), Vector3(span, 7, 0.19))
	_box(side, Vector3((EAST - INNER) / 2, 2.95, 0), Vector3(EAST + INNER, 6, 0.16))
	for edge: int in [-1, 1]:
		var post := Vector3(DOOR.x + edge * 1.96, HEIGHT + 1.8, DOOR.y)
		_box(side, post, Vector3(0.86, 3.6, 0.36))
	# Keep the lens on the landing even when leaving with the doors behind you.
	var screen := StaticBody3D.new()
	screen.collision_layer = SceneLayout.LENS
	screen.collision_mask = 0
	add_child(screen)
	var cover := Vector3(middle, HEIGHT + 1.68, DOOR.y + 0.28)
	_box(screen, cover, Vector3(span, 3.38, 0.19))
	# A long reading desk and the little stool beneath the eastern balustrade.
	_box(side, Vector3(EAST - 0.48, HEIGHT + 0.51, -2.04), Vector3(0.96, 1.02, 1.95))
	_box(side, Vector3(-OUTER + 0.29, HEIGHT + 1.36, -2.19), Vector3(0.62, 2.72, 4.38))


func _surface(zone: String, caption: String) -> FloorRegion:
	var floor_region := FloorRegion.new()
	floor_region.zone = zone
	floor_region.location = caption
	floor_region.indoor = true
	floor_region.camera_reach = 3.25
	floor_region.camera_shoulder = 0.28
	floor_region.headroom = 5.7
	floor_region.roof_height = 7.1
	floor_region.collision_layer = 0
	floor_region.collision_mask = 0
	floor_region.monitoring = false
	floor_region.monitorable = false
	add_child(floor_region)
	return floor_region


static func _box(parent: Node3D, at: Vector3, size: Vector3, turn: float = 0) -> void:
	var bounds := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = size
	bounds.shape = box
	bounds.position = at
	bounds.rotation.y = turn
	parent.add_child(bounds)


func _ready() -> void:
	visibility_changed.connect(_refresh)
	_refresh()


func _refresh() -> void:
	if not is_visible_in_tree() or _built:
		return
	_built = true
	NorthArt.make(self, "library_stair", Art.stair)
	NorthArt.make(self, "library_gallery", Art.gallery)
	NorthArt.make(self, "library_embers", Art.embers, true)
	doorway(self, Vector3(DOOR.x, HEIGHT, DOOR.y), 0)


static func doorway(parent: Node3D, at: Vector3, turn: float) -> void:
	var door: MeshInstance3D = NorthArt.make(parent, "library_doors", Art.doors, true)
	door.position = at
	door.rotation.y = turn
