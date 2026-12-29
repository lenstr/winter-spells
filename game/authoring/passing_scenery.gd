@tool
class_name PassingScenery
extends Node3D

## The tree tile scrolls past both sides of the compartment. The far mountain
## horizon moves much more slowly to give the view depth.
@export_range(5, 100, 0.1) var tile_width: float = 48
@export_range(1, 24, 0.1) var speed: float = 8.6
@export_range(0, 200, 0.1) var preview_distance: float = 0:
	set(value):
		preview_distance = value
		if Engine.is_editor_hint() and is_node_ready():
			_place(value, 0)

var distance: float = 0
var _material: ShaderMaterial
var _trees: WorldPiece
var _origin: Vector3


func _ready() -> void:
	_trees = get_node("Лес") as WorldPiece
	_origin = _trees.position
	var horizon: WorldPiece = get_node("Горы") as WorldPiece
	if not horizon.art:
		return
	var plane: MeshInstance3D = horizon.art.get_child(0)
	var original: ShaderMaterial = plane.material_override as ShaderMaterial
	_material = ShaderMaterial.new()
	_material.shader = preload("res://game/shaders/train_window.gdshader")
	_material.set_shader_parameter("panorama", original.get_shader_parameter("paint"))
	plane.material_override = _material
	plane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if Engine.is_editor_hint():
		_place(preview_distance, 0)


func _place(offset: float, darkness: float) -> void:
	if not _material:
		return
	_trees.position = _origin - Vector3.RIGHT * fposmod(offset, tile_width)
	_material.set_shader_parameter("offset", fposmod(offset / 255, 1))
	_material.set_shader_parameter("night", darkness)


func advance(delta: float, motion: float, darkness: float) -> void:
	distance += delta * speed * motion
	_place(distance, darkness)
