@tool
class_name IceOpening
extends WorldPiece

## Scale the whole opening in X and Z to resize the glow, the frost and
## the actual patch of swimmable water together.
@export_range(0.05, 1.8, 0.01) var edge: float = 0.62
## Показать зимний этап задания Эммы.
@export var preview_dive: bool = true:
	set(value):
		preview_dive = value
		_preview()
@export_range(0, 20, 0.05) var preview_time: float = 0:
	set(value):
		preview_time = value
		if Engine.is_editor_hint():
			ripple(preview_time)
var pools: ShaderMaterial
var radius: float = 2.08


func _ready() -> void:
	super._ready()
	appearance_changed.connect(_refresh)
	_refresh()
	_preview()


func use_season(season: int) -> void:
	super.use_season(season)
	_preview()


func _preview() -> void:
	if Engine.is_editor_hint() and is_inside_tree():
		visible = preview_dive and preview_season == 1


func _refresh() -> void:
	if not art:
		return
	var plane: MeshInstance3D = art.get_child(0) as MeshInstance3D
	radius = plane.mesh.get_aabb().size.x * 0.5
	pools = ShaderMaterial.new()
	pools.shader = preload("res://game/shaders/opening.gdshader")
	pools.set_shader_parameter("radius", radius)
	plane.material_override = pools
	plane.layers = PlanarReflection.POLISHED
	plane.position.y = 0.021
	plane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ripple(preview_time)


func depth(at: Vector2) -> float:
	if not is_visible_in_tree():
		return 0
	var local: Vector3 = to_local(Vector3(at.x, global_position.y, at.y))
	return 1.0 - smoothstep(radius - edge, radius, Vector2(local.x, local.z).length())


func ripple(seconds: float) -> void:
	if pools:
		pools.set_shader_parameter("seconds", seconds)
