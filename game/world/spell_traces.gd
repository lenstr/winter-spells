class_name SpellTraces
extends MultiMeshInstance3D

## Three ribbons share the same curved path as a projectile. Each draw
## receives the endpoints, a local transverse basis, progress and tint.
const MATERIAL: Shader = preload("res://game/shaders/spell_ribbon.gdshader")
const SEGMENTS: int = 32
const CAPACITY: int = 12
static var _ribbons: ArrayMesh
var count: int = 0


func _ready() -> void:
	if not _ribbons:
		_ribbons = _weave()
	var ink: ShaderMaterial = ShaderMaterial.new()
	ink.shader = MATERIAL
	material_override = ink
	layers = PlanarReflection.INTERIOR
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.use_custom_data = true
	multimesh.mesh = _ribbons
	multimesh.instance_count = CAPACITY
	multimesh.visible_instance_count = 0
	extra_cull_margin = 4


static func _weave() -> ArrayMesh:
	var brush: SurfaceTool = SurfaceTool.new()
	brush.begin(Mesh.PRIMITIVE_TRIANGLES)
	for band: int in range(3):
		for step: int in range(SEGMENTS):
			for corner: Vector2 in [
				Vector2(0, -1),
				Vector2(1, -1),
				Vector2(1, 1),
				Vector2(0, -1),
				Vector2(1, 1),
				Vector2(0, 1)
			]:
				var portion: float = (float(step) + corner.x) / SEGMENTS
				brush.add_vertex(Vector3(portion, corner.y, band))
	return brush.commit()


func begin() -> void:
	count = 0


func put(start: Vector3, end: Vector3, t: float, arc: float, colour: Color, age: float) -> void:
	var span: Vector3 = end - start
	if count >= CAPACITY or span.length_squared() < 0.0001:
		return
	var reference: Vector3 = Vector3.RIGHT if absf(span.normalized().y) > 0.92 else Vector3.UP
	var side: Vector3 = span.cross(reference).normalized()
	var up: Vector3 = side.cross(span).normalized()
	var basis: Basis = Basis(side, up, span)
	multimesh.set_instance_transform(count, Transform3D(basis, start))
	multimesh.set_instance_color(count, colour)
	multimesh.set_instance_custom_data(count, Color(t, arc, age, 1))
	count += 1


func end() -> void:
	multimesh.visible_instance_count = count
