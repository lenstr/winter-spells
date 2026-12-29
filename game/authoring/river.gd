@tool
class_name ValleyRiver
extends WorldPiece

@export_range(0.0, 3.0, 0.02) var current: float = 1
var water: ShaderMaterial


func _ready() -> void:
	super._ready()
	appearance_changed.connect(_refresh)
	_refresh()


func _refresh() -> void:
	if not art:
		return
	var river: MeshInstance3D = art.get_child(0) as MeshInstance3D
	water = ShaderMaterial.new()
	water.shader = preload("res://game/shaders/river.gdshader")
	water.set_shader_parameter("pattern", pack.texture_of(model))
	water.set_shader_parameter("slopes", ArtPack.get_pack("lake").texture_of("lake_autumn"))
	river.material_override = water
	river.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	river.layers = PlanarReflection.POLISHED
	flow(0, 0, preview_season == 1, Color("ae7798"), 0)


func flow(time: float, night: float, cold: bool, haze: Color, harbour: float) -> void:
	if water:
		water.set_shader_parameter("seconds", time * current)
		water.set_shader_parameter("night", night)
		water.set_shader_parameter("winter", cold)
		water.set_shader_parameter("mist", haze)
		water.set_shader_parameter("coast", harbour)
