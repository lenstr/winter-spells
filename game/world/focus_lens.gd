class_name FocusLens
extends MeshInstance3D

## A screen-sized quad runs before the transparent wand glows and is
## disabled outside close-ups. The compatibility renderer has no built-in DOF.
const MASK: int = 1 << 12
const FOCUS: Shader = preload("res://game/shaders/focus.gdshader")
var _ink: ShaderMaterial


func _ready() -> void:
	name = "FocusLens"
	var plane: QuadMesh = QuadMesh.new()
	plane.size = Vector2(2, 2)
	mesh = plane
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	layers = MASK
	extra_cull_margin = 128
	position = Vector3(0, 0, -0.6)
	_ink = ShaderMaterial.new()
	_ink.shader = FOCUS
	_ink.render_priority = -126
	material_override = _ink
	hide()


func focus(distance: float, amount: float = 1) -> void:
	visible = amount > 0.001 and distance > 0.001
	if visible:
		_ink.set_shader_parameter("plane", distance)
		_ink.set_shader_parameter("strength", amount)
