@tool
class_name Butterflies
extends Node3D

## Each flower bed owns its visitors. Positions, wings and flapping are
## evaluated in the local frame, including in an instanced garden.
@export_range(1, 120, 1) var count: int = 3:
	set(value):
		count = value
		_rebuild()
@export var pattern: int = 0:
	set(value):
		pattern = value
		_rebuild()
@export var spacing: Vector3 = Vector3.ZERO:
	set(value):
		spacing = value
		_rebuild()
@export var queen: bool = false:
	set(value):
		queen = value
		_rebuild()
@export_range(0, 60, 0.1) var preview_time: float = 0:
	set(value):
		preview_time = value
		if Engine.is_editor_hint():
			flap(value)

const COLORS: Array[Color] = [
	Color("ff588a"), Color("ffbb39"), Color("65faff"), Color("f1a9ff"), Color("d4ff79")
]
var flock: MultiMeshInstance3D
var wings: ShaderMaterial


func _ready() -> void:
	_rebuild()


func _rebuild() -> void:
	if not is_inside_tree():
		return
	if flock:
		flock.hide()
		flock.queue_free()
	var source: Node3D = ArtPack.get_pack("festival").make("wing")
	var model: MeshInstance3D = source.get_child(0) as MeshInstance3D
	var silk: ShaderMaterial = model.material_override as ShaderMaterial
	wings = ShaderMaterial.new()
	wings.shader = preload("res://game/shaders/butterfly.gdshader")
	wings.set_shader_parameter("pattern", silk.get_shader_parameter("paint"))
	wings.set_shader_parameter("queen", queen)
	var group: MultiMesh = MultiMesh.new()
	group.transform_format = MultiMesh.TRANSFORM_3D
	group.use_custom_data = true
	group.use_colors = true
	group.mesh = model.mesh
	group.instance_count = 2 * count
	source.free()
	var generator: RandomNumberGenerator = RandomNumberGenerator.new()
	generator.seed = 5089 + pattern * 173
	for i: int in range(count):
		var colour: Color = COLORS[posmod(pattern + i, COLORS.size())]
		var at: Vector3 = spacing * i
		at.y += 3.54 if queen else generator.randf_range(1.75, 2.89)
		var scale_factor: float = 1.48 if queen else generator.randf_range(0.15, 0.369)
		var orientation: Basis = Basis.IDENTITY.scaled(Vector3.ONE * scale_factor)
		var detail: Color = Color(generator.randf(), generator.randf(), generator.randf(), 0)
		for side: int in range(2):
			var index: int = i * 2 + side
			detail.a = side
			group.set_instance_transform(index, Transform3D(orientation, at))
			group.set_instance_color(index, colour)
			group.set_instance_custom_data(index, detail)
	flock = MultiMeshInstance3D.new()
	flock.multimesh = group
	flock.material_override = wings
	flock.extra_cull_margin = 4
	flock.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(flock)
	flap(preview_time)


func flap(seconds: float) -> void:
	if wings:
		wings.set_shader_parameter("seconds", seconds)
