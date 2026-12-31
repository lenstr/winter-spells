class_name CloudPalace
extends Node3D

## The six offerings are ordered across the court from the landing to the throne.
const SITES: Array[Vector3] = [
	Vector3(-16, 0, 13), Vector3(16, 0, 13),
	Vector3(-16, 0, 0), Vector3(16, 0, 0),
	Vector3(-16, 0, -13), Vector3(16, 0, -13)
]

var _emblems: Array[MeshInstance3D] = []
var _lights: Array[MeshInstance3D] = []
var _towers: MultiMeshInstance3D
var _elapsed: float = 0.0
var _lit: int = 0


func build() -> void:
	if not _emblems.is_empty():
		return
	var art := CloudOrnaments.new()
	add_child(art.single("court", art.court))
	add_child(art.single("keel", art.keel))
	_walls(art)
	_skyline(art)
	for i: int in range(SITES.size()):
		var crest: MeshInstance3D = art.single("sign%d" % i, art.symbol.bind(i))
		crest.position = SITES[i] + Vector3.UP * 1.6
		add_child(crest)
		_emblems.append(crest)
		var halo: MeshInstance3D = art.single("halo", art.halo)
		halo.position = SITES[i]
		halo.visible = (_lit & (1 << i)) != 0
		add_child(halo)
		_lights.append(halo)
	animate(0.0)


func _walls(art: CloudOrnaments) -> void:
	var bays: Array[Transform3D] = []
	var gates: Array[Transform3D] = []
	var gardens: Array[Transform3D] = []
	for side: int in [-1, 1]:
		var along := Basis(Vector3.UP, -side * PI / 2)
		for i: int in range(6):
			var z: float = (i - 2.5) * 52 / 6.0
			var pose := Transform3D(along, Vector3(27.5 * side, 0, z))
			bays.append(pose.scaled_local(Vector3(52.0 / 54.0, 1, 1)))
			if i in [1, 3, 5]:
				gardens.append(pose.translated_local(Vector3(0, 0, -0.7)))
		var facing := Basis(Vector3.UP, PI if side > 0 else 0.0)
		for x: float in [-22.5, -13.5, 13.5, 22.5]:
			var pose := Transform3D(facing, Vector3(x, 0, 26.5 * side))
			bays.append(pose)
			if absf(x) < 18:
				gardens.append(pose)
		var gate := Transform3D(facing, Vector3(0, 0, side * 26.5))
		gates.append(gate.scaled_local(Vector3(1, 1.4 if side < 0 else 1.0, 1)))
	add_child(art.repeat("arcade", art.arcade, bays))
	add_child(art.repeat("gate", art.gateway, gates))
	add_child(art.repeat("garden", art.garden, gardens))


func _skyline(art: CloudOrnaments) -> void:
	var towers: Array[Transform3D] = []
	var floating: Array[Transform3D] = []
	for side: int in [-1, 1]:
		towers.append(_spire(side * 30, 0, 27, 0.9, 0.84))
		towers.append(_spire(side * 31, 0, 8.67, 1.05, 0.75))
		towers.append(_spire(side * 31, 0, -8.67, 1.02, 1.09))
		towers.append(_spire(side * 31, 0, -28, 1.21, 1.26))
		towers.append(_spire(side * 11, 0, -30, 0.83, 1.04))
		towers.append(_spire(side * 19, 0, -33, 1.45, 1.48))
		floating.append(_spire(side * 41, 5, 22, 0.62, 0.58))
		floating.append(_spire(side * 46, 11, -7, 0.88, 0.94))
		floating.append(_spire(side * 39, 18, -39, 0.64, 0.67))
	towers.append(_spire(0, 0, -37, 2.1, 1.88))
	add_child(art.repeat("tower", art.tower, towers))
	_towers = art.repeat("tower", art.tower, floating)
	add_child(_towers)


func _spire(x: float, y: float, z: float, width: float, height: float) -> Transform3D:
	var shape := Basis.from_scale(Vector3(width, height, width))
	return Transform3D(shape, Vector3(x, y, z))


func light(index: int, lit: bool) -> void:
	if index < 0 or index >= SITES.size():
		return
	if lit:
		_lit |= 1 << index
	else:
		_lit &= ~(1 << index)
	if index < _lights.size():
		_lights[index].visible = lit


func animate(delta: float) -> void:
	_elapsed += delta
	for i: int in range(_emblems.size()):
		var crest: MeshInstance3D = _emblems[i]
		crest.rotation.y = _elapsed * 0.82 + i * 0.33
		crest.position.y = 1.62 + sin(_elapsed * 1.9 + i) * 0.08
		if _lights[i].visible:
			_lights[i].rotation.y = -_elapsed * 0.69
	if _towers:
		_towers.position.y = sin(_elapsed * 0.66) * 0.41
