class_name SurfaceFlash
extends MeshInstance3D

## A short pulse in the receiver's tangent plane. The flight itself is
## still a local 3D light. An impact no longer rebuilds a shadow cubemap.
const SHADER: Shader = preload("res://game/shaders/impact.gdshader")
const LIFETIME: float = 0.46
var ink: ShaderMaterial
var age: float = LIFETIME
var normal: Vector3


func _ready() -> void:
	name = "Impact"
	layers = FocusLens.MASK
	var quad: QuadMesh = QuadMesh.new()
	quad.size = Vector2(2, 2)
	mesh = quad
	ink = ShaderMaterial.new()
	ink.shader = SHADER
	ink.render_priority = -125
	material_override = ink
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin = 4
	hide()


func strike(surface: SpellImpact, colour: Color) -> void:
	global_position = surface.point()
	normal = surface.normal
	ink.set_shader_parameter("normal_world", normal)
	ink.set_shader_parameter("tint", colour)
	age = 0
	show()
	advance(0)


func advance(delta: float) -> void:
	if age >= LIFETIME:
		return
	age += delta
	if age >= LIFETIME:
		hide()
		return
	var gain: float = exp(-4.3 * age) * (1 - smoothstep(0.2, LIFETIME, age))
	ink.set_shader_parameter("strength", gain)
	ink.set_shader_parameter("time", age)
