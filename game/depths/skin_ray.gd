class_name SkinRay
extends RefCounted

## Each rigid part uses one immutable TriangleMesh in its joint's local space.
## Only genuinely blended faces (jaw, teeth and tail) need to be posed on tap.
## The source buffers are shared by native skinning and the GPU bone palette.
var rigid: Dictionary[int,TriangleMesh] = {}
var flexible: PackedInt32Array = []
var _base: PackedVector3Array = []
var _bones: PackedInt32Array = []
var _weights: PackedFloat32Array = []
var _inverse: Array[Transform3D] = []
var _sample: PackedVector3Array = []


class SetOfFaces:
	var vertices: PackedVector3Array = []


func _init(pack: ArtPack, model: String, rig: Skeleton3D) -> void:
	var meta: Dictionary = pack.objects[model]
	var surfaces: Array = meta.surfaces
	assert(surfaces.size() == 1)
	var body: Dictionary = surfaces[0]
	var data: Dictionary = body.arrays
	var vertices: PackedVector3Array = pack.block(data.vertices).to_vector3_array()
	var bones: PackedInt32Array = pack.block(data.bones).to_int32_array()
	var weights: PackedFloat32Array = pack.block(data.weights).to_float32_array()
	var indices: PackedInt32Array = pack.block(data.indices).to_int32_array()
	var parts: Dictionary[int,SetOfFaces] = {}
	var used: Dictionary[int,int] = {}
	for i: int in range(rig.get_bone_count()):
		_inverse.append(rig.get_bone_global_rest(i).affine_inverse())
	for i: int in range(0, indices.size(), 3):
		var a: int = indices[i]
		var b: int = indices[i + 1]
		var c: int = indices[i + 2]
		var joint: int = bones[a * 4]
		var fixed: bool = (
			joint == bones[b * 4]
			and joint == bones[c * 4]
			and weights[a * 4] == 1
			and weights[b * 4] == 1
			and weights[c * 4] == 1
		)
		if fixed:
			if not parts.has(joint):
				parts[joint] = SetOfFaces.new()
			var faces: SetOfFaces = parts[joint]
			var pose: Transform3D = _inverse[joint]
			faces.vertices.append(pose * vertices[a])
			faces.vertices.append(pose * vertices[b])
			faces.vertices.append(pose * vertices[c])
		else:
			for step: int in range(3):
				var index: int = indices[i + step]
				if not used.has(index):
					used[index] = _base.size()
					_base.append(vertices[index])
					for j: int in range(4):
						_bones.append(bones[index * 4 + j])
						_weights.append(weights[index * 4 + j])
				flexible.append(used[index])
	for joint: int in parts:
		var mesh: TriangleMesh = TriangleMesh.new()
		if mesh.create_from_faces(parts[joint].vertices):
			rigid[joint] = mesh
	_sample.resize(_base.size())


func _deform(rig: Skeleton3D) -> void:
	var transforms: Array[Transform3D] = []
	for i: int in range(_inverse.size()):
		transforms.append(rig.get_bone_global_pose(i) * _inverse[i])
	for i: int in range(_base.size()):
		var origin: Vector3 = Vector3.ZERO
		for j: int in range(i * 4, i * 4 + 4):
			var weight: float = _weights[j]
			if weight > 0:
				origin += (transforms[_bones[j]] * _base[i]) * weight
		_sample[i] = origin


func hit(rig: Skeleton3D, origin: Vector3, direction: Vector3) -> Vector3:
	var first: Vector3 = rig.to_local(origin)
	var end: Vector3 = rig.to_local(origin + direction * 56)
	var towards: Vector3 = first.direction_to(end)
	var closest: float = INF
	var point: Vector3 = Vector3.INF
	for index: int in rigid:
		var model: Transform3D = rig.get_bone_global_pose(index)
		var inverse: Transform3D = model.affine_inverse()
		var result: Dictionary = rigid[index].intersect_segment(inverse * first, inverse * end)
		if result:
			var spot: Vector3 = result.position
			var at: Vector3 = model * spot
			var d: float = first.distance_squared_to(at)
			if d < closest:
				point = at
				closest = d
	if flexible:
		_deform(rig)
		for i: int in range(0, flexible.size(), 3):
			var a: Vector3 = _sample[flexible[i]]
			var b: Vector3 = _sample[flexible[i + 1]]
			var c: Vector3 = _sample[flexible[i + 2]]
			var crossing: Variant = Geometry3D.ray_intersects_triangle(first, towards, a, b, c)
			if crossing is Vector3:
				var pos: Vector3 = crossing
				var distance: float = first.distance_squared_to(pos)
				if distance < closest:
					point = pos
					closest = distance
	return rig.to_global(point) if point.is_finite() else Vector3.INF
