class_name CloudIsland
extends RefCounted

## Walking, camera occlusion and art use the same local coordinates. Land
## consists of five terraces at one elevation, with the landing lane south.
const LAND: Array[Rect2] = [
	Rect2(-150, -226, 300, 22),
	Rect2(-188, -204, 376, 28),
	Rect2(-210, -176, 420, 190),
	Rect2(-185, 14, 370, 45),
	Rect2(-147, 59, 294, 25)
]
const LABYRINTH: Rect2 = Rect2(-95, -166, 190, 130)
const HALL: Rect2 = Rect2(-25, -196, 50, 30)
const COLUMNS: int = 19
const ROWS: int = 13
const BAY: float = 10.0
const COURT_WALL: float = 36.0
const HOUSE_NAMES: Array[String] = [
	"Дом музыки", "Ателье облаков", "Дом астронома", "Небесная библиотека",
	"Дом садовника", "Воздушная пекарня", "Клуб западного ветра", "Клуб восточного ветра"
]

var walls: Array[Transform3D] = []
var facade: Array[Transform3D] = []
var homes: Array[Vector3] = []
var trees: Array[Transform3D] = []
var lamps: Array[Transform3D] = []
var mills: Array[Transform3D] = []
var basins: Array[Transform3D] = []
var pennants: Array[Transform3D] = []
var towers: Array[Transform3D] = []
var gardens: Array[Transform3D] = []
var _solids: Array[Rect2] = []
var _low: Array[Rect2] = []


func _init() -> void:
	_courtyard()
	_maze()
	_country()


static func _pad(at: Vector3, width: float, depth: float) -> Rect2:
	var span := Vector2(width, depth)
	return Rect2(SchoolPaths.flat(at) - span * 0.5, span)


func _courtyard() -> void:
	for side: int in [-1, 1]:
		var sign_x: float = side * COURT_WALL
		# The arcade opens in all four directions. The three outer promenades
		# have parapets. The northern side joins the palace front itself.
		for offset: float in [-22.5, 22.5]:
			_low.append(_pad(Vector3(offset, 0, sign_x), 27, 1))
			_low.append(_pad(Vector3(sign_x, 0, offset), 1, 27))
			var garden := Transform3D(Basis.IDENTITY, Vector3(offset, 0, sign_x * 0.8))
			gardens.append(garden)
			_low.append(_pad(garden.origin + Vector3.FORWARD, 6, 6))
		for z: float in [-11, 11]:
			var pool := Vector3(26 * side, 0, z)
			basins.append(Transform3D(Basis.IDENTITY, pool))
			_low.append(_pad(pool, 5.2, 5.2))
		for x: float in [16, 54, 95, 137]:
			var flank := Vector3(side * x, 0, 81)
			pennants.append(Transform3D(Basis.IDENTITY, flank))
			_solids.append(_pad(flank, 1.4, 1.4))
		for z: float in [36, 12, -12, -36]:
			_tower(sign_x, z, 0.94, 1.17 if z < 0 else 0.88)
		_tower(side * 13, -35, 0.96, 1.15)
		_tower(side * 24, -36, 1.2, 1.49)
		_tower(side * 97, -36, 1.03, 1.22)
		_tower(side * 97, -166, 1.34, 1.38)
		for z: float in [-66, -101, -136]:
			_tower(side * 98, z, 0.8, 1.0)
		for x: float in [46, 69]:
			_tower(side * x, -36, 1.19, 1.07)
			_tower(side * x, -166, 1.14, 1.42)
		_tower(side * 25, -196, 1.34, 1.52)
		_tower(side * 12, -199, 1.09, 1.75)
	_tower(0, -202, 1.54, 2.04)
	for site: Vector3 in CloudPalace.SITES:
		_low.append(_pad(site, 2.6, 2.6))
	for bird: Vector3 in CloudCourt.ROOSTS:
		_low.append(_pad(bird, 2.1, 2.3))
	for neighbour: Vector3 in CloudPalace.VILLAGERS + SkyPost.SENTRIES:
		_low.append(_pad(neighbour, 0.9, 0.9))
	_low.append(_pad(CloudCourt.THRONE + Vector3.FORWARD * 1.6, 3.1, 5))


func _tower(x: float, z: float, width: float, height: float) -> void:
	var pose := Transform3D(Basis.from_scale(Vector3(width, height, width)), Vector3(x, 0, z))
	towers.append(pose)
	_solids.append(_pad(pose.origin, width * 6.5, width * 6.5))


func _wall(x: float, z: float, along_z: bool, exterior: bool = false) -> void:
	var rotation := Basis(Vector3.UP, PI / 2 if along_z else 0.0)
	var pose := Transform3D(rotation, Vector3(x, 0, z))
	if exterior:
		facade.append(pose)
	else:
		walls.append(pose)
	var size := Vector2(BAY + 0.6, 0.96)
	if along_z:
		size = Vector2(size.y, size.x)
	_solids.append(_pad(pose.origin, size.x, size.y))


func _maze() -> void:
	# A stable spanning tree joins every room. Open a few cross passages so
	# exploring a different wing can bring the player back to familiar ground.
	var rng := RandomNumberGenerator.new()
	rng.seed = 71308
	var regions: Array[int] = []
	var edges: Array[Vector2i] = []
	for row: int in range(ROWS):
		for col: int in range(COLUMNS):
			var cell: int = row * COLUMNS + col
			regions.append(cell)
			if col > 0:
				edges.append(Vector2i(cell, cell - 1))
			if row > 0:
				edges.append(Vector2i(cell, cell - COLUMNS))
	while edges:
		var pick: int = rng.randi_range(0, edges.size() - 1)
		var edge: Vector2i = edges[pick]
		edges[pick] = edges.back()
		edges.pop_back()
		var a: int = regions[edge.x]
		var b: int = regions[edge.y]
		if a != b:
			for i: int in range(regions.size()):
				if regions[i] == b:
					regions[i] = a
			continue
		if rng.randf() < 0.115:
			continue
		var along_z: bool = edge.x - edge.y == 1
		var centre := Vector2((edge.x % COLUMNS) * BAY - 90, -41 - floori(edge.x / float(COLUMNS)) * BAY)
		centre += Vector2.LEFT * 5 if along_z else Vector2.DOWN * 5
		if not _alcove(centre):
			_wall(centre.x, centre.y, along_z)
	for side: int in [-1, 1]:
		for row: int in range(ROWS):
			_wall(side * 95, -41 - row * BAY, true, true)
		for bay: int in range(1, 10):
			_wall(side * bay * BAY, -36, false, true)
			_wall(side * bay * BAY, -166, false, true)
		for row: int in range(3):
			_wall(side * 25, -171 - row * BAY, true, true)
	for bay: int in range(-2, 3):
		_wall(bay * BAY, -196, false, true)


func _alcove(centre: Vector2) -> bool:
	for i: int in range(3):
		var delta: Vector2 = (centre - SchoolPaths.flat(CloudPalace.TREASURES[i])).abs()
		if delta.x <= 5 and delta.y <= 10:
			return true
	return false


func _country() -> void:
	for villager: Vector3 in CloudPalace.VILLAGERS:
		var centre: Vector3 = villager + Vector3.FORWARD * 11
		homes.append(centre)
		for side: int in [-1, 1]:
			_solids.append(_pad(centre + Vector3(side * 6, 0, 0), 0.55, 12))
			_solids.append(_pad(centre + Vector3(side * 4, 0, 6), 4, 0.55))
		_solids.append(_pad(centre + Vector3.FORWARD * 6, 12, 0.55))
		_low.append(_pad(centre + Vector3.FORWARD * 4.8, 7.8, 2))
		_light(villager.x - 6, villager.z - 1)
		_light(villager.x + 6, villager.z - 1)
	for side: int in [-1, 1]:
		for z: int in [44, -80, -160]:
			var mill := Vector3((154 if z > 0 else 176) * side, 0, z)
			mills.append(Transform3D(Basis.IDENTITY, mill))
			_solids.append(_pad(mill, 7, 7))
		for x: int in [12, 30, 52, 86, 102, 122, 140]:
			_light(side * x, 51)
		for z: int in [41, 58, 76]:
			_light(side * 7, z)
		for z: int in [-52, -72, -92, -112, -132, -152, -172]:
			_light(side * 124, z)
		for x: int in range(44, 192, 19):
			for z: int in [19, 65, -189]:
				if z != 65 or x < 145:
					_tree(x * side, z)
		for x: int in [108, 139, 158, 194]:
			for z: int in range(-168, -52, 16):
				_tree(x * side, z)
		for x: int in range(40, 142, 20):
			_tree(x * side, -211)


func _tree(x: float, z: float) -> void:
	var angle: float = x * 0.36 + z
	var centre := Vector3(x + cos(angle) * 2.4, 0, z + sin(angle) * 2.4)
	var size: float = 0.85 + 0.38 * absf(cos(0.3 * angle))
	trees.append(Transform3D(Basis(Vector3.UP, angle).scaled(Vector3.ONE * size), centre))
	_solids.append(_pad(centre, 0.96, 0.96))


func _light(x: float, z: float) -> void:
	var centre := Vector3(x, 0, z)
	lamps.append(Transform3D(Basis.IDENTITY, centre))
	_low.append(_pad(centre, 0.54, 0.54))


func paths() -> SchoolPaths:
	var plan := Node3D.new()
	plan.position.y = Pilot.CEILING
	for rect: Rect2 in LAND:
		_region(plan, rect, "Воздушное королевство")
	for side: int in [-1, 1]:
		var town: String = "Западное предместье" if side < 0 else "Восточное предместье"
		var hamlet: float = -178 if side < 0 else 42
		_region(plan, Rect2(hamlet, -34, 136, 49), town, 2)
		var meadow: String = "Луг колокольчиков" if side < 0 else "Поле звёзд"
		_region(plan, Rect2(hamlet, 23, 136, 33), meadow, 2)
		var orchard: String = "Вишнёвый сад" if side < 0 else "Яблоневый сад"
		_region(plan, Rect2(-209 if side < 0 else 101, -175, 108, 122), orchard, 2)
	_region(plan, Rect2(-36, -36, 72, 72), "Королевский двор", 2)
	_region(plan, Rect2(-11, 36, 22, 48), "Южная пристань", 2)
	_region(plan, LABYRINTH, "Лабиринт ветров", 3, 8)
	for id: int in range(CloudGallery.NAMES.size()):
		var wing: int = id % 3
		var band: int = floori(id / 3.0)
		var left: float = [-95, -33, 33][wing]
		var z: float = [-76, -126, -166][band]
		var area := Rect2(left, z, 66 if wing == 1 else 62, 50 if band == 1 else 40)
		_region(plan, area, CloudGallery.NAMES[id], 4, 8)
	_region(plan, HALL, "Зал небесного свода", 4, 13)
	for i: int in range(homes.size()):
		_region(plan, _pad(homes[i], 12, 12), HOUSE_NAMES[i], 4, 5.65)
	_barriers(plan, _solids, SceneLayout.ACTOR | SceneLayout.LENS, 8)
	_barriers(plan, _low, SceneLayout.ACTOR, 1)
	var result := SchoolPaths.new(null, null, plan, 1.0)
	plan.free()
	return result


func _region(plan: Node3D, area: Rect2, title: String, rank: int = 1, ceiling: float = 0) -> void:
	var floor_piece := FloorRegion.new()
	floor_piece.zone = "cloud_court"
	floor_piece.location = title
	floor_piece.priority_order = rank
	if ceiling:
		floor_piece.indoor = true
		floor_piece.headroom = ceiling
		floor_piece.camera_reach = 3.6 if ceiling < 6 else 5.4
		floor_piece.camera_approach = 2.8
		floor_piece.camera_inset = 0.8
	plan.add_child(floor_piece)
	var at: Vector2 = area.get_center()
	NorthPlan._box(floor_piece, Vector3(at.x, 0, at.y), Vector3(area.size.x, 0.1, area.size.y))


func _barriers(plan: Node3D, walls_list: Array[Rect2], layers: int, height: float) -> void:
	var solid := StaticBody3D.new()
	solid.collision_layer = layers
	plan.add_child(solid)
	for rect: Rect2 in walls_list:
		var centre: Vector2 = rect.get_center()
		var size := Vector3(rect.size.x, height, rect.size.y)
		NorthPlan._box(solid, Vector3(centre.x, height / 2, centre.y), size)
