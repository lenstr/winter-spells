@tool
class_name Glints
extends MultiMeshInstance3D

const GLOW: Shader = preload("res://game/shaders/glint.gdshader")
var shader: ShaderMaterial
var count: int = 0


func setup(capacity: int, gain: float, flare: float, flicker: float = 0.0) -> void:
	layers = PlanarReflection.INTERIOR
	var plane: QuadMesh = QuadMesh.new()
	plane.size = Vector2.ONE
	shader = ShaderMaterial.new()
	shader.shader = GLOW
	shader.set_shader_parameter("gain", gain)
	shader.set_shader_parameter("flare", flare)
	shader.set_shader_parameter("flicker", flicker)
	material_override = shader
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.mesh = plane
	multimesh.instance_count = capacity
	multimesh.visible_instance_count = 0
	extra_cull_margin = 4


func begin() -> void:
	count = 0


func put(point: Vector3, spread: float, color: Color) -> void:
	if count >= multimesh.instance_count:
		return
	multimesh.set_instance_transform(
		count, Transform3D(Basis.from_scale(Vector3.ONE * spread), point)
	)
	multimesh.set_instance_color(count, color)
	count += 1


func end() -> void:
	multimesh.visible_instance_count = count
