@tool
class_name BriarCarving
extends FacetModel

## Each carved object is a single mesh. Two players share its geometry but
## keep separate moving branches, doors, bells and lights.
const BARK: Color = Color("432b38")
const RIDGE: Color = Color("76484b")
const TWIG: Color = Color("996248")
const THORN: Color = Color("e89168")
const SAP: Color = Color("ffc47a")
const TEAL: Color = Color("76fbe5")
const SLATE: Color = Color("35334d")
const CROWN: Color = Color("173a41")

static var _models: Dictionary[String, ArrayMesh] = {}


static func make(parent: Node3D, id: String, at: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	if not _models.has(id):
		var sculpt: BriarCarving = BriarCarving.new()
		sculpt.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		sculpt.call("_" + id)
		sculpt.tool.generate_normals()
		_models[id] = sculpt.tool.commit()
	var piece: MeshInstance3D = MeshInstance3D.new()
	piece.name = id.capitalize()
	piece.mesh = _models[id]
	piece.material_override = FacetModel.paint()
	piece.layers = PlanarReflection.OUTDOOR
	piece.position = at
	parent.add_child(piece, false, Node.INTERNAL_MODE_BACK)
	return piece


func _vine(points: PackedVector3Array, width: float, tip: float, tone: Color) -> void:
	var size: float = width
	for index: int in range(1, points.size()):
		var end: float = lerpf(width, tip, float(index) / (points.size() - 1))
		_rod(points[index - 1], points[index], size, end, tone, 7)
		size = end


func _thornbush() -> void:
	# Two roots straddle the dark opening. Relief curls over the lintel.
	_ball(Vector3(0, 3.69, -0.08), Vector3(1.54, 1.48, 1.38), BARK, 13, 6)
	_rod(Vector3(0, -0.36, -0.47), Vector3(0, 3.47, -0.37), 1.31, 1.18, BARK, 13)
	for side: int in [-1, 1]:
		_vine([
			Vector3(1.13 * side, -0.32, 0.61), Vector3(1.04 * side, 1.71, 0.65),
			Vector3(0.82 * side, 2.67, 0.83), Vector3(0.3 * side, 3.32, 0.97),
			Vector3(-0.49 * side, 4.12, 0.94), Vector3(-0.84 * side, 4.53, 0.68),
		], 0.55, 0.2, RIDGE)
		for index: int in range(3):
			var x: float = (0.78 + index * 0.26) * side
			_vine([
				Vector3(x * 1.3, 0, 1.57), Vector3(x, 0.6, 1.23),
				Vector3(x * 0.9, 1.68, 1.12), Vector3(x * 0.7, 2.71, 1.18),
				Vector3(0.0, 3.37, 1.34), Vector3(-x, 4.33, 1.03),
			], 0.15, 0.07, TWIG if index == 1 else BARK)
	for i: int in range(13):
		var angle: float = 0.57 + 5.13 * i / 12
		var axis: Basis = Basis(Vector3.UP, angle)
		var side: float = sin(i * 35.9)
		_vine([
			axis * Vector3(0, 2.4, 0.92), axis * Vector3(0.17, 0.72, 1.39),
			axis * Vector3(-0.24, 0.34, 1.95), axis * Vector3(side, 0.16, 2.94),
			axis * Vector3(side + 0.29, -0.09, 3.6 + side * 0.46)
		], 0.37, 0.045, BARK if i % 2 == 0 else RIDGE)
		var crown: Vector3 = axis * Vector3(side * 0.51, 6.46 + side, 3.0 + side * 0.54)
		_vine([
			Vector3(0, 3.8, 0), axis * Vector3(-0.37, 4.64, 1.24),
			axis * Vector3(0.41, 5.55 + side, 2.12), crown, crown + Vector3.UP * 0.9
		], 0.53, 0.12, RIDGE if i % 3 == 0 else BARK)
		_fan(crown, axis, i)
	_fan(Vector3(0, 7.7, 0), Basis.IDENTITY, 3)
	for i: int in range(15):
		var axis: Basis = Basis(Vector3.UP, TAU * i / 15)
		var start: Vector3 = axis * Vector3(0, 4.63 + 0.29 * sin(i), 1.33)
		_rod(start, start + axis * Vector3(0, 0.73, 0.4), 0.12, 0.0, THORN, 5)


func _fan(center: Vector3, axis: Basis, seed: int) -> void:
	var hue: Color = CROWN.lerp(Color("512d52"), sin(seed * 4.9) * 0.5 + 0.5)
	_ball(center + Vector3.UP * 0.61, Vector3(1.82, 1.36, 1.96), hue, 8, 4)
	for i: int in range(15):
		var turn: Basis = axis * Basis(Vector3.UP, i * 2.4)
		var root: Vector3 = center + turn * Vector3(0, 0.83, 0.94)
		var tip: Vector3 = root + turn * Vector3(0, -1.65 + 0.72 * sin(i * 4.1), 0.92)
		var tone: Color = hue.lerp(Color("2d7562"), 0.28 + 0.27 * cos(seed + i))
		_leaf(root, tip, turn.x * 0.39, turn.z * 0.31, tone)
		if i % 4 == 1:
			var fruit: Vector3 = tip + Vector3.DOWN * (0.3 + 0.29 * cos(seed + i))
			_rod(tip, fruit, 0.021, 0.014, TWIG, 4)
			_ball(fruit, Vector3(0.1, 0.22, 0.1), THORN, 6, 3)


func _shutter() -> void:
	for i: int in range(6):
		var x: float = 0.059 + i * 0.139
		_vine([
			Vector3(x, -0.15, 0), Vector3(x + 0.02, 0.85, 0.05),
			Vector3(x, 1.9, 0), Vector3(x * 0.72, 2.44, 0.04),
			Vector3(0.035, 3.04, 0),
		], 0.112, 0.072, RIDGE if i % 2 else BARK)
	_rod(Vector3(0, 0.74, 0.14), Vector3(0.72, 1.34, 0.14), 0.076, 0.046, BRASS)
	_rod(Vector3(0, 1.96, 0.14), Vector3(0.72, 1.34, 0.14), 0.076, 0.046, BRASS)
	_leaf(Vector3(0, 1.03, 0.17), Vector3(0, 1.66, 0.17), Vector3.RIGHT * 0.21, Vector3.BACK * 0.11, SAP)


func _hollow() -> void:
	var dark: Color = Color("0d0a1e")
	_quad(Vector3(-0.85, 0, 0), Vector3(0.85, 0, 0), Vector3(0.85, 2.4, 0), Vector3(-0.85, 2.4, 0), dark)
	_face(Vector3(-0.85, 2.4, 0), Vector3(0, 3.15, 0), Vector3(0.85, 2.4, 0), dark)
	for i: int in range(4):
		var z: float = i * 0.23
		var y: float = 0.31 - i * 0.084
		_rod(Vector3(-0.68, y, z), Vector3(0.68, y, z), 0.16, 0.16, SLATE, 6)


func _lash() -> void:
	var spine: PackedVector3Array = [
		Vector3.ZERO, Vector3(-0.2, 0.43, 1.05), Vector3(-0.32, 0.55, 1.82),
		Vector3(0.14, 0.39, 2.71), Vector3(0.32, -0.16, 3.42),
		Vector3(0.19, -0.28, 4.2), Vector3(-0.04, -0.18, 4.75), Vector3(0, 0, 5.5),
	]
	_vine(spine, 0.39, 0.083, RIDGE)
	for i: int in range(2, spine.size()):
		var root: Vector3 = spine[i]
		var side: float = -1 if i % 2 else 1
		var spread: float = 1.3 - 0.095 * i
		var fork: Vector3 = root + Vector3(side * 0.48, 0.24, 0.31) * spread
		var tip: Vector3 = root + Vector3(side * 0.96, 0.13, 0.84) * spread
		_vine([root, fork, tip], 0.15 * spread, 0.034, TWIG)
		_rod(root, root + Vector3(-0.29 * side, 0.48, 0.11), 0.108, 0, THORN, 6)
		_ball(tip, Vector3(0.12, 0.16, 0.12), SAP, 6, 3)
		for j: int in range(3):
			var leaf: Vector3 = fork.lerp(tip, j * 0.45)
			var end: Vector3 = leaf + Vector3(0.21 * side, -0.76 + j * 0.14, 0.42) * spread
			var tint: Color = LEAF if j % 2 else CROWN
			_leaf(leaf, end, Vector3.RIGHT * 0.17, Vector3.UP * 0.18, tint)


func _snag() -> void:
	_vine([
		Vector3(-0.65, -0.04, 0), Vector3(-0.31, 0.14, 0.08),
		Vector3(-0.024, 0.22, 0.06), Vector3(0.5, 0.08, 0.17),
		Vector3(0.84, -0.11, 0.33)
	], 0.14, 0.07, TWIG)
	for side: int in [-1, 1]:
		var stem: Vector3 = Vector3(side * 0.19, 0.15, 0.02)
		_rod(stem, stem + Vector3(0, 0.19, -0.29), 0.079, 0.012, RIDGE)
		_leaf(stem, stem + Vector3(side * 0.23, 0.43, -0.07), Vector3(0.11, 0.0, 0), Vector3.BACK * 0.03, MOSS)
	_ball(Vector3(0, 0.236, 0.047), Vector3(0.095, 0.053, 0.1), SAP, 6, 3)


func _belfry() -> void:
	for side: int in [-1, 1]:
		_rod(Vector3.UP * -0.1, Vector3(0, 0.41, 0), 0.38, 0.26, SLATE)
		_vine([
			Vector3(0, 0.3, 0), Vector3(side * 0.24, 1.5, 0),
			Vector3(side * 0.27, 2.11, 0), Vector3(0, 2.59, 0)
		], 0.087, 0.045, BRASS)
		_leaf(Vector3(0, 2.56, 0), Vector3(0, 2.48, side * 0.57), Vector3.RIGHT * 0.16, Vector3.UP * 0.22, MOSS)
	_rod(Vector3(0, 2.53, 0), Vector3(0, 3.03, 0), 0.16, 0, GOLD)


func _chime() -> void:
	_rod(Vector3.UP * 0.12, Vector3.UP * 0.79, 0.44, 0.2, BRASS, 12)
	_rod(Vector3.UP * 0.12, Vector3.UP * 0.21, 0.46, 0.45, GOLD, 12)
	_rod(Vector3.UP * 0.64, Vector3.UP * 0.75, 0.31, 0.25, GOLD, 12)
	_ball(Vector3.ZERO, Vector3.ONE * 0.13, GOLD, 7, 4)


func _mushroom() -> void:
	_rod(Vector3.ZERO, Vector3.UP * 0.55, 0.17, 0.09, NACRE)
	_rod(Vector3.UP * 0.5, Vector3.UP * 0.72, 0.46, 0.14, Color("2a9c92"), 9)
	_rod(Vector3.UP * 0.48, Vector3.UP * 0.52, 0.41, 0.46, ICE, 9)
	for i: int in range(6):
		var point: Vector3 = Vector3(0.23, 0.655, 0).rotated(Vector3.UP, TAU * i / 6)
		_ball(point, Vector3.ONE * 0.047, FROST, 5, 3)


func _cavern() -> void:
	# A flooded vault, seen from above the broken bridge.
	_rod(Vector3.DOWN * 1.8, Vector3.DOWN * 0.84, 19, 19, Color("101127"), 24)
	_rod(Vector3.DOWN * 0.84, Vector3.DOWN * 0.83, 19, 0, Color("0d1d2b"), 24)
	for i: int in range(23):
		var angle: float = -2.04 + 4.08 * i / 22
		var axis: Basis = Basis(Vector3.UP, angle)
		var at: Vector3 = axis * Vector3(0, -0.75, -6.5 + 0.45 * cos(i * 5.3))
		_rod(at, at + Vector3.UP * 8.3, 1.8, 1.24, SLATE.lerp(IRON, float(i % 4) * 0.23))
		var wrist: Vector3 = at + Vector3.UP * (4 + 0.82 * cos(i * 1.2))
		_vine([
			at + Vector3.UP * 7.3,
			wrist + axis.z,
			wrist - Vector3.UP * 1.3 + axis.z * 1.37 + axis.x * 0.46,
			at + axis.z * 1.86 + Vector3.UP * 0.64,
			at + axis.z * 2.67 - Vector3.UP * 0.14,
		], 0.58, 0.13, RIDGE if i % 3 == 0 else BARK)
		for j: int in range(3):
			var root: Vector3 = at + axis.z * 2.1 + axis.x * (0.36 * (j - 1))
			var tip: Vector3 = root + Vector3.UP * (0.77 + 0.51 * sin(i + j * 7))
			_rod(root, tip, 0.19, 0.04, Color("2a6a72"), 5)


func _island() -> void:
	_rod(Vector3.DOWN * 1.43, Vector3.DOWN * 0.13, 0.84, 1.17, SLATE, 10)
	_rod(Vector3.DOWN * 0.13, Vector3.ZERO, 1.17, 1.04, Color("487778"), 10)
	_rod(Vector3.ZERO, Vector3.UP * 0.015, 1.04, 0, Color("3c4855"), 10)
	for i: int in range(10):
		var a: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, TAU * i / 10)
		var b: Vector3 = a.rotated(Vector3.UP, TAU / 10)
		_rod(a, b, 0.026, 0.026, GOLD, 5)
