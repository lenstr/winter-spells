@tool
class_name OwlPatrol
extends Path3D

## Distances along the closed path are measured in metres. The leader and
## each following owl use their own tangent, including across the seam.
@export_range(0.5, 20, 0.01) var speed: float = 9.76
@export_range(0, 1, 0.001) var preview_position: float = 0:
	set(value):
		preview_position = value
		_preview()
@export_range(1, 6) var birds: int = 3:
	set(value):
		birds = value
		_preview()
@export_range(0, 6, 0.01) var span: float = 1.49:
	set(value):
		span = value
		_preview()
@export_range(0, 3, 0.01) var rise: float = 0.69:
	set(value):
		rise = value
		_preview()
@export_range(0.001, 0.15, 0.0001) var spacing: float = 0.0086:
	set(value):
		spacing = value
		_preview()

var flock: Array[Joints] = []


func _ready() -> void:
	if Engine.is_editor_hint():
		curve_changed.connect(_preview)
	_preview()


func _preview() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint() or not curve:
		return
	fly(preview_position * curve.get_baked_length() / speed, Vector3.ZERO, true)


func _assemble() -> void:
	while flock.size() > birds:
		var bird: Joints = flock.pop_back()
		bird.rig.hide()
		bird.rig.queue_free()
	while flock.size() < birds:
		var next: Joints = Joints.new()
		next.bind(ArtPack.get_pack("wildlife").make("owl") as Skeleton3D)
		add_child(next.rig)
		flock.append(next)


func fly(time: float, hero: Vector3, preview: bool = false) -> void:
	if not curve or curve.get_point_count() < 3:
		for bird: Joints in flock:
			bird.rig.hide()
		return
	var length: float = curve.get_baked_length()
	if length < 0.01:
		return
	if flock.size() != birds:
		_assemble()
	for i: int in range(flock.size()):
		var u: float = fposmod(time * speed / length - i * spacing, 1)
		var along: float = u * length
		var tangent: Vector3 = (
			(
				curve.sample_baked(fposmod(along + 0.16, length), true)
				- curve.sample_baked(fposmod(along - 0.16, length), true)
			)
			. normalized()
		)
		var offset: float = i * span * (-1 if i % 2 else 1)
		var beat: float = 9.31 * time + i * 2.62
		var glide: float = 0.17 + 0.83 * smoothstep(-0.43, 0.56, sin(u * 24.7 + i * 0.36))
		var at: Vector3 = curve.sample_baked(along, true)
		at += Vector3(
			offset * tangent.z, i * rise + 0.071 * sin(beat - 1.339) * glide, -offset * tangent.x
		)
		var bird: Joints = flock[i]
		var gap: float = hero.distance_squared_to(to_global(at))
		bird.rig.position = at
		bird.rig.visible = preview or gap < 93 * 93
		if not bird.rig.visible:
			continue
		var mesh: MeshInstance3D = bird.rig.get_child(0)
		mesh.cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_ON
			if preview or gap < 25 * 25
			else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		)
		bird.rig.rotation = Vector3(
			asin(clampf(tangent.y, -1, 1)), atan2(-tangent.x, -tangent.z), 0.274 * cos(u * TAU * 5)
		)
		bird.turn(&"head", Vector3.UP * 0.142 * sin(0.928 * time + i))
		for wing: int in range(2):
			var side: int = wing * 2 - 1
			var stroke: float = side * (0.175 + glide * 0.514 * sin(beat))
			var tip: float = side * (glide * 0.469 * sin(beat - 1.07) - 0.229)
			bird.turn("wing_%d_shoulder" % wing, Vector3.BACK * stroke)
			bird.turn("wing_%d_tip" % wing, Vector3.BACK * tip)
