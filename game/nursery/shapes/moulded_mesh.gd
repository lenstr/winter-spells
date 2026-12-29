@tool
class_name MouldedMesh
extends PrimitiveMesh

## A closed soft form for toys. A subclass describes one surface in two
## parameters. Around goes counterclockwise seen from the end of the form.
@export_range(3, 48, 1) var around: int = 14:
	set(value):
		around = value
		request_update()
@export_range(1, 48, 1) var along: int = 8:
	set(value):
		along = value
		request_update()

const NUDGE: float = 0.004


func _form(_turn: float, _length: float) -> Vector3:
	return Vector3.ZERO


func _create_mesh_array() -> Array:
	var points: PackedVector3Array = []
	var normals: PackedVector3Array = []
	var uv: PackedVector2Array = []
	var indices: PackedInt32Array = []
	var row: int = around + 1
	for j: int in range(along + 1):
		var v: float = float(j) / along
		# The poles collapse to a point. Take their normal just inside.
		var inner: float = clampf(v, NUDGE * 2, 1.0 - NUDGE * 2)
		for i: int in range(row):
			var u: float = float(i % around) / around
			var side: Vector3 = _form(u + NUDGE, inner) - _form(u - NUDGE, inner)
			var rise: Vector3 = _form(u, inner + NUDGE) - _form(u, inner - NUDGE)
			points.append(_form(u, v))
			normals.append(side.cross(rise).normalized())
			uv.append(Vector2(float(i) / around, v))
	for j: int in range(along):
		for i: int in range(around):
			var a: int = j * row + i
			var b: int = a + row
			indices.append_array(PackedInt32Array([a, b, a + 1, a + 1, b, b + 1]))
	var data: Array = []
	data.resize(Mesh.ARRAY_MAX)
	data[Mesh.ARRAY_VERTEX] = points
	data[Mesh.ARRAY_NORMAL] = normals
	data[Mesh.ARRAY_TEX_UV] = uv
	data[Mesh.ARRAY_INDEX] = indices
	return data


static func smooth(points: PackedVector3Array, fraction: float) -> Vector3:
	var count: int = points.size()
	if count == 0:
		return Vector3.ZERO
	if count == 1:
		return points[0]
	var at: float = clampf(fraction, 0, 1) * (count - 1)
	var i: int = mini(int(at), count - 2)
	var first: Vector3 = points[i]
	var last: Vector3 = points[i + 1]
	var before: Vector3 = points[i - 1] if i > 0 else first * 2 - last
	var after: Vector3 = points[i + 2] if i + 2 < count else last * 2 - first
	return first.cubic_interpolate(last, before, after, at - i)
