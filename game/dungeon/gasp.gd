class_name GaspMouth
extends Node3D

## Heroes are modelled with a painted smile. While a scene needs another
## face, an open mouth on the same head covers it.
const LIP: Color = Color(0.49, 0.157, 0.153)
const DARK: Color = Color(0.17, 0.035, 0.05)
const TONGUE: Color = Color(0.77, 0.3, 0.31)
var rig: Skeleton3D
var _head: int


func bind(model: Skeleton3D, hero: int) -> void:
	rig = model
	_head = rig.find_bone(&"head")
	rig.add_child(self)
	var face: Node3D = Node3D.new()
	add_child(face)
	var pivot: Vector3 = rig.get_bone_global_rest(_head).origin
	face.position = Vector3(0.002, 1.268 if hero == 1 else 1.257, -0.266) - pivot
	face.rotation.x = -0.3
	var work: StoneMesh = StoneMesh.new()
	work.ball(Vector3.ZERO, Vector3(0.069, 0.05, 0.021), LIP, 0, 24)
	work.ball(Vector3(0, 0, -0.009), Vector3(0.055, 0.037, 0.017), DARK, 0, 20)
	work.ball(Vector3(0, -0.02, -0.013), Vector3(0.033, 0.015, 0.0155), TONGUE, 0, 14)
	StoneMesh.attach(face, work, "coral")
	hide()


## Zero returns the smile, one is a wide "oh".
func follow(amount: float) -> void:
	visible = amount > 0.01
	if visible:
		transform = rig.get_bone_global_pose(_head)
		(get_child(0) as Node3D).scale = Vector3(1, lerpf(0.55, 1.15, amount), 1)
