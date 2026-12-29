@tool
class_name RiverBed
extends Path3D

## The bed and both banks follow this curve. Move a point in the editor and
## the ground, the collisions and the compass move together.
const PATCH: float = 20.0
const ALONG: float = 1.25
## Offsets from the middle, in half widths, and then metres beyond the edge.
const FLAT: Array[float] = [0.0, 0.16, 0.33, 0.5, 0.66, 0.82, 0.94]
const SLOPE: Array[float] = [0.0, 0.7, 1.4, 2.2, 3.1, 4.2, 5.4, 7.0]
const GROUND: Shader = preload("res://game/shaders/river_bed.gdshader")

## Half widths of the flat bed in metres, evenly spaced along the curve.
@export var widths: PackedFloat32Array = [8, 8]
## Level places for dwellings. X and Z in local metres, then the radius.
@export var pads: Array[Vector3] = []

var course: RiverCourse
var _paint: ShaderMaterial


func survey(origin: Vector3) -> RiverCourse:
	course = RiverCourse.new(curve, widths, pads, origin)
	return course


func build(reaches: Array[RiverReach]) -> void:
	_paint = ShaderMaterial.new()
	_paint.shader = GROUND
	var count: int = ceili(course.length / PATCH)
	for i: int in range(count):
		var rows: Array[Transform2D] = []
		var stations: PackedFloat32Array = []
		var first: float = course.length * i / count
		var last: float = course.length * (i + 1) / count
		var steps: int = ceili((last - first) / ALONG)
		for k: int in range(steps + 1):
			var s: float = lerpf(first, last, float(k) / steps)
			var way: Vector2 = course.along(s)
			rows.append(Transform2D(-way.orthogonal(), way, course.spot(s)))
			stations.append(s)
		_patch(rows, stations, _offsets(true), reaches)
	for end: int in [0, 1]:
		var s: float = course.length * end
		var way: Vector2 = course.along(s)
		var rows: Array[Transform2D] = []
		var stations: PackedFloat32Array = []
		for k: int in range(19):
			# The half disc closes the river, with the same winding.
			var turn: float = PI * (k / 18.0 + (0 if end else 1))
			var side: Vector2 = (-way.orthogonal()).rotated(-turn)
			rows.append(Transform2D(side, side.orthogonal(), course.spot(s)))
			stations.append(s)
		_patch(rows, stations, _offsets(false), reaches)


func _offsets(both: bool) -> PackedVector2Array:
	var half: PackedVector2Array = []
	for part: float in FLAT:
		half.append(Vector2(part, 0))
	for metres: float in SLOPE:
		half.append(Vector2(1, metres))
	if not both:
		return half
	var full: PackedVector2Array = []
	for i: int in range(half.size() - 1, 0, -1):
		full.append(-half[i])
	full.append_array(half)
	return full


func _patch(
	rows: Array[Transform2D],
	stations: PackedFloat32Array,
	offsets: PackedVector2Array,
	reaches: Array[RiverReach]
) -> void:
	var points: PackedVector3Array = []
	var normals: PackedVector3Array = []
	var colours: PackedColorArray = []
	var indices: PackedInt32Array = []
	var columns: int = offsets.size()
	var base: Vector3 = Vector3(rows[0].origin.x, course.ceiling(), rows[0].origin.y)
	for r: int in range(rows.size()):
		var s: float = stations[r]
		var wide: float = course.width(s)
		var tones: Array[Color] = shades(reaches, s)
		for c: int in range(columns):
			var offset: float = offsets[c].x * wide + offsets[c].y
			var at: Vector2 = rows[r].origin + rows[r].x * offset
			var y: float = course.surface(at, s, offset)
			points.append(Vector3(at.x, y, at.y) - base)
			var dx: float = course.surface(at + rows[r].x * 0.4, s, offset + 0.4) - y
			var dz: float = course.surface(at + rows[r].y * 0.4, s, offset) - y
			var normal: Vector2 = -(rows[r].x * dx + rows[r].y * dz) / 0.4
			normals.append(Vector3(normal.x, 1, normal.y).normalized())
			var edge: float = course.beyond(at, s, offset)
			var tint: Color = tones[0].lerp(tones[1], smoothstep(-1.6, 1.8, edge))
			tint.a = smoothstep(-0.8, 1.4, edge)
			colours.append(tint)
	for r: int in range(rows.size() - 1):
		for c: int in range(columns - 1):
			var a: int = r * columns + c
			indices.append_array([a, a + columns, a + 1, a + 1, a + columns, a + columns + 1])
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_COLOR] = colours
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh: ArrayMesh = ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var part: MeshInstance3D = MeshInstance3D.new()
	part.mesh = mesh
	part.material_override = _paint
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(part, false, Node.INTERNAL_MODE_BACK)
	part.global_position = base


## Sand and shore at this distance, blended across the borders of a reach.
static func shades(reaches: Array[RiverReach], s: float) -> Array[Color]:
	var sand: Color = reaches[0].sand
	var shore: Color = reaches[0].shore
	for reach: RiverReach in reaches:
		var share: float = smoothstep(reach.from - 9, reach.from + 9, s)
		sand = sand.lerp(reach.sand, share)
		shore = shore.lerp(reach.shore, share)
	return [sand, shore]
