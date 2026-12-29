@tool
class_name Pennants
extends MeshInstance3D

## Both sockets stay on their pavilions, including when a stand is moved
## in the editor. Only the resulting ribbon is drawn during play.
@export_node_path("Marker3D") var first: NodePath
@export_node_path("Marker3D") var last: NodePath
@export var team: Color = Color("922822")
@export_range(0, 4, 0.05) var sag: float = 1.32
@export_range(0.4, 2, 0.1) var spacing: float = 1.0
var _version: int = 0


func _ready() -> void:
	set_process(Engine.is_editor_hint())
	var silk: ShaderMaterial = ShaderMaterial.new()
	silk.shader = preload("res://game/shaders/pennants.gdshader")
	material_override = silk
	_update()


func _process(_delta: float) -> void:
	_update()


func _update() -> void:
	var start: Marker3D = get_node_or_null(first) as Marker3D
	var end: Marker3D = get_node_or_null(last) as Marker3D
	if not start or not end:
		mesh = null
		_version = 0
		return
	var a: Vector3 = to_local(start.global_position)
	var b: Vector3 = to_local(end.global_position)
	var next: int = hash([a, b, team, sag, spacing])
	if _version == next or a.distance_to(b) < 0.2:
		return
	_version = next
	mesh = _string(a, b)


func _string(a: Vector3, b: Vector3) -> ArrayMesh:
	var draw: SurfaceTool = SurfaceTool.new()
	draw.begin(Mesh.PRIMITIVE_TRIANGLES)
	var length: int = maxi(1, ceili(a.distance_to(b) / spacing))
	var across: Vector3 = (b - a).normalized()
	var seam: Vector3 = across.cross(Vector3.UP).normalized() * 0.031
	var tail: Vector3 = Vector3.DOWN * 0.86
	var prev: Vector3 = a
	for i: int in range(1, length + 1):
		var fraction: float = i / float(length)
		var point: Vector3 = a.lerp(b, fraction) + Vector3.DOWN * sin(PI * fraction) * sag
		var cord: Color = Color("ffbb54")
		_strip(draw, prev, point, seam, cord)
		_strip(draw, prev, point, Vector3.UP * 0.029, cord)
		draw.set_color(team if i % 2 else Color("ffedc5"))
		draw.set_uv(Vector2.ZERO)
		draw.add_vertex(point - across * 0.372)
		draw.add_vertex(point + across * 0.372)
		draw.set_uv(Vector2.DOWN)
		draw.add_vertex(point + tail)
		prev = point
	draw.generate_normals()
	return draw.commit()


func _strip(draw: SurfaceTool, a: Vector3, b: Vector3, d: Vector3, color: Color) -> void:
	draw.set_color(color)
	draw.set_uv(Vector2.ZERO)
	for corner: Vector3 in [a - d, a + d, b - d, b - d, a + d, b + d]:
		draw.add_vertex(corner)
