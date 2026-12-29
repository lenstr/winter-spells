class_name ShaderWarmup
extends Node3D

## GL links some programs on their first draw. Draw a clipped sample next
## to the camera for a single frame, before the flight can reveal the valley.
static var _ready_once: bool = false
const MOTES: Shader = preload("res://game/shaders/motes.gdshader")
const SAMPLE_LAYER: int = 1 << 14
const TORCH_LAYER: int = 1 << 13
const SINGLE_LIGHT_LAYER: int = 1 << 12
const FIRE: Shader = preload("res://game/shaders/torch.gdshader")
const FLAME: Shader = preload("res://game/shaders/flame.gdshader")
const FLAGS: Shader = preload("res://game/shaders/pennants.gdshader")
const SKATE: Shader = preload("res://game/shaders/skate.gdshader")


## WebGL links on first draw, synchronously on the browser thread. Render
## the actual ceremony behind the letter, a few shader families per frame.
## Preserve authored visibility and let the camera cull distant scenery.
const HALL_PASSES: int = 12
const GATE_PASSES: int = 8
static var _gate_ready: bool = false


static func gate_passes() -> int:
	if _gate_ready or PhoneGraphics.enabled:
		return 0
	return GATE_PASSES + 1


## The first turn out of the courtyard also reveals the lake's mirrored
## camera. Link its lighting variants incrementally while the letter is up.
static func prepare_school(stage: Stage, letter: WardrobePage, done: int, total: int) -> void:
	var view: SubViewport = stage.get_viewport() as SubViewport
	if gate_passes() > 0:
		# Bring in the visible courtyard sectors before collecting materials.
		# Leave off-screen rooms on the normal streaming budget.
		var now: int = Time.get_ticks_usec()
		for zone: Campus in stage.zones:
			if zone.stream(stage.traveller.hero.position, 0, now):
				stage.lights.sync_scene(zone)
		var camera: Camera3D = stage.camera
		var original: Transform3D = camera.global_transform
		var arch: Node3D = stage.court.get_node("Architecture/SouthWall/Arch")
		camera.global_position = arch.global_position + Vector3(0, 1.6, -6)
		camera.look_at(arch.global_position + Vector3.UP)
		if stage.lake.water:
			stage.reflections.draw_view(camera, stage.lake.water, 1.0, stage.save.economy, true)
		await _draw_batches(stage, letter, done, total, GATE_PASSES)
		stage.reflections.invalidate()
		camera.global_transform = original
		done += GATE_PASSES + 1
		letter.show_progress(done, total)
		view.render_target_update_mode = SubViewport.UPDATE_ONCE
		await stage.get_tree().process_frame
		_gate_ready = true
	stage.sort()
	await _draw_batches(stage, letter, done, total, HALL_PASSES)


static func _draw_batches(
	stage: Stage, letter: WardrobePage, done: int, total: int, passes: int
) -> void:
	var view: SubViewport = stage.get_viewport() as SubViewport
	var batches: Array[Array] = _batches(stage, passes)
	for i: int in range(batches.size()):
		for part: GeometryInstance3D in batches[i]:
			if is_instance_valid(part):
				part.show()
		view.render_target_update_mode = SubViewport.UPDATE_ONCE
		letter.show_progress(done + i + 1, total)
		await stage.get_tree().process_frame


static func _batches(stage: Stage, passes: int) -> Array[Array]:
	var batches: Array[Array] = []
	for i: int in range(passes):
		batches.append([])
	var families: Dictionary[Shader, int] = {}
	for node: Node in stage.find_children("*", "GeometryInstance3D", true, false):
		var part: GeometryInstance3D = node as GeometryInstance3D
		if not part.is_visible_in_tree() or part.get_viewport() != stage.get_viewport():
			continue
		var material: ShaderMaterial = part.material_override as ShaderMaterial
		var shader: Shader = material.shader if material else null
		if not families.has(shader):
			families[shader] = families.size() % passes
		batches[families[shader]].append(part)
	for batch: Array in batches:
		for part: GeometryInstance3D in batch:
			part.hide()
	return batches


static func prepare(camera: Camera3D) -> void:
	if PhoneGraphics.enabled or OS.has_feature("web"):
		return
	if _ready_once or DisplayServer.get_name() == "headless":
		return
	_ready_once = true
	var warm: ShaderWarmup = ShaderWarmup.new()
	camera.add_child(warm)
	warm._sample(preload("res://game/shaders/smoke.gdshader"), true)
	warm._sample(ArtPack.WATER)
	warm._sample(WaterSpray.PROGRAM, true)
	warm._sample(SpellTraces.MATERIAL, true)
	warm._sample(SurfaceFlash.SHADER)
	warm._sample(preload("res://game/shaders/footprints.gdshader"), true)
	warm._sample(preload("res://game/shaders/bubbles.gdshader"), true)
	warm._sample(preload("res://game/shaders/butterfly.gdshader"), true)
	warm._sample(preload("res://game/shaders/ripple.gdshader"))
	warm._sample(preload("res://game/shaders/spell_seal.gdshader"))
	warm._sample(preload("res://game/shaders/sea.gdshader"))
	warm._sample(FLAGS)
	warm._sample(MOTES, true)
	warm._countryside()
	warm._sample(null).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	warm._reflected(camera)
	warm._by_lantern()
	warm._school()
	warm._locks()
	if camera.get_viewport().positional_shadow_atlas_size > 0:
		warm._by_torch()
	RenderingServer.frame_post_draw.connect(warm.queue_free, CONNECT_ONE_SHOT)


## A reflected view has a different lighting pass (no directional lights,
## glow or shadows). Its first use often occurs mid-flight over the water.
## This tiny isolated view needs no textures, scene replicas or readback.
func _reflected(camera: Camera3D) -> void:
	var view: SubViewport = SubViewport.new()
	view.size = Vector2i(4, 4)
	view.own_world_3d = true
	view.gui_disable_input = true
	view.positional_shadow_atlas_size = 0
	view.render_target_update_mode = SubViewport.UPDATE_ONCE
	add_child(view)
	var lens: Camera3D = Camera3D.new()
	var sky: Environment = camera.get_world_3d().environment
	if sky:
		lens.environment = sky.duplicate() as Environment
		lens.environment.glow_enabled = false
	view.add_child(lens)
	var samples: ShaderWarmup = ShaderWarmup.new()
	lens.add_child(samples)
	for finish: String in ["opaque", "cut", "blend"]:
		var shader: Shader = ArtPack._shader(finish, false)
		samples._sample(shader)
		samples._sample(shader, true)
	for finish: String in ["both", "add", "halo"]:
		samples._sample(ArtPack._shader(finish, false))
	samples._sample(preload("res://game/shaders/trail.gdshader"))
	for costume: String in ["costume", "uniform", "opaque"]:
		samples._sample(ArtPack._shader(costume, true))
	for program: Shader in [
		RoadGrove.FOLIAGE,
		WeatherField.PETALS,
		WeatherField.SNOW,
		Glints.GLOW,
		MOTES,
		WaterSpray.PROGRAM
	]:
		samples._sample(program, true)
	samples._metal()


func _countryside() -> void:
	# A flight can reveal road, trees and river in the same frame.
	# The close meadow can receive wand light. The far one cannot.
	var field: Shader = preload("res://game/shaders/meadow.gdshader")
	_sample(field)
	_sample(field, false, true)
	_sample(RoadGrove.FOLIAGE, true, true)
	_sample(RoadGrove.FOLIAGE, true).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_sample(preload("res://game/shaders/trail.gdshader"), false, true)
	_sample(preload("res://game/shaders/river.gdshader"))
	_sample(ArtPack._shader("blend", false), true, true)
	for program: Shader in [
		Glints.GLOW, WeatherField.PETALS, WeatherField.SNOW, ContactShadows.SHADE
	]:
		_sample(program, true, true)


## A lamp close to the camera uses different programs than the sun alone.
## Restrict it to the samples so it never lights a face in the actual game.
func _by_lantern() -> void:
	var light: OmniLight3D = OmniLight3D.new()
	light.position = Vector3.FORWARD
	light.omni_range = 1.1
	light.light_cull_mask = SAMPLE_LAYER
	add_child(light)
	for program: Shader in [
		ArtPack._shader("costume", true),
		ArtPack._shader("opaque", true),
		ArtPack._shader("cut", false),
		ArtPack._shader("wood", false),
		ArtPack._shader("ice", false),
		preload("res://game/shaders/trail.gdshader"),
		preload("res://game/shaders/elixir.gdshader"),
		FIRE,
		FLAME,
		Glints.GLOW,
		preload("res://game/shaders/meadow.gdshader"),
	]:
		_sample(program).layers = SAMPLE_LAYER
	for program: Shader in [
		ArtPack._shader("blend", false),
		Glints.GLOW,
		WeatherField.PETALS,
		WeatherField.SNOW,
		preload("res://game/shaders/embers.gdshader"),
		SKATE,
		ContactShadows.SHADE
	]:
		_sample(program, true).layers = SAMPLE_LAYER
	_metal().layers = SAMPLE_LAYER


func _metal(distant: bool = false) -> GeometryInstance3D:
	var sample: GeometryInstance3D = _sample(null, false, distant)
	var brass: StandardMaterial3D = sample.material_override as StandardMaterial3D
	brass.vertex_color_use_as_albedo = true
	brass.vertex_color_is_srgb = true
	return sample


func _school() -> void:
	_sample(null, false, true)
	_sample(ArtPack.WATER, false, true)
	_sample(MOTES, true, true)
	for effect: Shader in [
		preload("res://game/shaders/smoke.gdshader"),
		preload("res://game/shaders/footprints.gdshader"),
		preload("res://game/shaders/bubbles.gdshader"),
		WaterSpray.PROGRAM,
		SKATE,
	]:
		_sample(effect, true, true)
	for surface: Shader in [
		ArtPack._shader("wood", false),
		ArtPack._shader("ice", false),
		ArtPack._shader("costume", true),
		ArtPack._shader("opaque", true),
		FLAGS,
		Glints.GLOW,
		FIRE,
		preload("res://game/shaders/river.gdshader"),
	]:
		_sample(surface, false, true)
	for caster: Shader in [ArtPack._shader("wood", false), ArtPack._shader("ice", false), FLAGS]:
		_sample(caster).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	_metal(true)


## Near a sconce the engine switches from one directional shadow pass to
## a linear shadow map and a separate additive pass. Match the geometry
## seen under the arches, without projecting a light on the real world.
## Materials of the enchanted locks, first seen while crossing a gallery.
func _locks() -> void:
	_sample(preload("res://game/shaders/tide_channel.gdshader"))
	for finish: Material in [
		FacetModel.paint(), FacetModel.paint(Color.WHITE, 0, 0.86), FacetModel.light(Color.WHITE)
	]:
		_sample(null).material_override = finish


func _by_torch() -> void:
	var lamp: OmniLight3D = OmniLight3D.new()
	lamp.light_cull_mask = TORCH_LAYER
	lamp.shadow_caster_mask = TORCH_LAYER
	lamp.position = Vector3.FORWARD
	lamp.omni_range = 3.0
	lamp.shadow_enabled = true
	add_child(lamp)
	_torch_sample(_sample(null))
	_torch_sample(_metal())
	_torch_sample(_sample(preload("res://game/shaders/trail.gdshader")))
	for style: String in ["opaque", "both", "cut", "blend"]:
		_torch_sample(_sample(ArtPack._shader(style, false)))
	for style: String in ["opaque", "cut", "blend"]:
		_torch_sample(_sample(ArtPack._shader(style, false), true))
	for costume: String in ["costume", "uniform", "opaque"]:
		_torch_sample(_sample(ArtPack._shader(costume, true)))
	# A dark corner lit by a single flame has no unshadowed omnidirectional
	# light in its base pass. Keep this sample away from the test lantern.
	var corner: OmniLight3D = OmniLight3D.new()
	corner.light_cull_mask = SINGLE_LIGHT_LAYER
	corner.shadow_caster_mask = SINGLE_LIGHT_LAYER
	corner.position = Vector3.FORWARD * 38.0
	corner.omni_range = 3.0
	corner.shadow_enabled = true
	add_child(corner)
	for style: String in ["opaque", "cut"]:
		var surface: GeometryInstance3D = _sample(ArtPack._shader(style, false), true)
		surface.position = Vector3.FORWARD * 37.0
		surface.layers = SINGLE_LIGHT_LAYER
		surface.extra_cull_margin = 0.2


func _torch_sample(proxy: GeometryInstance3D) -> void:
	proxy.layers = TORCH_LAYER
	proxy.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON


func _sample(program: Shader, repeated: bool = false, distant: bool = false) -> GeometryInstance3D:
	var surface: QuadMesh = QuadMesh.new()
	surface.size = Vector2.ONE * 0.0001
	var proxy: GeometryInstance3D
	if repeated:
		var scatter: MultiMeshInstance3D = MultiMeshInstance3D.new()
		scatter.multimesh = MultiMesh.new()
		scatter.multimesh.transform_format = MultiMesh.TRANSFORM_3D
		scatter.multimesh.use_colors = true
		scatter.multimesh.use_custom_data = program == SpellTraces.MATERIAL or program == MOTES
		scatter.multimesh.mesh = surface
		scatter.multimesh.instance_count = 1
		scatter.multimesh.set_instance_transform(0, Transform3D.IDENTITY)
		proxy = scatter
	else:
		var single: MeshInstance3D = MeshInstance3D.new()
		single.mesh = surface
		proxy = single
	if program:
		var material: ShaderMaterial = ShaderMaterial.new()
		material.shader = program
		proxy.material_override = material
	else:
		proxy.material_override = StandardMaterial3D.new()
	proxy.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	proxy.position = Vector3.FORWARD * 67 if distant else Vector3.BACK
	proxy.extra_cull_margin = 0.15 if distant else 4.0
	add_child(proxy)
	return proxy
