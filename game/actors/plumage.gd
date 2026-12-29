@tool
class_name Plumage
extends RefCounted


## A mirrored shoulder holds each wing. Finger feathers flex a fraction
## of a stroke later in the material. Zero lift folds the wings at rest.
static func position(
	rig: Skeleton3D, t: float, flight: float, power: float, phase: float, bank: float
) -> void:
	var fold: float = 1.0 - School.smooth(0.02, 0.89, flight)
	var stroke: float = sin(phase) * power
	for i: int in range(2):
		var side: float = -1 if i == 0 else 1
		var roll: float = (
			0.014 * cos(t * 2.34)
			- fold * 0.104
			+ flight * (0.125 + stroke * 0.68 - side * bank * 0.126)
		)
		var rotation: Vector3 = Vector3(
			1.4 * fold - 0.086 * flight, -1.511 * fold - 0.054 * flight, roll
		)
		var spine: Basis = (
			Basis.from_scale(Vector3(side, 1, 1)) * Basis.from_euler(rotation, EULER_ORDER_YZX)
		)
		spine *= Basis.from_scale(Vector3(1.0 - 0.49 * fold, 1.0 - 0.28 * fold, 1.0 - 0.44 * fold))
		var at: Vector3 = Vector3(side * (0.305 + fold * 0.152), 1.335, -0.46)
		rig.set_bone_pose(rig.find_bone("wing_%d" % i), Transform3D(spine, at))
