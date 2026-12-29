@tool
class_name PosePalette
extends Skeleton3D

## The Compatibility renderer otherwise produces a new deformed vertex buffer
## for each animated mesh in each view. Keep the shared bind pose on the GPU
## and upload just three rows per bone. Skeleton3D still owns the live pose.
var matrices: ImageTexture
var _table: Image
var _inverse: Array[Transform3D] = []
var uploaded: int = 0


func prepare() -> void:
	_table = Image.create_empty(3, get_bone_count(), false, Image.FORMAT_RGBAF)
	for i: int in range(get_bone_count()):
		_inverse.append(get_bone_global_rest(i).affine_inverse())
		_row(i, Transform3D.IDENTITY)
	matrices = ImageTexture.create_from_image(_table)
	skeleton_updated.connect(sync)
	visibility_changed.connect(sync)


func sync() -> void:
	if not is_visible_in_tree() or not matrices:
		return
	for i: int in range(_inverse.size()):
		_row(i, get_bone_global_pose(i) * _inverse[i])
	matrices.update(_table)
	uploaded += 1


func _row(i: int, pose: Transform3D) -> void:
	var basis_now: Basis = pose.basis
	_table.set_pixel(0, i, Color(basis_now.x.x, basis_now.y.x, basis_now.z.x, pose.origin.x))
	_table.set_pixel(1, i, Color(basis_now.x.y, basis_now.y.y, basis_now.z.y, pose.origin.y))
	_table.set_pixel(2, i, Color(basis_now.x.z, basis_now.y.z, basis_now.z.z, pose.origin.z))
