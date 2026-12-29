@tool
class_name ArmContact
extends RefCounted

## Solve the two rigid links in the shoulder parent's frame. Riders
## and residents use different lengths and different shoulder parents.
const LEAN: float = 0.28


static func work(rig: Skeleton3D, hand: int, amount: float, goal: Vector3) -> void:
	var upper: int = rig.get_bone_parent(rig.get_bone_parent(hand))
	var rest: Vector3 = rig.get_bone_rest(upper).origin
	rig.set_bone_pose_position(upper, rest + Vector3(0, 0.138, -0.075) * amount)
	if amount > 0 and goal.is_finite():
		reach(rig, hand, -1, amount, rig.to_local(goal))


static func steady(rig: Skeleton3D, hand: int, t: float) -> void:
	# Keep the item in the other hand upright even while leaning forward.
	var elbow: int = rig.get_bone_parent(hand)
	var orientation: Quaternion = rig.get_bone_global_pose(elbow).basis.get_rotation_quaternion()
	var sway: Quaternion = Quaternion(Vector3.BACK, 0.045 * sin(t * 2.84))
	rig.set_bone_pose_rotation(hand, orientation.inverse() * sway)


static func reach(rig: Skeleton3D, hand: int, side: float, amount: float, contact: Vector3) -> void:
	var lower: int = rig.get_bone_parent(hand)
	var upper: int = rig.get_bone_parent(lower)
	var torso: Transform3D = rig.get_bone_global_pose(rig.get_bone_parent(upper))
	var ray: Vector3 = torso.affine_inverse() * contact - rig.get_bone_pose_position(upper)
	if ray.is_zero_approx():
		return
	var direction: Vector3 = ray.normalized()
	var a: float = rig.get_bone_rest(lower).origin.length()
	var b: float = rig.get_bone_rest(hand).origin.length()
	var distance: float = clampf(ray.length(), absf(a - b) + 0.01, a + b)
	var joint_distance: float = (a * a + distance * distance - b * b) / (2 * distance)
	var bend: float = sqrt(maxf(0, a * a - joint_distance * joint_distance))
	var outward: Vector3 = Vector3(side, -0.63, 0.45).slide(direction).normalized()
	var elbow: Vector3 = direction * joint_distance + outward * bend
	var first: Quaternion = Quaternion(Vector3.DOWN, elbow.normalized())
	var second: Quaternion = first.inverse() * Quaternion(Vector3.DOWN, (ray - elbow).normalized())
	rig.set_bone_pose_rotation(upper, rig.get_bone_pose_rotation(upper).slerp(first, amount))
	rig.set_bone_pose_rotation(lower, rig.get_bone_pose_rotation(lower).slerp(second, amount))
