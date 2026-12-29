@tool
class_name BrewKettle
extends WorldPiece

## The cauldron in the cottage. The potion changes with every ingredient.
const LIQUID: Shader = preload("res://game/shaders/elixir.gdshader")
@export var tint: Color = Color("4fd6c4")
var _potion: ShaderMaterial
var _pulse: float = 0
var _bubbles: AirBubbles
var _shade: Color


func _ready() -> void:
	super._ready()
	_shade = tint
	var pool: MeshInstance3D = MeshInstance3D.new()
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = Vector2.ONE * 1.72
	plane.subdivide_width = 14
	plane.subdivide_depth = 14
	_potion = ShaderMaterial.new()
	_potion.shader = LIQUID
	_potion.set_shader_parameter("tint", tint)
	pool.mesh = plane
	pool.material_override = _potion
	pool.position.y = 1.42
	pool.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(pool, false, Node.INTERNAL_MODE_BACK)
	if not Engine.is_editor_hint():
		_bubbles = AirBubbles.new(18, true)
		_bubbles.position.y = 1.4
		_bubbles.scale = Vector3.ONE
		add_child(_bubbles)


func mouth() -> Vector3:
	return to_global(Vector3(0, 1.42, 0))


func infuse(colour: Color) -> void:
	_shade = colour
	_pulse = 1.6


func simmer(delta: float, seconds: float) -> void:
	_pulse = maxf(0, _pulse - delta * 0.9)
	tint = tint.lerp(_shade, 1 - exp(-delta * 2.2))
	_potion.set_shader_parameter("tint", tint)
	_potion.set_shader_parameter("pulse", _pulse)
	_bubbles.material.set_shader_parameter("seconds", seconds)
