class_name WaterSpray
extends MultiMeshInstance3D

## A ring buffer of ballistic droplets. Both players see the same arcs
## from their own viewpoint and share one set of launch parameters.
const LIMIT: int = 128
const PROGRAM: Shader = preload("res://game/shaders/droplets.gdshader")
const HANDS: Array[StringName] = [&"arm_0_wrist", &"arm_1_wrist"]

var paint: ShaderMaterial
var strokes: int = 0
var splashes: int = 0
var emitted: int = 0
var last_hand: Vector3
var _seed: RandomNumberGenerator = RandomNumberGenerator.new()
var _expiry: float = -1
var _low: Array[bool] = [false, false]
var _touch: Array[float] = [-10.0, -10.0]
var _last_entry: float = -10.0
var _last_wet: float = -10.0
var _last_spray: float = -10.0
var _entered: bool = false


func _ready() -> void:
	_seed.seed = 41207
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.use_custom_data = true
	var shape: QuadMesh = QuadMesh.new()
	shape.size = Vector2.ONE
	multimesh.mesh = shape
	multimesh.instance_count = LIMIT
	multimesh.visible_instance_count = 0
	paint = ShaderMaterial.new()
	paint.shader = PROGRAM
	material_override = paint
	layers = PlanarReflection.OUTDOOR
	extra_cull_margin = 2.2
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	hide()


func clear() -> void:
	hide()
	multimesh.visible_instance_count = 0
	_expiry = -1
	_entered = false
	_last_entry = -10.0
	_last_wet = -10.0
	_last_spray = -10.0
	_low.fill(false)
	_touch.fill(-10.0)
	emitted = 0


func _drop(at: Vector3, velocity: Vector3, size: float, tint: Color, now: float) -> void:
	var index: int = emitted % LIMIT
	var pose: Basis = Basis.from_scale(Vector3.ONE * size)
	multimesh.set_instance_transform(index, Transform3D(pose, at))
	multimesh.set_instance_custom_data(index, Color(now, velocity.x, velocity.y, velocity.z))
	multimesh.set_instance_color(index, tint)
	emitted += 1
	_expiry = maxf(_expiry, now + 2.0 * velocity.y / 9.81)


func splash(at: Vector3, speed: Vector2, now: float, leap: bool) -> void:
	if now - _last_entry < 0.33:
		return
	splashes += 1
	_last_entry = now
	_entered = true
	var tide: Vector3 = Vector3(speed.x, 0, speed.y) * 0.092
	var launch: float = 1.0 if leap else 0.64
	var count: int = 62 if leap else 27
	for i: int in range(count):
		var angle: float = i * 2.4 + _seed.randf_range(-0.15, 0.15)
		var radial: Vector3 = Vector3(cos(angle), 0, sin(angle))
		var origin: Vector3 = at + radial * _seed.randf_range(0.14, 0.33)
		var launch_speed: Vector3 = radial * _seed.randf_range(0.41, 2.1) + tide
		launch_speed.y = _seed.randf_range(1.31, 3.54) * launch
		var size: float = _seed.randf_range(0.021, 0.064)
		_drop(origin, launch_speed, size, Color("a8ebe8"), now)


func _stroke(hand: Vector3, now: float, travel: Vector2, side: Vector3) -> void:
	last_hand = hand
	strokes += 1
	var stream: Vector3 = Vector3(travel.x, 0, travel.y) * 0.12
	for i: int in range(10):
		var drift: Vector3 = side * _seed.randf_range(0.26, 1.19)
		drift.y = _seed.randf_range(0.61, 1.75)
		drift.x += _seed.randf_range(-0.45, 0.45)
		drift.z += _seed.randf_range(-0.45, 0.45)
		_drop(hand, stream + drift, _seed.randf_range(0.021, 0.049), Color("bfedff"), now)


func _hands(stage: Stage, level: float, now: float) -> void:
	var hero: SchoolActor = stage.traveller.hero
	for side: int in range(2):
		var hand: Vector3 = hero.joint(HANDS[side])
		var height: float = hand.y - level
		if height > 0.063:
			_low[side] = false
		if _low[side] or height > 0.012:
			continue
		_low[side] = true
		if height < -0.15 or now - _touch[side] < 0.41:
			continue
		_touch[side] = now
		hand.y = level + 0.013
		var outward: Vector3 = hero.global_basis.x * (side * 2 - 1)
		_stroke(hand, now, stage.traveller.velocity, outward)
		if now - _last_wet > 0.48 and now - _last_entry > 0.59:
			_last_wet = now
			stage.sound.splash(false, hero.pace)


func _shavings(walker: Traveller, level: float, now: float) -> void:
	if walker.skating < 0.44 or now - _last_spray < 0.074:
		return
	_last_spray = now
	var hero: SchoolActor = walker.hero
	for side: int in range(2):
		var foot: Vector3 = hero.joint("leg_%d_ankle" % side, Vector3(0, -0.113, -0.042))
		if foot.y - level > 0.126:
			continue
		foot.y = level + 0.021
		var scrape: Vector3 = hero.global_basis.x * (side * 2 - 1) * _seed.randf_range(0.09, 0.56)
		scrape.y = _seed.randf_range(0.44, 1.05)
		scrape += hero.global_basis.z * _seed.randf_range(0.16, 1.12)
		_drop(foot, scrape, _seed.randf_range(0.013, 0.036), Color("e3faff"), now)


func update(stage: Stage, level: float) -> void:
	var walker: Traveller = stage.traveller
	var now: float = stage.time
	var immersed: bool = walker.swimming > 0.23 and walker.area & SchoolPaths.LAKE != 0
	if stage.flight.active or walker.air_time > 0:
		_entered = false
	elif immersed:
		if not _entered and walker.velocity.length_squared() > 0.44:
			splash(Vector3(walker.point.x, level, walker.point.y), walker.velocity, now, false)
			stage.sound.splash(false, 1.0)
		_entered = true
		if walker.swimming > 0.87:
			_hands(stage, level, now)
	else:
		_low.fill(false)
		_entered = false
		if walker.area & SchoolPaths.LAKE and walker.season == "winter":
			_shavings(walker, level, now)
	visible = now < _expiry
	if visible:
		multimesh.visible_instance_count = mini(LIMIT, emitted)
		paint.set_shader_parameter("seconds", now)
