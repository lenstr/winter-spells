@tool
class_name MeadowGrass
extends Node3D

## A patch of actual blades over the level ground in front of the school.
## The two cameras can share the tuft geometry and keep independent masks,
## positions and seasonal colours. No individual plants enter the scene tree.
const SPACING: float = 0.48
const COLOURS: Array[Color] = [Color("af9145"), Color("d9d5bf"), Color("7ea552"), Color("718c37")]
static var _plots: Dictionary[int, MultiMesh] = {}
@export var extent: Vector2 = Vector2(59, 27):
	set(value):
		extent = value.max(Vector2.ONE)
		_bounds()
@export_node_path("Node3D") var lake: NodePath
@export_node_path("Node3D") var cottage: NodePath
@export_range(0.06, 0.4, 0.01) var height: float = 0.19:
	set(value):
		height = value
		if _paint:
			_paint.set_shader_parameter("blade_height", height)

var grass: MultiMeshInstance3D
var _paint: ShaderMaterial
var _lake_pose: Transform3D
var _house_pose: Transform3D


func _ready() -> void:
	var side: int = 42 if PhoneGraphics.enabled else 68
	_paint = ShaderMaterial.new()
	_paint.shader = preload("res://game/shaders/meadow_grass.gdshader")
	_paint.set_shader_parameter("span", SPACING * side)
	_paint.set_shader_parameter("blade_height", height)
	_paint.set_shader_parameter("soil", SurfaceFinish.SOIL)
	grass = MultiMeshInstance3D.new()
	grass.name = "Стебли"
	grass.multimesh = _plot(side)
	grass.material_override = _paint
	grass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	grass.layers = PhoneGraphics.DISTANT_LAND if PhoneGraphics.enabled else PlanarReflection.OUTDOOR
	add_child(grass, false, Node.INTERNAL_MODE_BACK)
	_bounds()
	_clearings()
	set_process(Engine.is_editor_hint())
	set_notify_transform(Engine.is_editor_hint())


func _notification(what: int) -> void:
	if what == NOTIFICATION_TRANSFORM_CHANGED:
		_bounds()


func _bounds() -> void:
	if not grass or not is_inside_tree():
		return
	var edge: Vector3 = Vector3(extent.x, 0.52, extent.y)
	grass.custom_aabb = AABB(-edge, edge * 2.0)
	_paint.set_shader_parameter("field_centre", Vector2(global_position.x, global_position.z))
	_paint.set_shader_parameter("field_extent", extent)


func _process(_delta: float) -> void:
	_clearings()


func _clearings() -> void:
	var water: Node3D = get_node_or_null(lake) as Node3D
	var house: Node3D = get_node_or_null(cottage) as Node3D
	if water and water.global_transform != _lake_pose:
		_lake_pose = water.global_transform
		_paint.set_shader_parameter("water_space", _lake_pose.affine_inverse())
	if house and house.global_transform != _house_pose:
		_house_pose = house.global_transform
		_paint.set_shader_parameter("house_space", _house_pose.affine_inverse())


func clear_paving(cover: Texture2D, area: Vector4) -> void:
	_paint.set_shader_parameter("trail_cover", cover)
	_paint.set_shader_parameter("trail_area", area)


func set_season(index: int) -> void:
	grass.visible = index != 1
	_paint.set_shader_parameter("blade_colour", COLOURS[index])


static func _plot(side: int) -> MultiMesh:
	if _plots.has(side):
		return _plots[side]
	var plot: MultiMesh = MultiMesh.new()
	plot.transform_format = MultiMesh.TRANSFORM_3D
	plot.use_custom_data = true
	plot.mesh = _tuft()
	plot.instance_count = side * side
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 93477
	for row: int in range(side):
		for column: int in range(side):
			var index: int = row * side + column
			var x: float = column - 0.5 * side + random.randf()
			var z: float = row - 0.5 * side + random.randf()
			var position_xz: Vector3 = Vector3(x, 0, z) * SPACING
			var rotation_y: Basis = Basis(Vector3.UP, random.randf() * TAU)
			plot.set_instance_transform(index, Transform3D(rotation_y, position_xz))
			plot.set_instance_custom_data(
				index, Color(random.randf(), random.randf(), random.randf())
			)
	_plots[side] = plot
	return plot


static func _tuft() -> ArrayMesh:
	var vertices: PackedVector3Array = []
	var normals: PackedVector3Array = []
	for i: int in range(7):
		var angle: float = i * 2.39996
		var forward: Vector3 = Vector3(sin(angle), 0, cos(angle))
		var across: Vector3 = forward.cross(Vector3.UP) * (0.014 + 0.004 * (i % 3))
		var root: Vector3 = forward * (0.027 + i * 0.007)
		var lean: float = 0.04 + 0.012 * i
		var tip: Vector3 = root + forward * lean + Vector3.UP * (1.22 - 0.095 * i)
		vertices.append(root - across)
		vertices.append(root + across)
		vertices.append(tip)
		for j: int in range(3):
			normals.append(Vector3.UP)
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	var tuft: ArrayMesh = ArrayMesh.new()
	tuft.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return tuft
