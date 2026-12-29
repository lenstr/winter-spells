@tool
class_name LandParcel
extends WorldPiece

## The orchard scene contains one real editor node per tree. Loading just
## the neighbouring parcels keeps the active world small on Web.
@export_file("*.tscn") var orchard: String:
	set(value):
		orchard = value
		_canopy()
@export var preview_trees: bool = true:
	set(value):
		preview_trees = value
		_canopy()
var grove: RoadGrove
var _soil: ArtPack


func _ready() -> void:
	super._ready()
	appearance_changed.connect(_refresh)
	_refresh()


func _refresh() -> void:
	if not art:
		return
	var bed: MeshInstance3D = art.get_child(0) as MeshInstance3D
	var meadow: ShaderMaterial = bed.material_override as ShaderMaterial
	_soil = ArtPack.get_pack("countryside")
	var surface: ShaderMaterial = ShaderMaterial.new()
	surface.shader = preload("res://game/shaders/meadow.gdshader")
	surface.set_shader_parameter("patchwork", meadow.get_shader_parameter("paint"))
	surface.set_shader_parameter("grass", _soil.texture_of("grass"))
	bed.material_override = surface
	bed.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	bed.layers = 1
	_canopy()


func _canopy() -> void:
	if not is_inside_tree():
		return
	if grove:
		grove.queue_free()
		grove.hide()
		grove = null
	if not art or orchard.is_empty() or (Engine.is_editor_hint() and not preview_trees):
		return
	grove = RoadGrove.open(orchard)
	grove.preview_season = preview_season
	art.add_child(grove)


func unload_art() -> void:
	grove = null
	_soil = null
	super.unload_art()
