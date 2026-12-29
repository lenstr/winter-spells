class_name WardSphere
extends MeshInstance3D

## The visible shield. It closes from the ground up and thins out at the end.
const SHADER: Shader = preload("res://game/shaders/ward.gdshader")
var _paint: ShaderMaterial = ShaderMaterial.new()


func _init() -> void:
	name = "Ward"
	var ball: SphereMesh = SphereMesh.new()
	ball.radius = 1.0
	ball.height = 2.0
	ball.radial_segments = 40
	ball.rings = 20
	mesh = ball
	_paint.shader = SHADER
	_paint.set_shader_parameter("tint", Spellbook.TINTS["shield"])
	material_override = _paint
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func present(hero: Node3D, age: float, remaining: float) -> void:
	show()
	var opening: float = smoothstep(0, 0.38, age)
	position = hero.position + Vector3.UP * 1.0
	scale = Vector3(1.12, 1.28, 1.12) * lerpf(0.55, 1, opening)
	_paint.set_shader_parameter("seconds", age)
	_paint.set_shader_parameter("strength", opening * smoothstep(0, 1.1, remaining))
