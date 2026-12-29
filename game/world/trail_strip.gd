@tool
class_name TrailStrip
extends RefCounted

## Geometry is immutable. Two travellers can share a strip while using
## different seasonal materials, independently of the editor preview.
const COLUMNS: int = 8
const STEP: float = 0.56
static var _cache: Dictionary[int,WeakRef] = {}
var surface: ArrayMesh
var border: MultiMesh
var frost: MultiMesh
var grass: MultiMesh
var flowers: MultiMesh
var banks: MultiMesh
var straw: MultiMesh
var litter: MultiMesh
var dots: PackedVector3Array = []
var _soil: GroundProfile
var _width: float
var _local: Transform3D
var _offset: float
var _stones: ArtPack
var _garden: ArtPack
var _winter: ArtPack


static func build(
	curve: Curve3D,
	pose: Transform3D,
	width: float,
	woods: bool,
	loop: bool,
	altitude: bool,
	lane: bool = false
) -> TrailStrip:
	var baked: PackedVector3Array = curve.get_baked_points()
	var key: int = hash([pose, width, woods, altitude, loop, lane, baked])
	if not Engine.is_editor_hint() and _cache.has(key):
		var existing: TrailStrip = _cache[key].get_ref()
		if existing:
			return existing
	var result: TrailStrip = TrailStrip.new()
	result._soil = GroundProfile.current() if altitude else null
	result._width = width
	result._local = pose.affine_inverse()
	# The ground and strip use different triangulations. Leave enough
	# clearance for a rounded woodland ridge between height samples.
	result._offset = 0.032 if woods else -0.009
	var length: float = curve.get_baked_length()
	var steps: int = maxi(2, ceili(length / STEP))
	for i: int in range(steps + 1):
		var p: Vector3 = pose * curve.sample_baked(i * length / steps, true)
		result.dots.append(p)
	result._ribbon(loop, lane)
	if not woods:
		result._edge(lane)
		if lane:
			result._banks()
	if not Engine.is_editor_hint():
		_cache[key] = weakref(result)
	return result


func _surface(at: Vector3) -> Vector3:
	if _soil:
		at.y = _soil.height(Vector2(at.x, at.z))
	at.y += _offset
	return at


func _right(row: int) -> Vector3:
	var previous: Vector3 = dots[maxi(0, row - 1)]
	var next: Vector3 = dots[mini(row + 1, dots.size() - 1)]
	var direction: Vector3 = next - previous
	return Vector3(direction.z, 0, -direction.x).normalized()


func _ribbon(loop: bool, lane: bool) -> void:
	var rows: int = dots.size()
	var stride: int = COLUMNS + 1
	var vertices: PackedVector3Array = []
	var tex: PackedVector2Array = []
	var normals: PackedVector3Array = []
	var colors: PackedColorArray = []
	var triangles: PackedInt32Array = []
	var length: float = 0.0
	for i: int in range(rows):
		var point: Vector3 = dots[i]
		var side: Vector3 = _right(i)
		if i > 0:
			length += dots[i - 1].distance_to(point)
		var taper: float = 1.0 if loop else smoothstep(0, 2 if lane else 4, mini(i, rows - 1 - i))
		for j: int in range(stride):
			var across: float = float(j) / COLUMNS
			var sample: Vector3 = _surface(point + side * ((across - 0.5) * _width))
			vertices.append(_local * sample)
			tex.append(Vector2(across, length / (_width * 2.0)))
			colors.append(Color(1, 1, 1, taper))
			if i > 0 and j > 0:
				var p: int = i * stride + j
				triangles.append_array(
					PackedInt32Array([p - stride - 1, p - stride, p - 1, p - 1, p - stride, p])
				)
	for i: int in range(rows):
		for j: int in range(stride):
			var current: int = i * stride + j
			var along: Vector3 = (
				vertices[mini(i + 1, rows - 1) * stride + j] - vertices[maxi(i - 1, 0) * stride + j]
			)
			var crossway: Vector3 = (
				vertices[current + int(j < COLUMNS)] - vertices[current - int(j > 0)]
			)
			normals.append(along.cross(crossway).normalized())
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = tex
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = triangles
	surface = ArrayMesh.new()
	surface.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)


func _edge(lane: bool) -> void:
	_stones = ArtPack.get_pack("roadside")
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 321
	var stones: Array[Transform3D] = []
	var ice: Array[Transform3D] = []
	var tufts: Array[Transform3D] = []
	var blossoms: Array[Transform3D] = []
	var petals: Array[Transform3D] = []
	for i: int in range(1, dots.size() - 1):
		var margin: float = _width * 0.5 + random.randf_range(-0.02, 0.38)
		var at: Vector3 = _surface(dots[i] + _right(i) * margin * (1 if i % 2 else -1))
		var size: float = random.randf_range(0.055, 0.16)
		var turn: Basis = Basis(Vector3.UP, random.randf() * PI)
		var rock: Basis = turn * Basis.from_scale(Vector3(size, size * 0.51, size * 1.39))
		stones.append(_local * Transform3D(rock, at - Vector3.UP * 0.038))
		if i % 3 == 0:
			var cap: Basis = Basis.from_scale(Vector3(size * 1.2, 0.06, size * 1.34))
			ice.append(_local * Transform3D(cap, at))
		if lane:
			_hedge(i, random, tufts, blossoms, petals)
			continue
		if i < 4 or i > dots.size() - 4:
			continue
		var distance: float = _width * 0.5 + random.randf_range(0.76, 1.52)
		var root: Vector3 = _surface(dots[i] + _right(i) * distance * (1 if i % 2 else -1))
		var height: float = random.randf_range(0.17, 0.44)
		_grow(root, height, i % 5 == 0, random, tufts, blossoms)
	_garden = ArtPack.get_pack("verge")
	grass = _batch(patch(false, 0), tufts)
	flowers = _batch(patch(true, 0), blossoms)
	border = _edge_set("trail", stones)
	frost = _edge_set("trail_snow", ice)
	if lane:
		var image: Dictionary = _garden.objects["litter_autumn"].surfaces[0]
		litter = _batch(_garden._mesh(image), petals)


func _hedge(
	row: int,
	random: RandomNumberGenerator,
	tufts: Array[Transform3D],
	blossoms: Array[Transform3D],
	petals: Array[Transform3D]
) -> void:
	for side: int in [-1, 1]:
		var normal: Vector3 = _right(row) * side
		var verge: Vector3 = dots[row] + normal * (_width * 0.5 + random.randf_range(0.03, 0.82))
		if random.randf() < 0.58:
			var height: float = random.randf_range(0.23, 0.63)
			for i: int in range(5):
				var foot: Vector3 = verge
				foot.x += random.randf_range(-0.43, 0.43)
				foot.z += random.randf_range(-0.43, 0.43)
				_grow(
					_surface(foot),
					height * random.randf_range(0.53, 1.0),
					random.randf() < 0.13,
					random,
					tufts,
					blossoms
				)
		if random.randf() < 0.46:
			var size: float = random.randf_range(0.84, 1.58)
			var fallen: Vector3 = _surface(verge - normal * 0.87)
			fallen.y += random.randf_range(0.012, 0.018)
			var flat: Basis = (
				Basis(Vector3.UP, random.randf() * TAU) * Basis(Vector3.RIGHT, -PI / 2)
			)
			petals.append(_local * Transform3D(flat.scaled(Vector3.ONE * size), fallen))


func _grow(
	root: Vector3,
	height: float,
	flowering: bool,
	random: RandomNumberGenerator,
	tufts: Array[Transform3D],
	blossoms: Array[Transform3D]
) -> void:
	var width: float = height * random.randf_range(1.44, 2.68)
	root.y += height * 0.48 - 0.052
	var yaw: float = random.randf() * TAU
	for side: int in range(2):
		var blade: Basis = Basis.from_euler(
			Vector3(random.randf_range(-0.13, 0.13), yaw + side * PI / 2, 0)
		)
		var stem: Basis = blade * Basis.from_scale(Vector3(width, height, 1))
		var pose: Transform3D = _local * Transform3D(stem, root)
		if side == 0 and flowering:
			blossoms.append(pose)
		else:
			tufts.append(pose)


func fallen_leaves(season: int) -> ShaderMaterial:
	var image: Dictionary = _garden.objects["litter_" + School.SEASONS[season]].surfaces[0]
	return _garden._material(image, false)


func _edge_set(key: String, poses: Array[Transform3D]) -> MultiMesh:
	var entry: Dictionary = _stones.objects[key].surfaces[0]
	return _batch(_stones._mesh(entry), poses)


func _banks() -> void:
	_winter = ArtPack.get_pack("gardens")
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 81130
	var drifts: Array[Transform3D] = []
	var shoots: Array[Transform3D] = []
	for i: int in range(2, dots.size() - 2, 3):
		var line: Vector3 = _right(i)
		var facing: Basis = Basis(Vector3.UP, atan2(-line.z, line.x))
		for side: int in [-1, 1]:
			var distance: float = _width * 0.5 + random.randf_range(0.17, 0.79)
			var foot: Vector3 = _surface(dots[i] + distance * side * line)
			var shape: Vector3 = Vector3(
				random.randf_range(0.65, 1.24),
				random.randf_range(0.58, 1.27),
				random.randf_range(0.56, 1.45)
			)
			drifts.append(_local * Transform3D(facing * Basis.from_scale(shape), foot))
			if random.randf() < 0.28:
				var turn: Basis = Basis(Vector3.UP, random.randf() * TAU)
				shoots.append(_local * Transform3D(turn, foot))
	banks = _winter_batch("drift_winter", drifts)
	straw = _winter_batch("straw_winter", shoots)


func _winter_batch(model: String, poses: Array[Transform3D]) -> MultiMesh:
	var section: Dictionary = _winter.objects[model].surfaces[0]
	return _batch(_winter._mesh(section), poses)


func winter_material(model: String) -> ShaderMaterial:
	var section: Dictionary = _winter.objects[model].surfaces[0]
	return _winter._material(section, false)


func _batch(shape: Mesh, poses: Array[Transform3D]) -> MultiMesh:
	var mesh: MultiMesh = MultiMesh.new()
	mesh.transform_format = MultiMesh.TRANSFORM_3D
	mesh.mesh = shape
	mesh.instance_count = poses.size()
	for i: int in range(poses.size()):
		mesh.set_instance_transform(i, poses[i])
	return mesh


func material(frozen: bool) -> ShaderMaterial:
	var key: String = "trail_snow" if frozen else "trail"
	var entry: Dictionary = _stones.objects[key].surfaces[0]
	return _stones._material(entry, false)


func _tuft(bloom: bool, index: int) -> Dictionary:
	var name_id: String = "flowers_" + School.SEASONS[index]
	var list: Array = _garden.objects[name_id].surfaces
	var first: String = list[0].picture
	for item: Dictionary in list:
		if item.has("instances") and (item.picture != first) == bloom:
			return item
	return list[0]


func patch(bloom: bool, index: int) -> ArrayMesh:
	return _garden._mesh(_tuft(bloom, index))


func vegetation(bloom: bool, index: int) -> ShaderMaterial:
	var original: ShaderMaterial = _garden._material(_tuft(bloom, index), false)
	return original.duplicate() as ShaderMaterial
