class_name WorkshopDecor
extends Node3D

## Each installation belongs to an authored, streamed interior. Keep the
## decoration out of the loading screen and off the collision and quest maps.
const Art = preload("res://game/castle/workshop_ornaments.gd")
const SPANS: Array[float] = [3.96, 4.0, 11.0, 3.0, 11.96, 3.8, 19.0]
const DISTANCE: float = 13.0
const BAKERY: int = 7
const ARCHIVE: int = 6
const CLOCK: int = 5

var _stage: Stage
var _nearby: Array[SchoolSector] = []
var _rooms: Dictionary[SchoolSector, Installation] = {}


class Installation extends Node3D:
	var motions: Array[Mobile] = []


class Mobile:
	var node: Node3D
	var origin: Transform3D
	var phase: float
	var rate: float
	var axis: Vector3
	var swing: float
	var lift: float

	func animate(seconds: float) -> void:
		var angle: float = seconds * rate + phase
		var turn: float = sin(angle) * swing if swing > 0 else angle
		node.basis = origin.basis * Basis(axis, turn)
		node.position.y = origin.origin.y + lift * sin(angle * 1.4)


func setup(stage: Stage) -> void:
	_stage = stage
	for sector: SchoolSector in stage.wings.sectors:
		var key: String = sector.key
		var wing: bool = key.left(-1) in ["west", "east"] and key.right(1).is_valid_int()
		if wing or key.begins_with("workshop"):
			sector.visibility_changed.connect(_watch.bind(sector))
			_watch(sector)


func _watch(sector: SchoolSector) -> void:
	if sector.is_visible_in_tree():
		_nearby.append(sector)
	else:
		_nearby.erase(sector)


func _process(_delta: float) -> void:
	if _nearby.is_empty():
		return
	var at: Vector3 = _stage.traveller.hero.position
	var next: SchoolSector
	var nearest: float = INF
	for sector: SchoolSector in _nearby:
		var centre: Vector3 = sector.global_position
		if sector.key.ends_with("6") and not sector.key.begins_with("workshop"):
			centre = sector.to_global(Vector3.FORWARD * SPANS[6] * 0.5)
		var distance: float = centre.distance_to(at)
		var near: bool = distance < DISTANCE and not _stage.flight.active and not _stage.depths.active
		if _rooms.has(sector):
			var room: Installation = _rooms[sector]
			room.visible = near
			if near:
				for mobile: Mobile in room.motions:
					mobile.animate(_stage.time)
		elif near and distance < nearest:
			nearest = distance
			next = sector
	if next:
		_install(next)


func _install(sector: SchoolSector) -> void:
	var room: Installation = Installation.new()
	room.name = "Подвесные украшения"
	sector.add_child(room)
	_rooms[sector] = room
	if not sector.key.begins_with("workshop"):
		_gallery(room, sector.key)
		return
	var index: int = sector.key.trim_prefix("workshop").to_int()
	match index:
		0:
			_post(room)
		1:
			_atlas(room)
		2:
			_organ(room)
		3:
			_tea(room)
		4:
			_glasshouse(room)
		CLOCK:
			_clocks(room)
		ARCHIVE:
			_books(room)
		BAKERY:
			_bakery(room)


func _place(
	parent: Node3D, key: String, draw: Callable, at: Vector3, lit: bool = false
) -> MeshInstance3D:
	var part: MeshInstance3D = NorthArt.make(parent, "workshop/" + key, draw, lit)
	part.position = at
	# When the camera turns under a hanging decoration, keep the hero in view.
	part.visibility_range_begin = 2.4
	return part


func _move(
	part: Node3D, axis: Vector3, speed: float, phase: float, swing: float, lift: float = 0
) -> void:
	var item: Mobile = Mobile.new()
	item.node = part
	item.origin = part.transform
	item.axis = axis
	item.rate = speed
	item.phase = phase
	item.swing = swing
	item.lift = lift
	var room: Installation = part.get_parent() as Installation
	room.motions.append(item)
	item.animate(_stage.time)


func _hang(room: Node3D, at: Vector3, height: float) -> void:
	var cord: MeshInstance3D = _place(room, "cord", Art.string, at)
	cord.scale.y = height - at.y


func _lamp(room: Node3D, at: Vector3, height: float) -> void:
	_hang(room, at, height)
	var lamp: MeshInstance3D = _place(room, "lantern", Art.lantern, at, true)
	_move(lamp, Vector3.UP, 0.64, at.x, 0.32)
	if not PhoneGraphics.enabled and not _stage.save.economy:
		var glow: OmniLight3D = OmniLight3D.new()
		glow.light_color = Color("ffaf5d")
		glow.light_energy = 0.43
		glow.omni_range = 3.42
		room.add_child(glow)
		glow.position = at


func _post(room: Node3D) -> void:
	for i: int in range(6):
		var at: Vector3 = Vector3(-5.1 + 1.48 * i, 2.63 + 0.28 * cos(i), 2.93 + 0.6 * sin(i))
		var parcel: MeshInstance3D = _place(room, "letter", Art.letter, at)
		parcel.rotation.y = PI - 0.34
		parcel.rotation.z = 0.26 * cos(i)
		_move(parcel, Vector3.RIGHT, 1.64, i * 0.9, 0.2, 0.21)
	for x: float in [-5.62, 5.62]:
		_lamp(room, Vector3(x, 2.64, -2.05), 5.9)


func _atlas(room: Node3D) -> void:
	var orbit: MeshInstance3D = _place(room, "orbit", Art.chart, Vector3(-3.11, 2.1, -3.5))
	orbit.rotation.x = 0.46
	orbit.rotation.z = -0.22
	_move(orbit, Vector3.UP, 0.205, 0, 0)
	_lamp(room, Vector3(3.41, 2.54, -3.05), 5.9)


func _organ(room: Node3D) -> void:
	_place(room, "pipes", Art.pipes, Vector3.ZERO)
	for side: int in [-1, 1]:
		for i: int in range(3):
			var at: Vector3 = Vector3((2.3 + i * 0.83) * side, 1.54 + 0.268 * i, -3.27)
			var note: MeshInstance3D = _place(room, "note", Art.note, at, true)
			_move(note, Vector3.BACK, 1.2 + i * 0.28, side * 0.81 + i * 0.46, 0.38, 0.22)


func _tea(room: Node3D) -> void:
	for i: int in range(4):
		var phase: float = TAU * i / 4
		var at: Vector3 = Vector3(4.26 + cos(phase), 2.11 + 0.48 * i, 3.23 + sin(phase))
		var cup: MeshInstance3D = _place(room, "cup", Art.teacup, at)
		cup.rotation.y = -0.79
		_move(cup, Vector3.BACK, 1.38, phase, 0.16, 0.153)
	for x: float in [-5.93, 2.34, 6.07]:
		_lamp(room, Vector3(x, 2.55, 3.56), 5.91)


func _glasshouse(room: Node3D) -> void:
	for i: int in range(6):
		var at: Vector3 = Vector3(-4.22 + 0.64 * (i % 3), 3.27 + 0.28 * cos(i), -3.22 + 1.42 * i)
		_hang(room, at, 5.9)
		var basket: MeshInstance3D = _place(room, "planter", Art.flowerpot, at)
		_move(basket, Vector3.UP, 0.45, i * 3.2, 0.34)


func _clocks(room: Node3D) -> void:
	_place(room, "clock_frame", Art.frame, Vector3.ZERO)
	for side: int in [-1, 1]:
		var at: Vector3 = Vector3(side * 3.21, 3.48, -4.13)
		var large: MeshInstance3D = _place(room, "large", Art.cog.bind(16), at)
		_move(large, Vector3.BACK, 0.275 * side, 0, 0)
		var small: MeshInstance3D = _place(room, "small", Art.cog.bind(10), at + Vector3.DOWN * 1.53)
		small.scale = Vector3.ONE * 0.625
		_move(small, Vector3.BACK, -0.44 * side, 0.15, 0)
		var weight: MeshInstance3D = _place(
			room, "weight", Art.weight, Vector3(side * 2.87, 4.71, -2.2), true
		)
		_move(weight, Vector3.BACK, 2.1, 0.0 if side > 0 else PI, 0.32)
		_hang(room, weight.position, 6.76)


func _books(room: Node3D) -> void:
	for i: int in range(6):
		var at: Vector3 = Vector3(3.4 - i * 1.71, 2.56 + 0.23 * cos(i), 1.87 + 0.125 * i)
		var volume: MeshInstance3D = _place(room, "book", Art.book, at)
		volume.rotation = Vector3(0.89, 1.24, 0.45 * sin(i))
		_move(volume, Vector3.FORWARD, 1.13, i, 0.32, 0.19)
	_lamp(room, Vector3(0, 2.7, -1.98), 5.34)


func _bakery(room: Node3D) -> void:
	_place(room, "bakery_rack", Art.bakery_rack, Vector3.ZERO)
	_place(room, "canopy", Art.canopy, Vector3.ZERO).visibility_range_begin = 3.1
	for side: int in [-1, 1]:
		for i: int in range(3):
			var at: Vector3 = Vector3(1.7 * side, 3.15 if i == 1 else 2.87, (i - 1) * 1.6)
			var biscuit: MeshInstance3D = _place(room, "sweet%d" % (i % 2), Art.sweet.bind(i % 2), at)
			biscuit.rotation.y = -side * PI / 2
			_move(biscuit, Vector3.UP, 0.87, i + side * 0.49, 0.49)
	for x: float in [-4.7, 4.7]:
		_lamp(room, Vector3(x, 2.94, 0), 5.1)


func _gallery(room: Node3D, key: String) -> void:
	var index: int = key.right(1).to_int()
	var west: bool = key.begins_with("west")
	var span: float = SPANS[index]
	var count: int = 3 if span > 9 else 1
	for i: int in range(count):
		var fraction: float = (i + 0.5) / count
		var at: Vector3 = Vector3(0, 5.0 * fraction if index == 2 else 0.0, -span * fraction)
		var arch: MeshInstance3D = _place(room, "arch" + key.left(1), Art.arch.bind(west), at)
		arch.visibility_range_begin = 3.3
