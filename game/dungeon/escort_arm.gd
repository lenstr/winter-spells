@tool
class_name EscortArm
extends Node3D

## The free arm of a guard while the shield is slung out of the way.
## It always spans the guard's shoulder and the elbow it holds.
const SLEEVE: Color = Color(0.098, 0.278, 0.514)
const MITTEN: Color = Color(0.078, 0.545, 0.729)
const BRASS: Color = Color(1.0, 0.757, 0.353)
var _sleeve: MeshInstance3D
var _hand: Node3D


func _ready() -> void:
	var arm: StoneMesh = StoneMesh.new()
	arm.tube(
		[Vector3.ZERO, Vector3(0, -0.05, 0.36), Vector3(0, -0.04, 0.7), Vector3(0, 0, 1)],
		[0.125, 0.115, 0.098, 0.088],
		12,
		SLEEVE
	)
	_sleeve = StoneMesh.attach(self, arm, "coral")
	_hand = Node3D.new()
	add_child(_hand)
	var palm: StoneMesh = StoneMesh.new()
	palm.rod(Vector3(0, 0, -0.1), Vector3(0, 0, -0.035), 0.108, 12, BRASS, -0.56)
	palm.ball(Vector3(0, -0.055, 0.045), Vector3(0.115, 0.075, 0.12), MITTEN)
	for i: int in range(4):
		var x: float = (i - 1.5) * 0.052
		palm.tube(
			[
				Vector3(x, -0.07, 0.1),
				Vector3(x, 0.0, 0.17),
				Vector3(x, 0.088, 0.152),
				Vector3(x, 0.12, 0.075)
			],
			[0.032, 0.036, 0.033, 0.024],
			7,
			BRASS,
			-0.56
		)
	palm.tube(
		[Vector3(0.04, -0.05, -0.02), Vector3(0.02, 0.05, -0.06), Vector3(0, 0.112, -0.02)],
		[0.038, 0.038, 0.026],
		7,
		BRASS,
		-0.56
	)
	StoneMesh.attach(_hand, palm, "coral")


func hold(shoulder: Vector3, elbow: Vector3, along: Vector3) -> void:
	var span: Vector3 = elbow - shoulder
	if span.length() < 0.02:
		return
	var up: Vector3 = Vector3.UP if absf(span.normalized().y) < 0.95 else Vector3.BACK
	var aim: Basis = Basis.looking_at(span.normalized(), up, true)
	_sleeve.global_transform = Transform3D(Basis(aim.x, aim.y, aim.z * span.length()), shoulder)
	# The fingers wrap around the sleeve of the captive, not along it.
	var reach: Vector3 = span.slide(along.normalized()).normalized()
	_hand.global_transform = Transform3D(
		Basis(along.normalized(), reach.cross(along.normalized()), reach), elbow - reach * 0.09
	)
