@tool
class_name StoneMesh
extends RefCounted

## Small pieces of masonry share one vertex buffer and the reef material.
## Colours are linear. A negative finish gilds the metal, a positive one glows.
var _points: PackedVector3Array = []
var _normals: PackedVector3Array = []
var _colours: PackedColorArray = []
var _finish: PackedVector2Array = []


func triangle(a: Vector3, b: Vector3, c: Vector3, colour: Color, finish: float = 0) -> void:
	var normal: Vector3 = (c - a).cross(b - a)
	if normal.length_squared() < 0.0000000001:
		return
	normal = normal.normalized()
	for point: Vector3 in [a, b, c]:
		_put(point, normal, colour, finish)


func _put(point: Vector3, normal: Vector3, colour: Color, finish: float) -> void:
	_points.append(point)
	_normals.append(normal)
	_colours.append(colour)
	_finish.append(Vector2(finish, 0))


func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, colour: Color, finish: float = 0) -> void:
	triangle(a, b, c, colour, finish)
	triangle(a, c, d, colour, finish)


## A chamfered block. The chamfer catches the light on dark masonry.
func block(
	pose: Transform3D, size: Vector3, chamfer: float, colour: Color, finish: float = 0
) -> void:
	var half: Vector3 = size * 0.5
	var cut: float = minf(chamfer, minf(half.x, minf(half.y, half.z)) * 0.9)
	for axis: int in range(3):
		var u: int = (axis + 1) % 3
		var v: int = (axis + 2) % 3
		for side: int in [-1, 1]:
			var face: Array[Vector3] = []
			for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
				var point: Vector3 = Vector3.ZERO
				point[axis] = half[axis] * side
				point[u] = (half[u] - cut) * corner.x
				point[v] = (half[v] - cut) * corner.y
				face.append(pose * point)
			_facing(face, pose.basis[axis] * side, colour, finish)
	# Twelve bevels, then the eight corner facets.
	for axis: int in range(3):
		var u: int = (axis + 1) % 3
		var v: int = (axis + 2) % 3
		for su: int in [-1, 1]:
			for sv: int in [-1, 1]:
				var strip: Array[Vector3] = []
				for step: Vector2 in [Vector2(-1, 0), Vector2(1, 0), Vector2(1, 1), Vector2(-1, 1)]:
					var point: Vector3 = Vector3.ZERO
					point[axis] = (half[axis] - cut) * step.x
					point[u] = (half[u] - cut * step.y) * su
					point[v] = (half[v] - cut * (1 - step.y)) * sv
					strip.append(pose * point)
				var out: Vector3 = pose.basis[u] * su + pose.basis[v] * sv
				_facing(strip, out, colour.lightened(0.07), finish)
	for sx: int in [-1, 1]:
		for sy: int in [-1, 1]:
			for sz: int in [-1, 1]:
				var turn: Vector3 = Vector3(sx, sy, sz)
				var tip: Array[Vector3] = []
				for axis: int in range(3):
					var point: Vector3 = half - Vector3.ONE * cut
					point[axis] = half[axis]
					tip.append(pose * (point * turn))
				if (tip[2] - tip[0]).cross(tip[1] - tip[0]).dot(pose.basis * turn) < 0:
					triangle(tip[0], tip[2], tip[1], colour, finish)
				else:
					triangle(tip[0], tip[1], tip[2], colour, finish)


## Only the visible face of a stone set in mortar, with bevelled edges.
func cobble(pose: Transform3D, size: Vector3, chamfer: float, colour: Color) -> void:
	var half: Vector2 = Vector2(size.x, size.y) * 0.5
	var cut: Vector2 = (half - Vector2.ONE * chamfer).max(half * 0.4)
	var rim: Array[Vector3] = []
	var face: Array[Vector3] = []
	for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
		rim.append(pose * Vector3(half.x * corner.x, half.y * corner.y, 0))
		face.append(pose * Vector3(cut.x * corner.x, cut.y * corner.y, size.z))
	_facing(face, pose.basis.z, colour, 0)
	for i: int in range(4):
		var next: int = (i + 1) % 4
		var middle: Vector3 = (face[i] + face[next]) * 0.5 - pose.origin
		var edge: Color = colour.lightened(0.09) if i == 2 else colour.darkened(0.12)
		_facing([rim[i], rim[next], face[next], face[i]], middle, edge, 0)


func _facing(face: Array[Vector3], out: Vector3, colour: Color, finish: float) -> void:
	if (face[2] - face[0]).cross(face[1] - face[0]).dot(out) < 0:
		quad(face[0], face[3], face[2], face[1], colour, finish)
	else:
		quad(face[0], face[1], face[2], face[3], colour, finish)


## A smooth tube through the points, with closed ends.
func tube(
	path: PackedVector3Array,
	radii: PackedFloat32Array,
	sides: int,
	colour: Color,
	finish: float = 0
) -> void:
	var rings: Array[PackedVector3Array] = []
	var normals: Array[PackedVector3Array] = []
	var side: Vector3 = Vector3.ZERO
	for i: int in range(path.size()):
		var along: Vector3 = (
			(path[mini(i + 1, path.size() - 1)] - path[maxi(i - 1, 0)]).normalized()
		)
		if i == 0:
			side = along.cross(Vector3.RIGHT if absf(along.x) < 0.8 else Vector3.UP)
		side = side.slide(along).normalized()
		var up: Vector3 = along.cross(side)
		var ring: PackedVector3Array = []
		var shade: PackedVector3Array = []
		for j: int in range(sides):
			var angle: float = TAU * j / sides
			var normal: Vector3 = side * cos(angle) + up * sin(angle)
			ring.append(path[i] + normal * radii[i])
			shade.append(normal)
		rings.append(ring)
		normals.append(shade)
	for i: int in range(path.size() - 1):
		for j: int in range(sides):
			var k: int = (j + 1) % sides
			_patch(
				[rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]],
				[normals[i][j], normals[i][k], normals[i + 1][k], normals[i + 1][j]],
				colour,
				finish
			)
	for end: int in [0, path.size() - 1]:
		if radii[end] < 0.0001:
			continue
		var out: Vector3 = path[0] - path[1] if end == 0 else path[-1] - path[-2]
		for j: int in range(1, sides - 1):
			var tip: Array[Vector3] = [rings[end][0], rings[end][j], rings[end][j + 1]]
			if (tip[2] - tip[0]).cross(tip[1] - tip[0]).dot(out) < 0:
				triangle(tip[0], tip[2], tip[1], colour, finish)
			else:
				triangle(tip[0], tip[1], tip[2], colour, finish)


func rod(a: Vector3, b: Vector3, radius: float, sides: int, colour: Color, gild: float = 0) -> void:
	tube([a, b], [radius, radius], sides, colour, gild)


func ball(
	centre: Vector3,
	size: Vector3,
	colour: Color,
	finish: float = 0,
	sides: int = 12,
	top: float = 0
) -> void:
	var rows: int = maxi(3, sides >> 1)
	for row: int in range(rows):
		for j: int in range(sides):
			var patch: Array[Vector3] = []
			var shade: Array[Vector3] = []
			for step: Vector2i in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 1)]:
				var polar: float = lerpf(top, PI, float(row + step.y) / rows)
				var angle: float = TAU * ((j + step.x) % sides) / sides
				var normal: Vector3 = Vector3(
					sin(polar) * cos(angle), cos(polar), sin(polar) * sin(angle)
				)
				patch.append(centre + normal * size)
				shade.append((normal / size).normalized())
			_patch(patch, shade, colour, finish)


func _patch(points: Array[Vector3], normals: Array[Vector3], colour: Color, finish: float) -> void:
	for order: Vector3i in [Vector3i(0, 1, 2), Vector3i(0, 2, 3)]:
		var a: Vector3 = points[order.x]
		var b: Vector3 = points[order.y]
		var c: Vector3 = points[order.z]
		var face: Vector3 = (c - a).cross(b - a)
		if face.length_squared() < 0.0000000000001:
			continue
		var flip: bool = face.dot(normals[order.x] + normals[order.y] + normals[order.z]) < 0
		for index: int in [order.x, order.z, order.y] if flip else [order.x, order.y, order.z]:
			_put(points[index], normals[index], colour, finish)


func triangles() -> int:
	return floori(_points.size() / 3.0)


func commit() -> ArrayMesh:
	var mesh: ArrayMesh = ArrayMesh.new()
	if _points.is_empty():
		return mesh
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = _points
	arrays[Mesh.ARRAY_NORMAL] = _normals
	arrays[Mesh.ARRAY_COLOR] = _colours
	arrays[Mesh.ARRAY_TEX_UV] = _blank()
	arrays[Mesh.ARRAY_TEX_UV2] = _finish
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh


func _blank() -> PackedVector2Array:
	var result: PackedVector2Array = []
	result.resize(_points.size())
	return result


## The same lit reef shader as the seabed. It keeps the moving caustics.
static func material(style: String = "slate") -> ShaderMaterial:
	var paint: ShaderMaterial = ShaderMaterial.new()
	paint.shader = ArtPack._shader(style, false)
	return paint


## Replace the generated child without ever saving it in the scene.
static func attach(parent: Node3D, source: StoneMesh, style: String = "slate") -> MeshInstance3D:
	var part: MeshInstance3D = MeshInstance3D.new()
	part.mesh = source.commit()
	part.material_override = material(style)
	part.layers = PlanarReflection.INTERIOR
	parent.add_child(part, false, Node.INTERNAL_MODE_BACK)
	return part
