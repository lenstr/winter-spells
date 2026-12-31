class_name CrownHalls
extends Node3D

## The near rooms and the far landing of a staircase stay visible together.
## Inactive floors release their nodes, but keep the shared meshes.
var _rooms: Dictionary[int, Node3D] = {}
var _wonders: Dictionary[int, MeshInstance3D] = {}
var _lights: Dictionary[int, MeshInstance3D] = {}
var _wings: Dictionary[int, Node3D] = {}
var _last: Vector2 = Vector2.INF
var _level: int = -1


static func caption(level: int, room: int) -> String:
	if room == CrownPlan.school_door(level):
		var place: Dictionary = School.campus.places[CrownPlan.CLASSES[level]]
		return str(place.title)
	var note: int = CrownPlan.note_room(level, room)
	if note >= 0:
		return SpirePlan.NAMES[note]
	if level == 0 and room == CrownPlan.ENTRY:
		return "Во двор замка"
	return ""


static func _label(root: Node3D, words: String, at: Vector3) -> void:
	var signpost := Label3D.new()
	signpost.text = words
	signpost.font = SpellPage.BOLD
	signpost.position = at
	signpost.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	signpost.pixel_size = 0.0065
	signpost.font_size = 50
	signpost.outline_size = 12
	signpost.modulate = Color("fff3bf")
	signpost.outline_modulate = Color("251833")
	signpost.visibility_range_begin = 2.8
	signpost.visibility_range_end = 17
	root.add_child(signpost)


func build() -> void:
	var vista: MeshInstance3D = NorthArt.make(self, "crown_horizon", CrownArt.horizon)
	vista.position.z = CrownPlan.CENTRE


func _room(level: int, index: int) -> void:
	var id: int = level * CrownPlan.COUNT + index
	var hall: NorthPlan.Room = CrownPlan.hall(level, index)
	var root := Node3D.new()
	add_child(root)
	_rooms[id] = root
	root.position = Vector3(hall.at.x, CrownPlan.height(level), hall.at.y)
	var theme: int = CrownPlan.theme(level, index)
	var family: int = CrownPlan.COLLECTION[theme]
	var hue: Color = NorthArt.PALETTE[family]
	NorthArt.make(root, "crown_shell%d" % hall.doors, CrownArt.chamber.bind(hall))
	var glass: String = "crown_glass%d-%d" % [hall.doors, level % 5]
	var glass_tint: Color = SpireArt.BANNER[level % 5]
	NorthArt.make(root, glass, func(art: NorthArt) -> void: art.windows(hall, glass_tint), true)
	var cabinets: MeshInstance3D = NorthArt.make(
		root, "crown_shelves%d" % family, func(art: NorthArt) -> void: art.fittings(family, hue)
	)
	cabinets.scale = Vector3(0.91, 0.98, 0.703)
	if CrownPlan.has_balcony(index):
		var ledge: MeshInstance3D = NorthArt.make(root, "crown_balcony", CrownArt.balcony)
		ledge.position.x = signf(hall.at.x) * (CrownPlan.SPAN / 2 + 3.5)
		ledge.rotation.y = PI if hall.at.x < 0 else 0
	var nameplate: String = caption(level, index)
	if nameplate:
		var frame: MeshInstance3D = NorthArt.make(root, "spire_gate", SpireArt.passage, true)
		frame.position.z = -4.1 if index < CrownPlan.COLUMNS else 4.1
		_label(root, nameplate, frame.position + Vector3.UP * 4.75)
	elif index == CrownPlan.lantern(level):
		_label(root, "Подъёмник светлячков", Vector3.UP * 5.9)
	var exhibit: MeshInstance3D = NorthArt.make(
		root, "crown_orbit%d" % theme, CrownArt.orrery.bind(theme), true
	)
	exhibit.position.y = 3.8
	_wonders[id] = exhibit
	_lights[id] = NorthArt.make(root, "crown_spark", func(art: NorthArt) -> void:
		art._star(Vector3.UP * 5.57, Basis.IDENTITY, 0.75, art.GOLD)
	, true)
	var other: int = CrownPlan.adjacent(level, index % CrownPlan.COLUMNS)
	var up: bool = other > level
	if other != level and up == (index >= CrownPlan.COLUMNS):
		var marker: MeshInstance3D = NorthArt.make(
			root, "crown_arrow%d" % int(up), CrownArt.pennant.bind(up), true
		)
		marker.position = Vector3(3.13 if up else -3.13, 3.18, -8.48 if up else 8.48)
		marker.visibility_range_begin = 2.8
		if not up:
			marker.rotation.y = PI
		_label(root, "На %d-й этаж" % (other + 1), marker.position + Vector3.UP * 1.06)


func _bridge(level: int, column: int) -> void:
	var other: int = CrownPlan.adjacent(level, column)
	var id: int = maxi(level, other) * CrownPlan.COLUMNS + column
	if _wings.has(id):
		_wings[id].show()
		return
	var root: MeshInstance3D
	if other == level:
		root = NorthArt.make(self, "crown_bridge", CrownArt.bridge)
	else:
		root = NorthArt.make(self, "spire_stair", SpireArt.stair)
	root.position = Vector3(
		CrownPlan.centre(column).x, CrownPlan.height(maxi(level, other)), CrownPlan.CENTRE
	)
	if other != level:
		root.position.z -= (CrownPlan.RUN + SpirePlan.DEPTH) / 2
	_wings[id] = root


func _trim(level: int) -> void:
	for id: int in _rooms.keys():
		if absi(floori(id / float(CrownPlan.COUNT)) - level) > 1:
			_rooms[id].queue_free()
			_rooms.erase(id)
			_wonders.erase(id)
			_lights.erase(id)
	for root: Node3D in _wings.values():
		root.queue_free()
	_wings.clear()


func _stream(level: int, point: Vector2) -> void:
	if _level != level:
		_level = level
		_last = Vector2.INF
		_trim(level)
		for col: int in range(CrownPlan.COLUMNS):
			_bridge(level, col)
	for room: Node3D in _rooms.values():
		room.hide()
	var nearest: int = -1
	var closest: float = INF
	for index: int in range(CrownPlan.COUNT):
		var col: int = index % CrownPlan.COLUMNS
		var other: int = CrownPlan.adjacent(level, col)
		var upper: bool = index < CrownPlan.COLUMNS and other > level
		var lower: bool = index >= CrownPlan.COLUMNS and other < level
		var gap: float = point.distance_to(CrownPlan.centre(index))
		if gap > 41:
			continue
		for floor_index: int in [level, other]:
			if floor_index != level and not upper and not lower:
				continue
			var id: int = floor_index * CrownPlan.COUNT + index
			if _rooms.has(id):
				_rooms[id].show()
			elif gap < closest:
				nearest = id
				closest = gap
			if other == level:
				break
	if nearest >= 0:
		_room(floori(nearest / float(CrownPlan.COUNT)), nearest % CrownPlan.COUNT)
	else:
		_last = point


func advance(world: Stage, level: int) -> void:
	var point: Vector2 = world.traveller.point
	if _level != level or point.distance_squared_to(_last) > 4:
		_stream(level, point)
	for id: int in _rooms:
		if not _rooms[id].visible:
			continue
		var exhibit: MeshInstance3D = _wonders[id]
		var phase: float = world.time + id
		var lit: bool = id in world.save.crown_lights
		exhibit.position.y = (3.79 if lit else 3.06) + 0.19 * sin(phase * 2)
		exhibit.rotation.y = phase * (1.1 if lit else 0.53)
		_lights[id].visible = lit
		_lights[id].rotation.y = -phase
