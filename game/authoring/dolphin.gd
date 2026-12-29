@tool
class_name Dolphin
extends Node3D

@export_range(0.4, 2.4, 0.01) var stature: float = 1:
	set(value):
		stature = value
		_preview()
@export_range(0, 19, 1) var preview_jump: int = 0:
	set(value):
		preview_jump = value
		_preview()
@export_range(0, 1, 0.01) var preview_fraction: float = 0.5:
	set(value):
		preview_fraction = value
		_preview()

var leaps: Array[DolphinJump] = []
var jump: DolphinJump
var body: WorldPiece
var tail: WorldPiece
var foam: Glints
var _ripples: MeshInstance3D
var _angles: PackedVector3Array = []


func _ready() -> void:
	body = get_node_or_null("Туловище") as WorldPiece
	if not body:
		return
	tail = body.get_node("Хвост") as WorldPiece
	for child: Node in get_children():
		if child is DolphinJump:
			leaps.append(child as DolphinJump)
	if Engine.is_editor_hint():
		_preview()
		return
	body.hide()
	foam = Glints.new()
	foam.setup(26, 0.85, 0.36)
	add_child(foam)
	foam.hide()
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 27
	for i: int in range(26):
		var angle: float = random.randf() * TAU
		var range_now: float = random.randf_range(0.34, 1.14)
		_angles.append(
			Vector3(cos(angle) * range_now, random.randf_range(0.62, 2.03), sin(angle) * range_now)
		)
	var wave: TorusMesh = TorusMesh.new()
	wave.inner_radius = 0.973
	wave.outer_radius = 1.027
	wave.rings = 28
	wave.ring_segments = 5
	var glow: ShaderMaterial = ShaderMaterial.new()
	glow.shader = preload("res://game/shaders/ripple.gdshader")
	wave.material = glow
	_ripples = MeshInstance3D.new()
	_ripples.mesh = wave
	_ripples.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_ripples)
	_ripples.hide()


func _preview() -> void:
	if Engine.is_editor_hint() and body and preview_jump < leaps.size():
		# Only the ownerless mesh moves in the editor. Inspector previews
		# must never serialize a transient pose over the authored placement.
		if body.art and tail.art:
			var pose: Transform3D = leaps[preview_jump].pose(preview_fraction, stature)
			body.art.global_transform = pose
			tail.art.global_transform = pose * tail.transform
			tail.art.rotate_object_local(Vector3.RIGHT, 0.45 * sin(preview_fraction * TAU - 0.35))


func swim(distance: float) -> void:
	jump = null
	for arc: DolphinJump in leaps:
		if distance >= arc.start and distance < arc.start + arc.span * 1.2:
			jump = arc
			break
	body.visible = jump != null
	foam.hide()
	_ripples.hide()
	if not jump:
		return
	var t: float = (distance - jump.start) / jump.span
	body.global_transform = jump.pose(t, stature)
	tail.rotation.x = 0.45 * sin(t * TAU - 0.35)
	var age: float = (t - (0.076 if t < 0.5 else 0.82)) / 0.38
	if age >= 0 and age < 1:
		_splash(jump.global_position.lerp(jump.finish(), 0.114 if t < 0.5 else 0.886), age)


func _splash(point: Vector3, age: float) -> void:
	foam.show()
	_ripples.show()
	foam.global_position = point + Vector3.UP * 0.058
	_ripples.global_position = foam.global_position
	_ripples.scale = Vector3.ONE * (0.35 + age * 1.39)
	var material: ShaderMaterial = _ripples.mesh.surface_get_material(0) as ShaderMaterial
	material.set_shader_parameter("opacity", 0.65 * (1 - age))
	foam.begin()
	for drop: Vector3 in _angles:
		var offset: Vector3 = drop * (0.14 + age * 1.59)
		offset.y = drop.y * 3.4 * age * (1 - age)
		foam.put(offset, 0.44, Color(0.42, 0.94, 1, 1 - age))
	foam.end()
