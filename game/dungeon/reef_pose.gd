@tool
class_name ReefPose
extends RefCounted

## Gestures laid over the ordinary swimming cycle of the same skeleton.
## Every call blends from the pose that the resident has already taken.


static func turn(rig: Skeleton3D, joint: StringName, angles: Vector3, weight: float = 1.0) -> void:
	var bone: int = rig.find_bone(joint)
	if bone < 0 or weight <= 0:
		return
	var goal: Quaternion = Basis.from_euler(angles, EULER_ORDER_XYZ).get_rotation_quaternion()
	rig.set_bone_pose_rotation(bone, rig.get_bone_pose_rotation(bone).slerp(goal, weight))


static func shift(rig: Skeleton3D, joint: StringName, amount: Vector3) -> void:
	var bone: int = rig.find_bone(joint)
	rig.set_bone_pose_position(bone, rig.get_bone_pose_position(bone) + amount)


## Scale a feature about its own centre instead of the pivot of the head.
static func open(rig: Skeleton3D, joint: StringName, centre: Vector3, size: Vector3) -> void:
	var bone: int = rig.find_bone(joint)
	var rest: Vector3 = rig.get_bone_rest(bone).origin
	rig.set_bone_pose_scale(bone, size)
	rig.set_bone_pose_position(bone, rest + centre * (Vector3.ONE - size))


static func joint(rig: Skeleton3D, name: StringName, offset: Vector3 = Vector3.ZERO) -> Vector3:
	return rig.global_transform * (rig.get_bone_global_pose(rig.find_bone(name)) * offset)


## The left hand always keeps the trident, so its wrist cancels the arm.
static func trident(rig: Skeleton3D, shoulder: Vector3, elbow: Vector3, lean: Vector3) -> void:
	turn(rig, &"arm_0_shoulder", shoulder)
	turn(rig, &"arm_0_elbow", elbow)
	var arm: Basis = (
		Basis.from_euler(shoulder, EULER_ORDER_XYZ) * Basis.from_euler(elbow, EULER_ORDER_XYZ)
	)
	var hand: Basis = arm.inverse() * Basis.from_euler(lean, EULER_ORDER_XYZ)
	rig.set_bone_pose_rotation(
		rig.find_bone(&"arm_0_hand"), hand.orthonormalized().get_rotation_quaternion()
	)


static func syllables(seconds: float) -> float:
	return 0.5 + 0.5 * sin(seconds * 15.6 + 0.9 * sin(seconds * 5.3))


static func laughter(seconds: float) -> float:
	return pow(0.5 + 0.5 * sin(seconds * TAU * 4.1), 1.4)
