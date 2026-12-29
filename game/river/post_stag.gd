class_name PostStag
extends FacetModel

## A spotted river deer with reed-shaped antlers and a letter on its collar.
## Local +Z points from the tail to the muzzle.
const COAT: Color = Color("b76c3e")
const SHADE: Color = Color("824027")
const BIB: Color = Color("ffedcd")
const INK: Color = Color("342132")
const RIBBON: Color = Color("168e9b")
const WAX: Color = Color("c23b49")

var head: MeshInstance3D
var legs: Array[MeshInstance3D] = []
var _paint: Material = FacetModel.paint(Color.WHITE, 0.075)


func _part(parent: Node3D, at: Vector3) -> MeshInstance3D:
	tool.generate_normals()
	var piece: MeshInstance3D = MeshInstance3D.new()
	piece.mesh = tool.commit()
	piece.material_override = _paint
	piece.position = at
	parent.add_child(piece)
	tool = SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	return piece


func build(parent: Node3D) -> void:
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	_ball(Vector3(0, 0.78, 0), Vector3(0.224, 0.26, 0.504), COAT)
	_ball(Vector3(0, 0.695, 0.07), Vector3(0.18, 0.174, 0.397), BIB)
	_ball(Vector3(0, 0.87, -0.472), Vector3(0.085, 0.126, 0.12), BIB)
	_rod(Vector3(0, 0.76, 0.28), Vector3(0, 1.21, 0.49), 0.203, 0.114, COAT)
	_rod(Vector3(0, 0.76, 0.33), Vector3(0, 1.21, 0.527), 0.163, 0.096, BIB)
	for side: int in [-1, 1]:
		for i: int in range(5):
			var z: float = -0.32 + 0.118 * i
			var y: float = 0.888 + 0.065 * (i % 2)
			var x: float = 0.224 * sqrt(1 - pow(z / 0.504, 2) - pow((y - 0.78) / 0.26, 2))
			_ball(Vector3(x * side, y, z), Vector3.ONE * 0.024, BIB, 6, 4)
	_rod(Vector3(0, 0.98, 0.38), Vector3(0, 1.05, 0.415), 0.173, 0.162, RIBBON)
	_beam(Vector3(0, 0.926, 0.574), Vector3(0.254, 0.166, 0.028), BIB)
	_face(Vector3(-0.126, 1.009, 0.59), Vector3(0, 0.914, 0.59), Vector3(0.126, 1.009, 0.59), GOLD)
	_ball(Vector3(0, 0.931, 0.592), Vector3(0.032, 0.032, 0.014), WAX)
	_part(parent, Vector3.ZERO)
	_head()
	head = _part(parent, Vector3(0, 1.22, 0.5))
	for pair: int in [1, -1]:
		for side: int in [-1, 1]:
			var knee: Vector3 = Vector3(0, -0.36, -0.09 if pair < 0 else 0.03)
			var ankle: Vector3 = Vector3(0, -0.674, 0)
			_rod(Vector3.ZERO, knee, 0.115 if pair < 0 else 0.084, 0.041, COAT)
			_rod(knee, ankle, 0.044, 0.029, SHADE)
			_rod(ankle, Vector3(0, -0.74, 0.014), 0.035, 0.048, INK)
			legs.append(_part(parent, Vector3(0.126 * side, 0.74, 0.276 * pair)))


func _head() -> void:
	_ball(Vector3(0, 0.05, 0.028), Vector3(0.152, 0.162, 0.184), COAT)
	_ball(Vector3(0, -0.014, 0.148), Vector3(0.104, 0.096, 0.142), BIB)
	_ball(Vector3(0, 0.008, 0.267), Vector3(0.066, 0.048, 0.04), INK)
	for side: int in [-1, 1]:
		var brow: Vector3 = Vector3(side * 0.113, 0.073, 0.136)
		_ball(brow, Vector3.ONE * 0.038, INK)
		_ball(brow + Vector3(0, 0.014, 0.031), Vector3.ONE * 0.011, Color.WHITE)
		var ear: Vector3 = Vector3(0.082 * side, 0.114, -0.032)
		var tip: Vector3 = Vector3(0.302 * side, 0.25, -0.112)
		_leaf(ear, tip, Vector3.UP * 0.072, Vector3.BACK * 0.046, COAT)
		_leaf(ear, tip, Vector3.UP * 0.041, Vector3.BACK * 0.053, SHELL)
		var fork: Vector3 = Vector3(0.152 * side, 0.334, -0.063)
		var upper: Vector3 = Vector3(0.24 * side, 0.453, -0.158)
		_rod(ear, fork, 0.029, 0.021, BRASS)
		_rod(fork, upper, 0.022, 0.015, GOLD)
		_rod(upper, Vector3(0.26 * side, 0.62, -0.116), 0.016, 0, GOLD)
		_rod(fork, Vector3(0.104 * side, 0.489, 0.044), 0.018, 0, GOLD)
		_rod(upper, Vector3(0.351 * side, 0.512, -0.187), 0.016, 0, GOLD)
		_ball(Vector3(0.26 * side, 0.62, -0.116), Vector3.ONE * 0.02, FROST)


func pose(seconds: float, walking: bool) -> void:
	head.rotation.x = 0.107 + 0.058 * sin(seconds * 2.8)
	head.rotation.y = 0.115 * sin(seconds * 1.7)
	var stride: float = 0.36 * sin(seconds * 10) if walking else 0.0
	for i: int in range(legs.size()):
		legs[i].rotation.x = stride if i == 0 or i == 3 else -stride
