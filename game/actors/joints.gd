@tool
class_name Joints
extends RefCounted

## Local joint controls for imported Skeleton3D characters with named bones.
## The source poses use intrinsic XYZ angles.
var rig: Skeleton3D
var bones: Dictionary[StringName,int] = {}


func bind(skeleton: Skeleton3D) -> void:
	rig = skeleton
	bones.clear()
	for i: int in range(rig.get_bone_count()):
		bones[rig.get_bone_name(i)] = i


func turn(key: StringName, angles: Vector3) -> void:
	if bones.has(key):
		var basis: Basis = Basis.from_euler(angles, EULER_ORDER_XYZ)
		rig.set_bone_pose_rotation(bones[key], basis.get_rotation_quaternion())


func move(key: StringName, offset: Vector3) -> void:
	if bones.has(key):
		rig.set_bone_pose_position(bones[key], offset)


func resize(key: StringName, size: Vector3) -> void:
	if bones.has(key):
		rig.set_bone_pose_scale(bones[key], size)


func rest(key: StringName) -> Vector3:
	return rig.get_bone_rest(bones[key]).origin


func orient(key: StringName, angle: Quaternion) -> void:
	rig.set_bone_pose_rotation(bones[key], angle)


func rotation(key: StringName) -> Quaternion:
	return rig.get_bone_pose_rotation(bones[key])
