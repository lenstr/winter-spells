class_name ClockFireworks
extends MultiMeshInstance3D

const FIRE: Shader = preload("res://game/shaders/fireworks.gdshader")
const PIECES: int = 64
const PERIOD: float = 10.8

var _paint: ShaderMaterial
var _time: float = 0
var _sequence: Array[FireworkShell] = []
var _random: RandomNumberGenerator = RandomNumberGenerator.new()
var _next: int = 0
var _bits: Glints


func _ready() -> void:
	var scene: Node = get_parent()
	_collect(scene)
	_random.seed = 52849
	_paint = ShaderMaterial.new()
	_paint.shader = FIRE
	material_override = _paint
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.use_custom_data = true
	multimesh.mesh = _ribbon()
	multimesh.instance_count = _sequence.size() * (PIECES + 2)
	extra_cull_margin = 12.0
	for cue: FireworkShell in _sequence:
		_rocket(cue)
	_bits = Glints.new()
	_bits.setup(188, 1.3, 1.09)
	add_child(_bits)


func _collect(node: Node) -> void:
	for child: Node in node.get_children():
		if child is FireworkShell:
			var cue: FireworkShell = child
			_sequence.append(cue)
		elif not child.has_meta("archive"):
			_collect(child)


func _ribbon() -> ArrayMesh:
	var vertices: PackedVector3Array = []
	var indices: PackedInt32Array = []
	for i: int in range(21):
		vertices.append(Vector3(-1, i / 20.0, 0))
		vertices.append(Vector3(1, i / 20.0, 0))
		if i > 0:
			var k: int = i * 2
			indices.append_array(PackedInt32Array([k - 2, k - 1, k, k, k - 1, k + 1]))
	var base: int = vertices.size()
	for y: int in [-1, 1]:
		for x: int in [-1, 1]:
			vertices.append(Vector3(x, y, 1))
	indices.append_array(PackedInt32Array([base, base + 1, base + 2, base + 2, base + 1, base + 3]))
	var data: Array = []
	data.resize(Mesh.ARRAY_MAX)
	data[Mesh.ARRAY_VERTEX] = vertices
	data[Mesh.ARRAY_INDEX] = indices
	var shape: ArrayMesh = ArrayMesh.new()
	shape.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, data)
	return shape


func _particle(cue: FireworkShell, tint: Color, speed: Vector3, life: float, offset: float) -> void:
	var at: Vector3 = to_local(cue.global_position)
	var motion: Color = Color(speed.x, speed.y, speed.z, life)
	var paint: Color = Color(tint, (cue.beat + offset + 2) / 13.0)
	multimesh.set_instance_transform(_next, Transform3D(Basis.IDENTITY, at))
	multimesh.set_instance_custom_data(_next, motion)
	multimesh.set_instance_color(_next, paint)
	_next += 1


func _rocket(cue: FireworkShell) -> void:
	_particle(cue, Color("ffb642"), Vector3.ZERO, -1, -1)
	_particle(cue, cue.tint, Vector3.ZERO, 0, 0)
	var spin: float = _random.randf() * TAU
	for i: int in range(PIECES):
		var angle: float = spin + i * PI * (3 - sqrt(5))
		var depth: float = (2.0 * (i + 0.5) / PIECES) - 1
		var speed: float = _random.randf_range(6.15, 8.38) * (0.67 if i % 4 == 0 else 1.0)
		var radial: float = speed * sqrt(1 - depth * depth)
		var vector: Vector3 = Vector3(cos(angle) * radial, sin(angle) * radial + 0.9, depth * speed)
		var tint: Color = Color("ffe493") if i % 5 == 0 else cue.tint
		_particle(cue, tint, vector, _random.randf_range(0.84, 1.58), _random.randf() * 0.048)


func advance(stage: Stage, delta: float) -> void:
	var eye: Vector3 = stage.camera.position
	visible = absf(eye.x) < 32 and eye.z > -22 and eye.z < 65
	if not visible:
		return
	_time += delta
	_paint.set_shader_parameter("show_time", _time)
	for cue: FireworkShell in _sequence:
		if fposmod(_time - cue.beat, PERIOD) < delta:
			var distance: float = eye.distance_to(cue.global_position)
			var gain: float = 0.36 * (1 - smoothstep(18, 55, distance))
			stage.sound.play("fireworks", gain, randf_range(0.92, 1.08))
	_bits.begin()
	for i: int in range(186):
		var seed_value: float = fposmod(i * 0.618, 1)
		var fall: float = fposmod(seed_value + _time * (0.116 + 0.067 * fposmod(i * 0.73, 1)), 1)
		var wave: float = _time * 1.6 + i
		var blink: float = pow(maxf(0, sin(_time * (4.1 + seed_value * 2) + i * 2.7)), 10)
		var z: float = fposmod(i * 5.48, 11) - 10.7
		var at: Vector3 = Vector3(sin(i * 173.35) * 4.3, -z / 3 + 0.36 + (1 - fall) * 5.91, z)
		at += Vector3(0.53 * cos(wave), 0, 0.42 * sin(wave))
		var tint: Color = Conjuring.COLORS[i % 3].lerp(Color("ffe493"), 0.45)
		_bits.put(at, (0.14 + blink * 0.58) * minf(1, fall * 10), tint)
	_bits.end()
