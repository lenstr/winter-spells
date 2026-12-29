@tool
class_name Enamel
extends RefCounted

## Inlaid shapes of the little optical box. All fixed ornaments of a lid
## share one surface. Only the handles, butterfly and petals need to move.
const GOLD: Color = Color("edaa4b")
const RIM: Color = Color("ffda82")
const BRONZE: Color = Color("854023")
const INDIGO: Color = Color("152045")
const BACK: Color = Color("080f2b")
const JADE: Color = Color("57efc3")
const BLUE: Color = Color("4bcafb")

var _mesh: SurfaceTool = SurfaceTool.new()


func _init() -> void:
	_mesh.begin(Mesh.PRIMITIVE_TRIANGLES)


func finish(parent: Node3D, metal: ShaderMaterial, label: String) -> MeshInstance3D:
	var part: MeshInstance3D = MeshInstance3D.new()
	part.name = label
	_mesh.index()
	part.mesh = _mesh.commit()
	part.material_override = metal
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(part)
	return part


func _vertex(at: Vector2, height: float, normal: Vector3, paint: Color) -> void:
	_mesh.set_color(paint)
	_mesh.set_normal(normal)
	_mesh.add_vertex(Vector3(at.x, at.y, height))


## Sweep a strip between two individually shaded circular profiles. Radius
## zero closes the centre, with one triangle per sector.
func _rim(
	centre: Vector2,
	inner: float,
	outer: float,
	bottom: float,
	top: float,
	tint: Color,
	inside: float,
	outside: float,
	steps: int
) -> void:
	var start: Vector2 = Vector2.RIGHT
	for i: int in range(1, steps + 1):
		var end: Vector2 = Vector2.from_angle(i * TAU / steps)
		var a: Vector3 = Vector3(start.x, start.y, 0)
		var b: Vector3 = Vector3(end.x, end.y, 0)
		var na: Vector3 = Vector3.BACK.lerp(a, outside).normalized()
		var nb: Vector3 = Vector3.BACK.lerp(b, outside).normalized()
		var nc: Vector3 = Vector3.BACK.lerp(a, inside).normalized()
		var nd: Vector3 = Vector3.BACK.lerp(b, inside).normalized()
		_vertex(centre + inner * start, bottom, nc, tint)
		_vertex(centre + outer * end, top, nb, tint)
		_vertex(centre + outer * start, top, na, tint)
		if inner > 0.0:
			_vertex(centre + inner * start, bottom, nc, tint)
			_vertex(centre + inner * end, bottom, nd, tint)
			_vertex(centre + outer * end, top, nb, tint)
		start = end


func gem(centre: Vector2, radius: float, z: float, colour: Color, sides: int = 24) -> void:
	_rim(centre, 0, radius, z + minf(0.004, radius * 0.23), z, colour, 0, 0.67, sides)


func hoop(centre: Vector2, radius: float, thickness: float, z: float, tint: Color) -> void:
	var steps: int = 48 if radius > 0.058 else 32
	_rim(centre, radius - thickness, radius, z, z + thickness, tint, -0.75, 0, steps)
	_rim(centre, radius, radius + thickness, z + thickness, z, tint, 0, 0.8, steps)


func bar(a: Vector2, b: Vector2, half: float, z: float, tint: Color) -> void:
	var side: Vector2 = a.direction_to(b).orthogonal()
	for signum: float in [-1.0, 1.0]:
		var offset: Vector2 = side * signum
		var normal: Vector3 = Vector3(offset.x, offset.y, 0.26).normalized()
		_vertex(a, z + half * 0.5, Vector3.BACK, tint)
		_vertex(a + offset * half, z, normal, tint)
		_vertex(b, z + half * 0.5, Vector3.BACK, tint)
		_vertex(b, z + half * 0.5, Vector3.BACK, tint)
		_vertex(a + offset * half, z, normal, tint)
		_vertex(b + offset * half, z, normal, tint)


func petal(root: Vector2, end: Vector2, width: float, z: float, colour: Color) -> void:
	var side: Vector2 = root.direction_to(end).orthogonal()
	for signum: float in [-1.0, 1.0]:
		var outward: Vector2 = side * signum
		var normal: Vector3 = Vector3(outward.x, outward.y, 0.54).normalized()
		for j: int in range(8):
			var t: float = j / 8.0
			var u: float = (j + 1.0) / 8.0
			var a: Vector2 = root.lerp(end, t)
			var b: Vector2 = root.lerp(end, u)
			var first: Vector2 = outward * width * sin(t * PI) * (0.52 + t)
			var second: Vector2 = outward * width * sin(u * PI) * (0.52 + u)
			var upper: Color = colour.lightened(0.28 * t)
			var lower: Color = colour.darkened(0.29 * (1 - t))
			var peak: float = width * 0.38
			if j > 0:
				_vertex(a, z + peak, Vector3.BACK, upper)
				_vertex(a + first, z, normal, lower)
				_vertex(b, z + peak, Vector3.BACK, upper)
			if j < 7:
				_vertex(b, z + peak, Vector3.BACK, upper)
				_vertex(a + first, z, normal, lower)
				_vertex(b + second, z, normal, lower)


func mounting(at: Vector2, radius: float, tint: Color) -> void:
	gem(at, radius + 0.005, -0.002, BACK, 48)
	hoop(at, radius, 0.005, 0.001, GOLD)
	gem(at, radius - 0.003, 0.003, tint, 48)
	hoop(at, radius * 0.81, 0.0023, 0.009, BRONZE)
