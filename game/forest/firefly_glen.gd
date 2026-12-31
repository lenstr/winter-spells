class_name FireflyGlen
extends Node3D

## Only build the moving parts within sight of a clearing. All the carvings
## share the school's existing meshes and use the same material variants.
var _index: int
var _tint: Color
var _glints: Glints = Glints.new()
var _relic: Node3D
var _moths: Array[Node3D] = []
var _wings: Array[MeshInstance3D] = []
var _call: float = 0


func build(index: int, tint: Color, paths: SchoolPaths) -> void:
	_index = index
	_tint = tint
	_glints.setup(60, 1.6, 0.46, 0.21)
	add_child(_glints)
	match index:
		0:
			_relic = BriarCarving.make(self, "mushroom")
			_relic.scale = Vector3.ONE * 2.26
		1:
			_relic = _part(self, "sunstone", 2.25)
			_part(_relic, "amber", 1.0, 0.16)
			var back: MeshInstance3D = _part(_relic, "amber", 1.0, 0.16)
			back.rotation.y = PI
		2:
			_relic = _part(self, "pendant", 4.3, 0.12)
	_circle(paths)
	for i: int in range(5):
		var moth: Node3D = _part(self, "body", 0.73 + 0.23 * cos(i * 5.26))
		_moths.append(moth)
		for side: int in [-1, 1]:
			var wing: MeshInstance3D = _part(moth, "wing", 1.0, 0.13)
			wing.scale.x = side
			_wings.append(wing)


func _part(parent: Node3D, model: String, size: float, glow: float = 0.0) -> MeshInstance3D:
	var mesh: MeshInstance3D = MeshInstance3D.new()
	mesh.mesh = FacetModel.model(model)
	mesh.material_override = FacetModel.paint(Color.WHITE, glow)
	mesh.layers = PlanarReflection.OUTDOOR
	mesh.scale = Vector3.ONE * size
	parent.add_child(mesh)
	return mesh


func _circle(paths: SchoolPaths) -> void:
	for i: int in range(11):
		var angle: float = i * 0.53 - 2.65
		var offset: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, angle)
		var point: Vector3 = global_position + offset * (3.4 + 0.44 * sin(i * 2.73))
		var soil: Vector3 = paths.ground(SchoolPaths.flat(point))
		var piece: Node3D
		match _index:
			0:
				piece = BriarCarving.make(self, "mushroom")
				piece.scale = Vector3.ONE * (1.13 + 0.56 * sin(i * 2.1))
			1:
				piece = _part(self, "sunlamp", 1.36 + 0.47 * cos(i))
				piece.rotation = Vector3(-PI / 2, angle, 0)
			_:
				piece = _part(self, "column", 1, 0.05)
				piece.scale = Vector3(0.71, 0.99 + 0.67 * cos(i * 2.64), 0.71)
		piece.global_position = soil - Vector3.UP * 0.03


func call_moths() -> void:
	_call = 3.61


func advance(delta: float, time: float, awake: bool, complete: bool) -> void:
	show()
	_call = maxf(0, _call - delta)
	var pulse: float = 1 - absf(1 - _call / 1.805)
	var amount: float = smoothstep(0, 0.73, pulse)
	var beat: float = time * 1.2 + 0.72 * sin(time)
	if _index == 0:
		_relic.scale.y = 2.26 + 0.46 * sin(time * 10) * amount
	else:
		_relic.position.y = 1.41 + 0.17 * cos(beat) + 0.62 * amount
		_relic.rotation.z = time * 0.56 + amount
		_relic.rotation.y = 0.38 * sin(beat)
	_glints.begin()
	_glints.put(Vector3.UP * 1.53, 1.25, _tint)
	for i: int in range(39):
		var angle: float = i * 2.4 + time * (0.25 + 0.095 * (i % 3))
		var radius: float = 1.1 + (i % 8) * 0.57
		var y: float = 1.26 + sin(2 * angle) * 0.69 + 1.85 * amount
		var shade: Color = _tint
		if complete:
			shade = ForestLights.DYES[i % 3]
			y += 1.81 + 1.2 * sin(angle * 3)
		var point: Vector3 = Vector3(cos(angle) * radius, y, sin(angle) * radius)
		_glints.put(point, 0.29 if awake else 0.17, shade)
	for i: int in range(_moths.size()):
		var moth: Node3D = _moths[i]
		moth.visible = awake or i == 0
		if not moth.visible:
			continue
		var angle: float = beat + i * TAU / _moths.size()
		var radius: float = 1.46 + 0.49 * sin(time * 1.8 + i) + 1.67 * amount
		var height: float = 2.18 + 0.3 * cos(time * 3.1 + i) + 0.88 * amount
		moth.position = Vector3(cos(angle) * radius, height, sin(angle) * radius)
		moth.rotation.y = PI - angle
		_wings[i * 2].rotation.z = 0.54 + sin(time * 14 + i) * 0.74
		_wings[i * 2 + 1].rotation.z = -_wings[i * 2].rotation.z
		_glints.put(moth.position, 0.74, _tint)
	_glints.end()
