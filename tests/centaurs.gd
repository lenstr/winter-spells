extends SceneTree

var failures: int = 0
var worst: float = 0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var pack: ArtPack = ArtPack.get_pack("centaurs")
	for model: String in pack.objects:
		var rig: Skeleton3D = pack.make(model) as Skeleton3D
		root.add_child(rig)
		var eye: int = rig.find_bone(&"eyes")
		var chest: int = rig.find_bone(&"chest")
		var shape: Vector3 = rig.get_bone_pose_scale(chest)
		_check(shape.y > 1.1 and shape.x >= shape.y, model + " torso proportions")
		var centres: PackedVector3Array = _centres(pack, model, eye)
		var inverse: Transform3D = rig.get_bone_global_rest(eye).affine_inverse()
		var open: Transform3D = rig.get_bone_global_pose(eye) * inverse
		rig.set_bone_pose_scale(eye, Vector3(1, 0.041, 1))
		var closed: Transform3D = rig.get_bone_global_pose(eye) * inverse
		_check(closed.basis.y.length() < open.basis.y.length() * 0.05, model + " closes eyes")
		for centre: Vector3 in centres:
			var movement: float = (open * centre).distance_to(closed * centre)
			worst = maxf(worst, movement)
			_check(movement < 0.007, model + " eye shifted " + str(movement))
		rig.free()
	print(
		"Centaur poses ",
		pack.objects.size(),
		", max blink displacement ",
		worst,
		", failures ",
		failures
	)
	quit(1 if failures else 0)


## Use the weighted vertices of each eye, independently of the rig pivot.
## A bind matrix that already includes the chest scale raises the eyes
## above the brows when the animated eyelid joint contracts.
func _centres(pack: ArtPack, model: String, eye: int) -> PackedVector3Array:
	var centres: PackedVector3Array = [Vector3.ZERO, Vector3.ZERO]
	var sizes: PackedInt32Array = [0, 0]
	for part: Dictionary in pack.objects[model].surfaces:
		var stream: Dictionary = part.arrays
		var vertices: PackedVector3Array = pack.block(stream.vertices).to_vector3_array()
		var bones: PackedInt32Array = pack.block(stream.bones).to_int32_array()
		for i: int in range(vertices.size()):
			if bones[4 * i] == eye:
				var side: int = int(vertices[i].x > 0)
				centres[side] += vertices[i]
				sizes[side] += 1
	for side: int in range(2):
		_check(sizes[side] > 0, model + " eye vertices")
		centres[side] /= maxi(1, sizes[side])
	return centres


func _check(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1
