class_name Penumbra
extends MeshInstance3D

## Compatibility keeps a fixed filter for point lights. The ordinary
## shadow maps still draw everything. A small mask from each flame tells
## the final pass where the animated outline crosses a receiving surface.
const PROGRAM: Shader = preload("res://game/shaders/penumbra.gdshader")
const NAMES: Array[String] = ["left", "right"]
const LAYER: int = HeroView.CASTER
var ink: ShaderMaterial
var sources: Array[Silhouette] = []
var _rig: Skeleton3D


class Silhouette:
	var name: String
	var view: SubViewport
	var lens: Camera3D
	var source: WallTorch
	var _shape: StringName
	var _transform: StringName
	var _reach: StringName

	func setup(owner: Penumbra, label: String) -> void:
		name = label
		_shape = StringName(label + "_shape")
		_transform = StringName(label + "_eye")
		_reach = StringName(label + "_reach")
		view = SubViewport.new()
		view.name = label
		view.size = Vector2i(192, 192)
		view.handle_input_locally = false
		view.gui_disable_input = true
		view.transparent_bg = true
		view.positional_shadow_atlas_size = 0
		view.render_target_update_mode = SubViewport.UPDATE_DISABLED
		view.world_3d = owner.get_world_3d()
		owner.add_child(view)
		lens = Camera3D.new()
		lens.current = true
		lens.cull_mask = Penumbra.LAYER
		lens.near = 0.045
		lens.far = 9
		var environment: Environment = Environment.new()
		environment.background_mode = Environment.BG_COLOR
		environment.background_color = Color.TRANSPARENT
		environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		environment.ambient_light_color = Color.WHITE
		lens.environment = environment
		view.add_child(lens)
		owner.ink.set_shader_parameter(name + "_mask", view.get_texture())

	func disable(shader: ShaderMaterial) -> void:
		if source:
			shader.set_shader_parameter(_shape, Vector4.ZERO)
			view.render_target_update_mode = SubViewport.UPDATE_DISABLED
			source = null

	func align(shader: ShaderMaterial, lamp: WallTorch, body: Vector3) -> void:
		source = lamp
		var centre: Vector3 = body + Vector3.UP * 1.04
		var eye: Vector3 = lamp.light.global_position
		var forward: Vector3 = eye.direction_to(centre)
		var vertical: Vector3 = Vector3.BACK if absf(forward.y) > 0.965 else Vector3.UP
		lens.global_transform = Transform3D(Basis.looking_at(forward, vertical), eye)
		var gap: float = maxf(0.2, centre.distance_to(eye))
		var tangent: float = clampf(1.46 / gap, 0.18, 2.4)
		lens.fov = rad_to_deg(2 * atan(tangent))
		var radius: float = lamp.softness * 0.082
		var strength: float = lamp.light.shadow_opacity * 0.42 * (1 - smoothstep(3.4, 5.3, gap))
		strength *= clampf(lamp.light.light_energy / 1.87, 0.0, 1.56)
		shader.set_shader_parameter(_shape, Vector4(gap, 0.5 / tangent, radius, strength))
		shader.set_shader_parameter(_reach, lamp.reach)
		shader.set_shader_parameter(_transform, lens.global_transform.affine_inverse())
		view.render_target_update_mode = SubViewport.UPDATE_ALWAYS


func _ready() -> void:
	name = "Penumbra"
	layers = FocusLens.MASK
	ink = ShaderMaterial.new()
	ink.shader = PROGRAM
	ink.render_priority = -127
	var quad: QuadMesh = QuadMesh.new()
	quad.size = Vector2(2, 2)
	mesh = quad
	position.z = -0.68
	extra_cull_margin = 128
	material_override = ink
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	hide()


func retire() -> void:
	if visible:
		hide()
		for texture: Silhouette in sources:
			texture.disable(ink)
		if is_instance_valid(_rig):
			_layer(_rig, PlanarReflection.INTERIOR)
		_rig = null


func _layer(subject: Skeleton3D, bits: int) -> void:
	for child: Node in subject.get_children():
		if child is GeometryInstance3D:
			var model: GeometryInstance3D = child
			model.layers = bits


func update(hero: SchoolActor, lamps: Array[WallTorch], economy: bool) -> void:
	if economy or not hero.is_visible_in_tree() or not hero.rig:
		retire()
		return
	var count: int = 0
	var centre: Vector3 = hero.global_position
	for lamp: WallTorch in lamps:
		if not lamp.light.shadow_enabled or not lamp.light.is_visible_in_tree():
			continue
		if lamp.light.global_position.distance_squared_to(centre) > 32.49:
			continue
		if count == sources.size():
			var texture: Silhouette = Silhouette.new()
			texture.setup(self, NAMES[count])
			sources.append(texture)
		sources[count].align(ink, lamp, centre)
		count += 1
		if count == NAMES.size():
			break
	if not count:
		retire()
		return
	var figure: Skeleton3D = hero.figure()
	if _rig != figure:
		if is_instance_valid(_rig):
			_layer(_rig, PlanarReflection.INTERIOR)
		_rig = figure
		_layer(_rig, LAYER)
	for i: int in range(count, sources.size()):
		sources[i].disable(ink)
	ink.set_shader_parameter("actor", centre)
	show()


func _exit_tree() -> void:
	for source: Silhouette in sources:
		ink.set_shader_parameter(source.name + "_mask", null)
