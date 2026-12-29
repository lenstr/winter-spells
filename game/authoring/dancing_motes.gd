@tool
class_name DancingMotes
extends Node3D

enum Flight { TWINKLE, RISE, RING }

## Мерцающие искры над водой и камнями. Внутри Path3D заполняют
## полосу вдоль кривой. Без кривой распределяются по всей площади круга.
@export var flight: Flight = Flight.TWINKLE:
	set(value):
		flight = value
		_refresh()
@export_range(0.05, 32, 0.05) var radius: float = 11:
	set(value):
		radius = value
		_refresh()
@export_range(1, 1800) var count: int = 136:
	set(value):
		count = value
		_refresh()
## Шаг искр вдоль тропинки. При нулевом значении используется Count.
@export_range(0, 3.0, 0.01) var spacing: float = 0.0:
	set(value):
		spacing = value
		_refresh()
@export_range(0.02, 6, 0.01) var height: float = 1.56:
	set(value):
		height = value
		_refresh()
@export_range(0, 999999) var arrangement: int = 331854:
	set(value):
		arrangement = value
		_refresh()
@export var tint: Color = Color("5cefff"):
	set(value):
		tint = value
		_hue()
@export_range(0.05, 0.89, 0.01) var diameter: float = 0.41:
	set(value):
		diameter = value
		_hue()

var stars: MultiMeshInstance3D
var paint: ShaderMaterial
var _path: Path3D


func _ready() -> void:
	stars = MultiMeshInstance3D.new()
	stars.name = "Мерцание"
	stars.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	stars.extra_cull_margin = 0.7
	stars.visibility_range_end = 72.0
	paint = ShaderMaterial.new()
	paint.shader = preload("res://game/shaders/motes.gdshader")
	stars.material_override = paint
	add_child(stars, false, Node.INTERNAL_MODE_BACK)
	_path = get_parent() as Path3D
	if _path:
		if _path is EstateTrail:
			(_path as EstateTrail).reshaped.connect(_refresh)
		else:
			_path.curve_changed.connect(_refresh)
	_hue()
	_refresh()


func _hue() -> void:
	if paint:
		paint.set_shader_parameter("tint", tint)
		paint.set_shader_parameter("diameter", diameter)


func _refresh() -> void:
	if not stars:
		return
	var dust: MultiMesh = MultiMesh.new()
	dust.transform_format = MultiMesh.TRANSFORM_3D
	dust.use_custom_data = true
	var tile: QuadMesh = QuadMesh.new()
	tile.size = Vector2.ONE
	dust.mesh = tile
	var sequence: RandomNumberGenerator = RandomNumberGenerator.new()
	sequence.seed = arrangement
	paint.set_shader_parameter("flight", flight)
	if flight != Flight.TWINKLE:
		stars.layers = PlanarReflection.INTERIOR
		_columns(dust, sequence)
		stars.multimesh = dust
		return
	stars.layers = PlanarReflection.OUTDOOR
	var arc: Curve3D
	if _path:
		arc = _path.curve
		if _path is EstateTrail:
			arc = (_path as EstateTrail).guide_curve(_path.global_transform)
		if not arc or arc.point_count < 2:
			stars.multimesh = dust
			return
	var length: float = arc.get_baked_length() if arc else 0
	var number: int = count
	if arc and spacing > 0.0:
		number = clampi(ceili(length / spacing) + 1, 2, 1800)
	dust.instance_count = number
	for i: int in range(number):
		var at: Vector3
		if arc:
			at = arc.sample_baked(i * length / maxi(1, number - 1), true)
			at.x += sequence.randf_range(-radius, radius)
			at.z += sequence.randf_range(-radius, radius)
		else:
			var reach: float = sqrt(sequence.randf()) * radius
			at = Vector3(cos(i), 0, sin(i)) * reach
		at.y += height * sequence.randf()
		var phase: float = fposmod(i * 0.971, TAU) + fposmod(arrangement * 0.047, TAU)
		var size: float = sequence.randf_range(0.83, 1.14)
		dust.set_instance_transform(i, Transform3D(Basis.IDENTITY, at))
		dust.set_instance_custom_data(i, Color(phase, size, 0, 1))
	stars.multimesh = dust


func _columns(dust: MultiMesh, sequence: RandomNumberGenerator) -> void:
	# All instances start at the foot of the instrument. Spin their local
	# axes and pass the ascent to the GPU so no buffer changes every frame.
	paint.set_shader_parameter("ascent", height)
	var extent: float = radius * 1.02 + 0.15
	dust.custom_aabb = AABB(Vector3(-extent, 0, -extent), Vector3(2 * extent, height, 2 * extent))
	dust.instance_count = count
	for i: int in range(count):
		var phase: float = sequence.randf()
		var angle: float = sequence.randf() * TAU
		var speed: float = sequence.randf_range(0.084, 0.221)
		var rim: bool = sequence.randf() < 0.69
		var reach: float = sequence.randf_range(0.9, 1.017) if rim else sequence.randf()
		var power: float = sequence.randf_range(0.71, 1.54)
		var basis: Basis = Basis(Vector3.UP, angle)
		dust.set_instance_transform(i, Transform3D(basis, Vector3.ZERO))
		dust.set_instance_custom_data(i, Color(phase, speed, reach * radius, power))
