@tool
class_name BubbleLift
extends Node3D

## A warm current between two storeys. The origin is the lower landing.
## The upper landing and the column of bubbles follow Rise.
@export_enum("Нижний и верхний ярус", "Верхний ярус и терраса") var lower: int = 0
@export_range(2.0, 12.0, 0.05) var rise: float = 7.2:
	set(value):
		rise = value
		if is_inside_tree():
			_fit()
@export_range(0.5, 2.5, 0.01) var radius: float = 1.2:
	set(value):
		radius = value
		if is_inside_tree():
			_fit()
## How long the ride takes, in seconds.
@export_range(0.4, 5.0, 0.05) var duration: float = 1.5
var _column: MeshInstance3D
var _water: ShaderMaterial


func _ready() -> void:
	_column = MeshInstance3D.new()
	_column.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_water = ShaderMaterial.new()
	_water.shader = preload("res://game/shaders/bubble_column.gdshader")
	_column.material_override = _water
	add_child(_column, false, Node.INTERNAL_MODE_BACK)
	_fit()


func _fit() -> void:
	if not _column:
		return
	var tube: CylinderMesh = CylinderMesh.new()
	# Leave the last metres above the landing, so it is seen from upstairs.
	tube.height = rise + 2.6
	tube.top_radius = radius * 0.86
	tube.bottom_radius = radius * 0.86
	tube.cap_top = false
	tube.cap_bottom = false
	tube.radial_segments = 24
	tube.rings = 1
	_column.mesh = tube
	_column.position.y = tube.height * 0.5
	_water.set_shader_parameter("height", tube.height)
	var landing: Node3D = get_node_or_null("Верхняя площадка") as Node3D
	if landing:
		landing.position.y = rise - 0.04


func serves(storey: int) -> bool:
	return storey == lower or storey == lower + 1


func covers(point: Vector2) -> bool:
	return point.distance_to(SchoolPaths.flat(global_position)) <= radius


func landing(storey: int) -> Vector3:
	return global_position + Vector3.UP * (rise if storey > lower else 0.0)


func other(storey: int) -> int:
	return lower if storey > lower else lower + 1
