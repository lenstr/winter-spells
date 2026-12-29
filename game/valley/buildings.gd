class_name ValleyBuildings
extends RefCounted

var making: bool = false
var spindle: Array[MillSpindle] = []
var cauldron: SchoolTrigger
var kettle: WorldPiece
var potion: MeshInstance3D
var _colour: Color = Color("43f4eb")
var _tint: Color = Color("43f4eb")
var _flash: float = 0
var _clock: float = 0
var _flour: WorldAnchor
var _chimney: WorldAnchor
var _sparkles: Glints
var _grain: Glints
var _smoke: MultiMeshInstance3D
var _camera: WorldAnchor
var _liquid: ShaderMaterial
var _fire: OmniLight3D
var _colour_light: OmniLight3D
var _stage: Stage


func _init(world: Stage) -> void:
	_stage = world
	for piece: WorldPiece in world.valley.pieces:
		if piece is MillSpindle:
			var part: MillSpindle = piece
			spindle.append(part)
	for marker: WorldAnchor in world.valley.anchors:
		match marker.key:
			"flour":
				_flour = marker
				_grain = Glints.new()
				_grain.setup(96, 0.84, 0.22, 0.16)
				_flour.add_child(_grain)
			"smoke":
				_chimney = marker
				_create_smoke()
			"brew_camera":
				_camera = marker
	for trigger: SchoolTrigger in world.valley.triggers:
		if trigger.key == "brew":
			cauldron = trigger
			kettle = trigger.get_parent() as WorldPiece
			potion = kettle.get_node("Potion")
			_liquid = potion.material_override as ShaderMaterial
			_fire = kettle.get_node("Fire")
			_colour_light = kettle.get_node("Magic")
			_sparkles = Glints.new()
			_sparkles.setup(100, 1.0, 0.57)
			kettle.add_child(_sparkles)


func _create_smoke() -> void:
	_smoke = MultiMeshInstance3D.new()
	_smoke.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var puff: QuadMesh = QuadMesh.new()
	puff.size = Vector2.ONE
	var vapor: ShaderMaterial = ShaderMaterial.new()
	vapor.shader = preload("res://game/shaders/smoke.gdshader")
	_smoke.material_override = vapor
	_smoke.multimesh = MultiMesh.new()
	_smoke.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	_smoke.multimesh.use_colors = true
	_smoke.multimesh.mesh = puff
	_smoke.multimesh.instance_count = 14
	_chimney.add_child(_smoke)


func near() -> bool:
	return cauldron and cauldron.contains(_stage.traveller.hero.position)


func update(delta: float) -> void:
	_clock += delta
	var speed: float = _clock * 0.276 + 0.055 * sin(_clock * 0.571)
	for wheel: MillSpindle in spindle:
		if wheel.visible and wheel.art:
			wheel.turn(speed)
	if _flour and _flour.is_visible_in_tree():
		_grain.begin()
		for i: int in range(96):
			var at: Vector3 = Vector3(
				sin(i * 12.77) * 1.98, fposmod(i * 1.95, 3.54), sin(i * 4.62) * 0.84
			)
			at.y += sin(i * 1.23 + _clock * 0.49) * 0.22
			at.x += 0.19 * sin(i + _clock * 0.31)
			_grain.put(at, 0.097, Color("ffcc819f"))
		_grain.end()
	if _smoke:
		for i: int in range(14):
			var t: float = fposmod(_clock * 0.19 + i / 14.0, 1.0)
			var at: Vector3 = Vector3(
				t * (2.31 + sin(i + _clock)), 6.6 * t, 0.49 * t * cos(i + _clock)
			)
			var puff: Basis = Basis.from_scale(Vector3.ONE * (0.78 + t * 3.13))
			_smoke.multimesh.set_instance_transform(i, Transform3D(puff, at))
			_smoke.multimesh.set_instance_color(i, Color(0.94, 0.91, 1, 0.29 * (1.0 - t)))
	if kettle and kettle.is_visible_in_tree():
		_hearth(delta)


func _hearth(delta: float) -> void:
	_colour = _colour.lerp(_tint, 1 - exp(-delta * 7))
	_flash *= exp(-delta * 3.8)
	_liquid.set_shader_parameter("tint", _colour)
	_liquid.set_shader_parameter("pulse", _flash)
	_fire.light_energy = 2.44 + 0.34 * sin(_clock * 6.129) + 0.15 * sin(_clock * 13.7)
	_colour_light.light_color = _colour
	_colour_light.light_energy = 0.75 + 0.15 * sin(_clock * 3.217) + _flash
	_sparkles.begin()
	for i: int in range(82):
		var t: float = fposmod(_clock * (0.337 + 0.09 * (i % 4)) + i * 0.83683, 1)
		var a: float = i * 65.1371 + t * 2.79
		if i < 36:
			var pos: Vector3 = Vector3(0.73 * sin(a), 0.32 + t * 0.69, 0.18 * cos(a) - 0.07)
			_sparkles.put(pos, 0.128 * (1.0 - t), Color("ff9030"))
		else:
			var pos: Vector3 = potion.position + Vector3(sin(a) * 0.44, 1.35 * t, cos(a) * 0.41)
			_sparkles.put(pos, 0.158 * (1 + 0.45 * _flash), Color(_colour, 1 - t))
	_sparkles.end()


func infuse(color: Color) -> void:
	_tint = color
	_flash = 1.5
	_stage.effects.burst(potion.global_position, color, 37, 0.92, 0.96)


func crafting(value: bool) -> void:
	making = value
	_stage.traveller.cancel()
	_stage.traveller.velocity = Vector2.ZERO
	_stage.traveller.hero.visible = not value
	_stage.traveller.pet.visible = not value
	_stage.effects.show_wand = not value
	if value:
		_stage.reflections.invalidate()
		_view()
	else:
		_tint = Color("43f4eb")
		_stage.traveller.follow(0)


func _view() -> void:
	if not _camera:
		return
	var camera: Camera3D = _stage.camera
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	var wide: bool = aspect > 1.18
	var focus: Vector3 = Vector3(
		minf(1.69, aspect * 0.94) if wide else 0.0, 1.39 if wide else -0.02, 0.047
	)
	camera.position = _camera.global_position
	camera.fov = 52 if wide else 67
	camera.look_at(kettle.to_global(focus))


func show_formula(delta: float) -> void:
	_view()
	update(delta)
	_stage.effects.advance(delta, _stage.traveller.hero)
	_stage.lights.around(kettle.global_position, _clock, _stage.save.economy)
