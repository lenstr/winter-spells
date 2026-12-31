class_name ThicketCraft
extends FacetModel

## Shared meshes, independent poses for each pupil and the partner camera.
const PLUM: Color = Color("492064")
const LILAC: Color = Color("c375ff")
const SCARLET: Color = Color("e83935")
const TUNIC: Color = Color("087663")
const SKIN: Color = Color("ffc094")
const HAIR: Color = Color("ffeaca")
const BARK: Color = Color("5b3246")
const BERRY: Color = Color("eb5272")
const JADE: Color = Color("40b786")

static var _models: Dictionary[String, ArrayMesh] = {}


static func make(parent: Node3D, id: String, at: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	if not _models.has(id):
		var craft: ThicketCraft = ThicketCraft.new()
		craft.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		craft.call("_" + id)
		craft.tool.generate_normals()
		_models[id] = craft.tool.commit()
	var piece: MeshInstance3D = MeshInstance3D.new()
	piece.name = id.capitalize()
	piece.mesh = _models[id]
	piece.material_override = FacetModel.paint()
	piece.layers = PlanarReflection.OUTDOOR
	piece.position = at
	parent.add_child(piece)
	return piece


func _broom() -> void:
	var handle: Vector3 = Vector3(0, 0.1, -1.13)
	_rod(handle, Vector3.FORWARD * 0.71, 0.044, 0.04, PLUM)
	_rod(Vector3.FORWARD * 0.71, Vector3.BACK * 0.87, 0.04, 0.054, PLUM)
	_ball(handle, Vector3(0.057, 0.057, 0.11), GOLD)
	for ring: float in [-0.68, -0.62, 0.42, 0.5]:
		_rod(Vector3.BACK * ring, Vector3.BACK * (ring + 0.026), 0.055, 0.055, GOLD)
	for index: int in range(24):
		var axis: Basis = Basis(Vector3.BACK, TAU * index / 24)
		var neck: Vector3 = Vector3.BACK * 0.68 + axis.y * 0.037
		var knee: Vector3 = Vector3.BACK * 1.28 + axis.y * 0.123
		var end: Vector3 = Vector3.BACK * (1.66 + 0.09 * sin(index * 3.2))
		end += axis.y * 0.23 + axis.x * 0.13 + Vector3.UP * 0.085
		var dye: Color = LILAC.lerp(PLUM, 0.36 + 0.35 * cos(index * 2.69))
		_rod(neck, knee, 0.024, 0.061, dye, 5)
		_rod(knee, end, 0.061, 0.01, dye, 5)
	_rod(Vector3.BACK * 0.68, Vector3.BACK * 0.91, 0.087, 0.114, GOLD)
	_rod(Vector3.BACK * 0.72, Vector3.BACK * 0.87, 0.102, 0.116, PLUM)
	_ball(Vector3(0, 0.105, 0.8), Vector3(0.065, 0.051, 0.076), LILAC)


func _hat() -> void:
	# A crooked scarlet cap with a seed sprouting from the very tip.
	var bend: Vector3 = Vector3(0.1, 0.36, 0.02)
	var tip: Vector3 = Vector3(0.27, 0.44, 0.06)
	_rod(Vector3.ZERO, bend, 0.262, 0.108, SCARLET, 13)
	_rod(bend, tip, 0.11, 0.025, SCARLET, 11)
	_rod(Vector3.UP * 0.032, Vector3.UP * 0.085, 0.273, 0.262, PLUM, 15)
	_ball(Vector3.ZERO, Vector3(0.369, 0.057, 0.323), SCARLET, 15, 5)
	_ball(Vector3(0, 0.078, -0.26), Vector3(0.067, 0.067, 0.031), GOLD, 8, 4)
	_ball(tip, Vector3.ONE * 0.051, GOLD, 8, 4)
	for side: int in [-1, 1]:
		var end: Vector3 = tip + Vector3(0.116 * side, 0.12, -0.066)
		_leaf(tip, end, Vector3(0.037, -0.04 * side, 0), Vector3.FORWARD * 0.027, JADE)


func _leg() -> void:
	_rod(Vector3.ZERO, Vector3.DOWN * 0.156, 0.078, 0.066, PLUM)
	_rod(Vector3.DOWN * 0.141, Vector3.DOWN * 0.244, 0.091, 0.076, OAK)
	_ball(Vector3(0, -0.241, -0.043), Vector3(0.097, 0.07, 0.147), BARK)
	_rod(Vector3(0, -0.245, -0.137), Vector3(0, -0.201, -0.217), 0.057, 0.009, BARK)


func _arm() -> void:
	_rod(Vector3.ZERO, Vector3.DOWN * 0.202, 0.09, 0.077, TUNIC)
	_rod(Vector3.DOWN * 0.19, Vector3.DOWN * 0.24, 0.094, 0.092, GOLD)
	_ball(Vector3.DOWN * 0.277, Vector3(0.076, 0.093, 0.082), SKIN)
	_ball(Vector3(0, -0.261, -0.064), Vector3.ONE * 0.039, SKIN)


func _coat() -> void:
	_ball(Vector3.UP * 0.44, Vector3(0.242, 0.24, 0.194), TUNIC)
	_rod(Vector3.UP * 0.275, Vector3.UP * 0.435, 0.254, 0.223, TUNIC, 15)
	_rod(Vector3.UP * 0.385, Vector3.UP * 0.45, 0.246, 0.246, BARK, 15)
	_ball(Vector3(0, 0.418, -0.236), Vector3(0.072, 0.051, 0.022), GOLD)
	_ball(Vector3(0, 0.444, 0.204), Vector3(0.18, 0.171, 0.085), OAK)
	_ball(Vector3(0, 0.516, 0.239), Vector3(0.18, 0.096, 0.069), BRASS)


func _head() -> void:
	_ball(Vector3.ZERO, Vector3(0.246, 0.241, 0.209), SKIN, 16, 10)
	_ball(Vector3(0, -0.025, 0.131), Vector3(0.265, 0.203, 0.172), HAIR)
	_ball(Vector3(0, -0.198, -0.091), Vector3(0.228, 0.161, 0.153), HAIR)
	for side: int in [-1, 1]:
		var x: float = float(side)
		var ear: Vector3 = Vector3(0.207 * x, -0.034, 0.003)
		_rod(ear, ear + Vector3(0.153 * x, 0.127, 0.008), 0.085, 0.006, SHELL)
		var eye: Vector3 = Vector3(0.093 * x, 0.015, -0.193)
		_ball(eye, Vector3(0.057, 0.069, 0.042), NACRE)
		_ball(eye + Vector3.FORWARD * 0.031, Vector3(0.031, 0.045, 0.023), IRON)
		_ball(eye + Vector3(-0.006, 0.019, -0.055), Vector3.ONE * 0.009, Color.WHITE)
		_rod(eye + Vector3(-0.045 * x, 0.101, 0), eye + Vector3(0.073 * x, 0.071, 0.037),
				0.031, 0.009, HAIR)
		_ball(Vector3(0.154 * x, -0.067, -0.153), Vector3(0.066, 0.043, 0.023), SHELL)
		_ball(Vector3(0.083 * x, -0.131, -0.213), Vector3(0.113, 0.057, 0.056), HAIR)
		_ball(Vector3(0.193 * x, -0.126, -0.095), Vector3(0.061, 0.132, 0.074), HAIR)
	_ball(Vector3(0, -0.048, -0.218), Vector3(0.084, 0.077, 0.078), SHELL)
	_rod(Vector3.UP * 0.215, Vector3(-0.055, 0.306, 0.032), 0.051, 0.008, HAIR)


func _mouth() -> void:
	_ball(Vector3.ZERO, Vector3(0.053, 0.034, 0.015), IRON)


func _mark() -> void:
	_ball(Vector3.ZERO, Vector3(0.298, 0.298, 0.041), GOLD, 18, 6)
	_ball(Vector3.ZERO, Vector3(0.277, 0.277, 0.056), Color("17182d"), 18, 6)
	var yellow: Color = Color("ffdf73")
	_rod(Vector3(0, -0.052, 0.064), Vector3(0, 0.191, 0.064), 0.029, 0.062, yellow)
	_ball(Vector3(0, -0.141, 0.064), Vector3.ONE * 0.05, yellow)


func _call() -> void:
	for offset: int in [-1, 0, 1]:
		var axis: Vector3 = Vector3.UP.rotated(Vector3.BACK, 0.56 * offset)
		var tip: Vector3 = axis * (1.2 if offset == 0 else 0.91)
		_rod(axis * 0.43, tip, 0.072, 0.127, IRON, 5)
		_rod(axis * 0.46 + Vector3.BACK * 0.10, tip + Vector3.BACK * 0.10,
				0.04, 0.087, Color("ffdc75"), 5)


func _tangle() -> void:
	# The trunks spring from existing stone piers. Branches form a canopy
	# above the walkable paths, with long flowering vines on either face.
	for side: int in [-1, 1]:
		_garland(side)
		var root: Vector3 = Vector3(0, -0.23, 1.98 * side)
		var fork: Vector3 = Vector3(0.58 * side, 3.9, 2.23 * side)
		var crown: Vector3 = Vector3(-0.2 * side, 8.44, 2.16 * side)
		_rod(root, fork, 0.81, 0.48, BARK)
		_rod(fork, crown, 0.51, 0.31, BRASS)
		for index: int in range(5):
			var x: float = index - 2
			var base: Vector3 = root + Vector3(x * 1.31, 0.23, sin(index * 7.3) * side)
			_rod(base, fork.lerp(root, 0.74), 0.044, 0.32, OAK, 6)
			var end: Vector3 = crown + Vector3(x * 2.31, cos(x) * 1.69, sin(x + side))
			_rod(fork.lerp(crown, 0.38), end, 0.292, 0.117, BARK, 6)
			var hue: Color = MOSS.lerp(JADE, 0.49 + 0.42 * cos(x * 9.1 + side))
			_ball(end, Vector3(2.33, 2.16, 1.91), hue, 7, 4)
			var drop: float = 2.21 + 1.6 * cos(x * 8.7 + side)
			var tip: Vector3 = end + Vector3(0.27, -drop, 1.12 * side)
			_rod(end, tip, 0.087, 0.023, MOSS, 5)
			for j: int in range(4):
				var at: Vector3 = end.lerp(tip, 0.35 + j * 0.215)
				var leaf: Vector3 = at + Vector3(0.334 if j % 2 else -0.334, -0.43, 0)
				_leaf(at, leaf, Vector3.RIGHT * 0.236, Vector3.BACK * 0.088, JADE)
			_ball(tip, Vector3(0.115, 0.153, 0.115), BERRY, 5, 3)
		var last: Vector3 = root + Vector3.RIGHT * 0.78
		for i: int in range(1, 21):
			var axis: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, i * 0.81)
			var at: Vector3 = root.lerp(fork, i / 20.0) + axis * (0.78 - i * 0.01)
			_rod(last, at, 0.067, 0.067, LEAF, 5)
			_leaf(at, at + axis * 0.47 + Vector3.DOWN * 0.28,
					axis.cross(Vector3.UP) * 0.17, Vector3.UP * 0.12, JADE)
			last = at


func _garland(side: int) -> void:
	# Runners reach out from the two faces of each pier. The lowest
	# leaves stay above the trail under each arch.
	var old: Vector3 = Vector3(0, 5.3, side * 2.45)
	for i: int in range(1, 13):
		var bend: float = sin(i * PI / 12)
		var at: Vector3 = Vector3(0.5 * i * side, 5.3 - bend * 1.53, side * (2.45 + bend * 0.6))
		_rod(old, at, 0.071, 0.064, MOSS, 5)
		for face: int in [-1, 1]:
			var leaf: Vector3 = Vector3(face * 0.24, -0.44, 0.36 * side)
			var tone: Color = JADE if i % 2 else LEAF
			_leaf(at, at + leaf, Vector3(0.23, face * 0.13, 0), Vector3.UP * 0.16, tone)
		if i % 3 == 1:
			_ball(at + Vector3.DOWN * 0.12, Vector3.ONE * 0.115, BERRY, 6, 3)
		old = at
