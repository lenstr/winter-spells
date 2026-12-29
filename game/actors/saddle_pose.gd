class_name SaddlePose
extends RefCounted

## Sockets in the animated griffin's body share the frame of the seat.
## Express them once in the rider's rest space. During takeoff the
## rider blends from standing into this grip and the two stirrups.
const ORIGIN: Vector3 = Vector3(0, -0.54, 0)
const FOOT: Vector3 = Vector3(0, -0.113, -0.055)
var pommel: Vector3
var _plates: PackedVector3Array
var _legs: Array[Footwork.Leg] = []


func _init(mount: Skeleton3D, rider: Skeleton3D) -> void:
	var origin: Vector3 = mount.get_bone_rest(mount.find_bone(&"seat")).origin + ORIGIN
	pommel = mount.get_bone_rest(mount.find_bone(&"pommel")).origin - origin
	for i: int in range(2):
		var bone: int = mount.find_bone("stirrup_%d" % i)
		_plates.append(mount.get_bone_rest(bone).origin - origin)
	bind(rider)


func bind(rider: Skeleton3D) -> void:
	_legs.clear()
	for i: int in range(2):
		var leg: Footwork.Leg = Footwork.Leg.new(rider, i)
		leg.bend = Vector3(leg.side * 0.96, 0.54, -1)
		leg.sole = Basis(Vector3.UP, -0.13 * leg.side)
		leg.aim = _plates[i] - leg.sole * FOOT
		_legs.append(leg)


func plant(rider: Skeleton3D, weight: float) -> void:
	var height: float = rider.get_bone_pose_position(rider.find_bone(&"pelvis")).y
	for leg: Footwork.Leg in _legs:
		leg.solve(rider, height, smoothstep(0.23, 1.0, weight))
