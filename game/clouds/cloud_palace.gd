class_name CloudPalace
extends Node3D

## Shrine 4 is retired. Its old number stays vacant in saved games.
const SITES: Array[Vector3] = [
	Vector3(-16, 0, 13), Vector3(16, 0, 13),
	Vector3(-16, 0, 0), Vector3(16, 0, 0),
	Vector3(-16, 0, -13), Vector3(16, 0, -13)
]
const VILLAGERS: Array[Vector3] = [
	Vector3(-64, 0, 0), Vector3(64, 0, 0),
	Vector3(-112, 0, -32), Vector3(112, 0, -32),
	Vector3(-128, 0, 0), Vector3(128, 0, 0),
	Vector3(-160, 0, -32), Vector3(160, 0, -32)
]
const TREASURES: Array[Vector3] = [
	Vector3(-70, 0, -61), Vector3(70, 0, -96), Vector3(-40, 0, -141),
	Vector3(0, 0, -179), Vector3(-112, 0, 44), Vector3(112, 0, 44)
]

var _island := CloudIsland.new()
var _emblems: Dictionary[int, MeshInstance3D] = {}
var _lights: Dictionary[int, MeshInstance3D] = {}
var _towers: MultiMeshInstance3D
var _sails: Array[MeshInstance3D] = []
var _grounds: Node3D
var _corridors: Node3D
var _elapsed: float = 0.0
var _lit: int = 0


func build() -> void:
	if not _emblems.is_empty():
		return
	var art := CloudDistrict.new()
	_grounds = Node3D.new()
	_corridors = Node3D.new()
	add_child(_grounds)
	add_child(_corridors)
	_landscape(art)
	_interior(art)
	_grounds.add_child(art.single("court", art.court))
	var keel: MeshInstance3D = art.single("keel", art.keel)
	keel.scale = Vector3(2.2, 1.55, 2.2)
	_grounds.add_child(keel)
	_walls(art)
	_skyline(art)
	for i: int in range(SITES.size()):
		if i == 4:
			continue
		var crest: MeshInstance3D = art.single("sign%d" % i, art.symbol.bind(i))
		crest.position = SITES[i] + Vector3.UP * 1.6
		_grounds.add_child(crest)
		_emblems[i] = crest
		var halo: MeshInstance3D = art.single("halo", art.halo)
		halo.position = SITES[i]
		halo.visible = (_lit & (1 << i)) != 0
		_grounds.add_child(halo)
		_lights[i] = halo
	animate(0.0)


func paths() -> SchoolPaths:
	return _island.paths()


func _landscape(art: CloudDistrict) -> void:
	_grounds.add_child(art.single("land", art.land))
	_grounds.add_child(art.repeat("pennants", art.pennant, _island.pennants))
	_grounds.add_child(art.repeat("fountains", art.fountain, _island.basins))
	var workshop := CloudHomes.new()
	for i: int in range(_island.homes.size()):
		var house: MeshInstance3D = workshop.single("workshop%d" % i, workshop.house.bind(i))
		house.position = _island.homes[i]
		_grounds.add_child(house)
	_grounds.add_child(art.repeat("lamps", art.lamp, _island.lamps))
	_grounds.add_child(art.repeat("mills", art.mill, _island.mills))
	for mill: Transform3D in _island.mills:
		var sail: MeshInstance3D = art.single("sails", art.sails)
		sail.position = mill.origin + Vector3(0, 10, 4.12)
		_grounds.add_child(sail)
		_sails.append(sail)
	for side: int in [-1, 1]:
		# Batch each grove on its own. From the town, the orchard on the
		# other side of the palace can then be culled as a single unit.
		for north: bool in [true, false]:
			var grove: Array[Transform3D] = []
			for tree: Transform3D in _island.trees:
				if tree.origin.x * side > 0 and (tree.origin.z < 0) == north:
					grove.append(tree)
			var trees: MultiMeshInstance3D = art.repeat("orchard", art.blossom, grove)
			trees.visibility_range_end = 241 if north else 265
			_grounds.add_child(trees)
		var flowers: Array[Transform3D] = []
		for i: int in range(135):
			var x: float = side * (44 + fmod(21.3 * i, 101))
			var z: float = 25 + fmod(13.45 * i, 25.0)
			flowers.append(Transform3D(Basis(Vector3.UP, i * 1.8), Vector3(x, 0, z)))
		var patch: MultiMeshInstance3D = art.repeat("meadow", art.bouquet, flowers)
		patch.visibility_range_end = 148
		_grounds.add_child(patch)


func _interior(art: CloudDistrict) -> void:
	CloudGallery.new().decorate(_corridors, _island.walls)
	var vault: MeshInstance3D = art.single("vault", art.vault)
	vault.position.z = CloudIsland.LABYRINTH.get_center().y
	add_child(vault)
	var observatory: MeshInstance3D = art.single("observatory", art.observatory)
	observatory.position.z = CloudIsland.HALL.get_center().y
	add_child(observatory)
	var outer: Callable = art.passage.bind(true, art.AZURE)
	add_child(art.repeat("facade", outer, _island.facade))
	for sector: int in [-1, 0, 1]:
		var hue: Color = CloudDistrict.gallery_colour(sector * 60)
		var walls: Array[Transform3D] = []
		for pose: Transform3D in _island.walls:
			if CloudDistrict.gallery_colour(pose.origin.x) == hue:
				walls.append(pose)
		_corridors.add_child(art.repeat("passage%d" % sector, art.passage.bind(false, hue), walls))


func _walls(art: CloudOrnaments) -> void:
	var bays: Array[Transform3D] = []
	var gates: Array[Transform3D] = []
	for i: int in range(4):
		var facing := Basis(Vector3.UP, PI + i * PI / 2)
		for x: float in [-31.5, -22.5, -13.5, 13.5, 22.5, 31.5]:
			var centre: Vector3 = facing * Vector3(x, 0, -36)
			bays.append(Transform3D(facing, centre))
		var gate := Transform3D(facing, facing * Vector3(0, 0, -36))
		gates.append(gate.scaled_local(Vector3(1, 1.38 if i == 2 else 1.0, 1)))
	_grounds.add_child(art.repeat("arcade", art.arcade, bays))
	_grounds.add_child(art.repeat("gate", art.gateway, gates))
	_grounds.add_child(art.repeat("garden", art.garden, _island.gardens))


func _skyline(art: CloudOrnaments) -> void:
	var floating: Array[Transform3D] = []
	for side: int in [-1, 1]:
		floating.append(_spire(side * 41, 12, 22, 0.62, 0.58))
		floating.append(_spire(side * 46, 13, -7, 0.88, 0.94))
		floating.append(_spire(side * 39, 19, -39, 0.64, 0.67))
		floating.append(_spire(side * 133, 16, -114, 0.9, 0.68))
	# The body of the tallest spire starts above the ceiling, keeping the
	# entire floor plan beneath it accessible from the courtyard.
	var skyline := _island.towers.duplicate()
	skyline.append(_spire(0, 23, -63, 1.85, 1.18))
	_grounds.add_child(art.repeat("tower", art.tower, skyline))
	_towers = art.repeat("tower", art.tower, floating)
	_grounds.add_child(_towers)


func _spire(x: float, y: float, z: float, width: float, height: float) -> Transform3D:
	var shape := Basis.from_scale(Vector3(width, height, width))
	return Transform3D(shape, Vector3(x, y, z))


func light(index: int, lit: bool) -> void:
	if index < 0 or index >= SITES.size() or index == 4:
		return
	if lit:
		_lit |= 1 << index
	else:
		_lit &= ~(1 << index)
	if _lights.has(index):
		_lights[index].visible = lit


func animate(delta: float) -> void:
	if not _grounds:
		return
	if is_inside_tree():
		var eye: Camera3D = get_viewport().get_camera_3d()
		if eye:
			_adjust_view(to_local(eye.global_position))
	if not _grounds.visible:
		return
	_elapsed += delta
	for i: int in _emblems:
		var crest: MeshInstance3D = _emblems[i]
		crest.rotation.y = _elapsed * 0.82 + i * 0.33
		crest.position.y = 1.62 + sin(_elapsed * 1.9 + i) * 0.08
		if _lights[i].visible:
			_lights[i].rotation.y = -_elapsed * 0.69
	if _towers:
		_towers.position.y = sin(_elapsed * 0.66) * 0.41
	for sail: MeshInstance3D in _sails:
		sail.rotation.z = _elapsed * 0.48


func _adjust_view(eye: Vector3) -> void:
	# Keep the interiors and the scenery on both sides of the doorway
	# together until the player turns past the first bend in the gallery.
	var here := SchoolPaths.flat(eye)
	var close: bool = CloudIsland.LABYRINTH.grow(3).has_point(here)
	var entrance: bool = absf(eye.x) < 70 and eye.z > -40 and eye.z < 92
	_corridors.visible = close or entrance or CloudIsland.HALL.has_point(here)
	_grounds.visible = eye.y > 8 or not CloudIsland.LABYRINTH.grow(-22).has_point(here)
