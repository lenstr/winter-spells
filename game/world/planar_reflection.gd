@tool
class_name PlanarReflection
extends Node

## One reflection texture per player, allocated on first use and shared by
## coplanar surfaces. The capture camera sees neither its texture nor terrain
## below the floor. Reflected scene pieces stay in the same World3D.
const POLISHED: int = 2
const INTERIOR: int = 4
const OUTDOOR: int = 8
## Only the reflected camera enables exactly one of these two bits.
## Masks used by ordinary cameras, editor, silhouettes and shadows do not.
const ECHO_LEFT: int = 1 << 15
const ECHO_RIGHT: int = 1 << 16

var view: SubViewport
var lens: Camera3D
var _focus: Node3D
var _faces: Array[ShaderMaterial] = []
var _strength: float = -1.0
var _height: float = INF
var _right: bool


func _setup(source: Camera3D) -> void:
	_right = source.cull_mask & HeroView.RESERVED == HeroView.SECOND
	view = SubViewport.new()
	view.name = "Reflection"
	view.disable_3d = false
	view.handle_input_locally = false
	view.gui_disable_input = true
	view.world_3d = source.get_world_3d()
	view.render_target_update_mode = SubViewport.UPDATE_DISABLED
	view.positional_shadow_atlas_size = 0
	add_child(view)
	lens = Camera3D.new()
	lens.name = "MirroredCamera"
	lens.current = true
	lens.cull_mask = INTERIOR
	lens.far = 39.0
	lens.near = source.near
	view.add_child(lens)


func _exposure(source: Camera3D, exterior: bool) -> void:
	var original: Environment = source.get_world_3d().environment
	if not original:
		lens.environment = null
		return
	if not lens.environment:
		lens.environment = original.duplicate() as Environment
		lens.environment.glow_enabled = false
		lens.environment.adjustment_enabled = false
	var echoed: Environment = lens.environment
	echoed.sky = original.sky
	echoed.ambient_light_color = original.ambient_light_color
	echoed.ambient_light_energy = original.ambient_light_energy
	# Keep the same depth-fog pass for wood and water. A clear interior
	# simply starts its fog beyond the far plane of the reflected camera.
	echoed.fog_enabled = original.fog_enabled
	echoed.fog_mode = original.fog_mode
	if exterior:
		echoed.fog_light_color = original.fog_light_color
		echoed.fog_light_energy = original.fog_light_energy
		echoed.fog_depth_curve = original.fog_depth_curve
		echoed.fog_depth_begin = original.fog_depth_begin
		echoed.fog_depth_end = original.fog_depth_end
		echoed.fog_density = original.fog_density * 0.82
	else:
		echoed.fog_depth_begin = lens.far + 1.0
		echoed.fog_depth_end = lens.far + 2.0
		echoed.fog_density = 0.0


func _gather(parent: Node) -> void:
	if parent is GeometryInstance3D:
		var part: GeometryInstance3D = parent
		if (
			part.layers & (POLISHED | PhoneGraphics.LAKE)
			and part.material_override is ShaderMaterial
		):
			var paint: ShaderMaterial = part.material_override as ShaderMaterial
			paint.set_shader_parameter("reflected", view.get_texture())
			_faces.append(paint)
		return
	for node: Node in parent.get_children(Engine.is_editor_hint()):
		_gather(node)


func _clear() -> void:
	for paint: ShaderMaterial in _faces:
		paint.set_shader_parameter("reflection_level", 0.0)
		paint.set_shader_parameter("reflected", null)
	_faces.clear()
	_focus = null
	_strength = -1.0
	if view:
		view.render_target_update_mode = SubViewport.UPDATE_DISABLED


func invalidate() -> void:
	_clear()


## Reflect both the gaze and the up vector. The image is sampled with
## inverted screen Y, so reverse the reflected up axis to keep a right-
## handed basis. This preserves roll as well as a vertical view.
static func reflected_pose(pose: Transform3D, height: float) -> Transform3D:
	pose.origin.y = 2 * height - pose.origin.y
	pose.basis.x.y = -pose.basis.x.y
	pose.basis.z.y = -pose.basis.z.y
	pose.basis.y.x = -pose.basis.y.x
	pose.basis.y.z = -pose.basis.y.z
	return pose


func draw_view(
	source: Camera3D,
	plane: Node3D,
	gain: float,
	economy: bool,
	exterior: bool = false,
	height: float = INF
) -> void:
	if plane and height == INF:
		height = plane.global_position.y
	if (
		(PhoneGraphics.enabled and economy and (exterior or not PhoneGraphics.detailed))
		or not plane
		or gain < 0.005
		or source.global_position.y <= height + 0.07
	):
		if _focus:
			_clear()
		return
	if not view:
		_setup(source)
	if _focus != plane:
		_clear()
		_focus = plane
		_gather(plane)
		lens.cull_mask = INTERIOR | HeroView.CASTER
		lens.cull_mask |= ECHO_RIGHT if _right else ECHO_LEFT
		if exterior:
			lens.cull_mask |= OUTDOOR | WeatherField.LAYER
		lens.far = 170 if exterior else 38
	if _faces.is_empty():
		return
	_exposure(source, exterior)
	var screen: Vector2 = source.get_viewport().get_visible_rect().size
	var downsample: float = 0.19 if economy else 0.36
	var resolution: Vector2i = Vector2i((screen * downsample).ceil())
	if resolution != view.size:
		view.size = resolution
	var strength: float = gain * (0.66 if economy else 1.0)
	if not is_equal_approx(_strength, strength):
		_strength = strength
		for paint: ShaderMaterial in _faces:
			paint.set_shader_parameter("reflection_level", strength)
	if not is_equal_approx(height, _height):
		_height = height
		RenderingServer.global_shader_parameter_set(
			&"mirror_right" if _right else &"mirror_left", height
		)
	lens.fov = source.fov
	lens.projection = source.projection
	lens.size = source.size
	lens.near = source.near
	lens.keep_aspect = source.keep_aspect
	lens.global_transform = reflected_pose(source.get_camera_transform(), height)
	view.render_target_update_mode = (
		SubViewport.UPDATE_ONCE if Engine.is_editor_hint() else SubViewport.UPDATE_ALWAYS
	)


func _exit_tree() -> void:
	_clear()
