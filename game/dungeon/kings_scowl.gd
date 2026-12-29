@tool
class_name KingsScowl
extends Node3D

## Two bushy brows over Nereus's own. They come down as the mask of the
## kind host slips. The node follows the head bone of the same model.
const HAIR: Color = Color(0.3, 0.38, 0.45)
var rig: Skeleton3D
var anger: float = 0
var _brows: Array[Node3D] = []


func bind(model: Skeleton3D) -> void:
	rig = model
	model.add_child(self)
	for side: int in [-1, 1]:
		var brow: Node3D = Node3D.new()
		add_child(brow)
		_brows.append(brow)
		var work: StoneMesh = StoneMesh.new()
		work.tube(
			[
				Vector3(-side * 0.078, 0.0, -0.012),
				Vector3(-side * 0.03, 0.006, -0.02),
				Vector3(side * 0.03, 0.012, -0.012),
				Vector3(side * 0.082, 0.004, 0.014)
			],
			[0.024, 0.036, 0.03, 0.01],
			8,
			HAIR
		)
		StoneMesh.attach(brow, work, "coral")
	follow(0)


func follow(amount: float) -> void:
	anger = amount
	visible = amount > 0.02
	var head: int = rig.find_bone(&"head")
	transform = rig.get_bone_global_pose(head)
	var pivot: Vector3 = rig.get_bone_global_rest(head).origin
	for i: int in range(2):
		var side: float = i * 2 - 1
		var at: Vector3 = Vector3(side * 0.112, 1.128 - 0.05 * amount, -0.352)
		_brows[i].position = at - pivot
		_brows[i].rotation = Vector3(0, side * -0.2, side * (0.56 * amount - 0.06))
