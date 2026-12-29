@tool
class_name GroundLight
extends SubViewport

## Bake the current arrangement in a single canvas draw when an object
## moves or a lamp changes. 3D surfaces sample the result in world space.
## No CPU image upload, screen copy or per-fragment loop over lanterns.
const PATCH: Shader = preload("res://game/shaders/light_patch.gdshader")
const FIELDS: Array[StringName] = [&"bounce_left", &"bounce_right"]
const BOUNDS: Array[StringName] = [&"estate_left", &"estate_right"]
static var _owners: Array[int] = [0, 0]

var slot: int = 0
var revision: int = 0
var area: Rect2
var _source: Viewport
var _batch: MultiMesh
var _queued: bool = false


func _ready() -> void:
	disable_3d = true
	gui_disable_input = true
	handle_input_locally = false
	transparent_bg = true
	world_2d = World2D.new()
	render_target_update_mode = UPDATE_DISABLED
	size = Vector2i(768, 768)
	var stamps: MultiMeshInstance2D = MultiMeshInstance2D.new()
	var ink: ShaderMaterial = ShaderMaterial.new()
	ink.shader = PATCH
	stamps.material = ink
	_batch = MultiMesh.new()
	_batch.transform_format = MultiMesh.TRANSFORM_2D
	_batch.use_colors = true
	_batch.mesh = QuadMesh.new()
	stamps.multimesh = _batch
	add_child(stamps, false, Node.INTERNAL_MODE_BACK)


func _enter_tree() -> void:
	# Switching editor tabs reattaches nodes without a second _ready.
	_source = get_parent().get_viewport()
	add_to_group(LightPatch.RECEIVERS)
	_owners[slot] = get_instance_id()
	RenderingServer.global_shader_parameter_set(FIELDS[slot], get_texture())
	invalidate(_source)


func _exit_tree() -> void:
	remove_from_group(LightPatch.RECEIVERS)
	# Player replacement can create the new world before freeing the old.
	# In that case the new owner has already installed its own texture.
	if _owners[slot] == get_instance_id():
		_owners[slot] = 0
		RenderingServer.global_shader_parameter_set(BOUNDS[slot], Vector4.ZERO)
		RenderingServer.global_shader_parameter_set(FIELDS[slot], null)


func invalidate(view: Viewport) -> void:
	if view != _source or _queued:
		return
	_queued = true
	_project.call_deferred()


func _project() -> void:
	_queued = false
	if not is_inside_tree() or _owners[slot] != get_instance_id():
		return
	var footprints: Array[Transform2D] = []
	var weights: PackedColorArray = []
	for marker: LightPatch in get_tree().get_nodes_in_group(LightPatch.GROUP):
		if marker.get_viewport() != _source:
			continue
		var ellipse: Transform2D = marker.footprint()
		var extent: Vector2 = ellipse.x.abs() + ellipse.y.abs()
		for position_2d: Vector2 in marker.centres():
			ellipse.origin = position_2d
			var rect: Rect2 = Rect2(position_2d - extent, 2 * extent)
			area = rect if footprints.is_empty() else area.merge(rect)
			footprints.append(ellipse)
			weights.append(marker.channels())
	if footprints.is_empty():
		area = Rect2()
		RenderingServer.global_shader_parameter_set(BOUNDS[slot], Vector4.ZERO)
		return
	area = area.grow(1.5)
	var scale_2d: Vector2 = Vector2(size) / area.size
	if _batch.instance_count < footprints.size():
		_batch.instance_count = nearest_po2(footprints.size())
	for i: int in range(footprints.size()):
		var ellipse: Transform2D = footprints[i]
		var draw: Transform2D = Transform2D(
			ellipse.x * 2 * scale_2d,
			ellipse.y * 2 * scale_2d,
			(ellipse.origin - area.position) * scale_2d
		)
		_batch.set_instance_transform_2d(i, draw)
		_batch.set_instance_color(i, weights[i])
	_batch.visible_instance_count = footprints.size()
	render_target_update_mode = UPDATE_ONCE
	# Both layer bits are set on the editor camera, and also on a gameplay
	# portrait. The signed width enables only the former for preview.
	var width: float = -area.size.x if Engine.is_editor_hint() else area.size.x
	var extent: Vector4 = Vector4(area.position.x, area.position.y, width, area.size.y)
	RenderingServer.global_shader_parameter_set(BOUNDS[slot], extent)
	revision += 1


## Diagnostics and the editor only. Reading pixels stalls the renderer.
## The game always samples directly in the shader.
func weights_at(point: Vector3) -> Color:
	var flat: Vector2 = Vector2(point.x, point.z)
	if not area.has_point(flat):
		return Color.BLACK
	var uv: Vector2 = (flat - area.position) / area.size
	var field: Image = get_texture().get_image()
	var pixel: Vector2i = Vector2i(uv * Vector2(field.get_size()))
	return field.get_pixelv(pixel)
