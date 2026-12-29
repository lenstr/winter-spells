@tool
class_name SchoolDoor
extends WallPassage

@export_group("Дверь")
@export_range(0.0, 30, 0.05) var approach_distance: float = 5.3
@export_range(0.1, 4.0, 0.05) var swing_seconds: float = 0.84
@export var sliding: bool = false
@export_range(0.2, 6, 0.01) var slide_offset: float = 1.231
@export var locked: bool = false:
	set(value):
		locked = value
		_changed()
@export_range(0.0, 1.0, 0.01) var preview_open: float = 0.25:
	set(value):
		preview_open = value
		_pose(preview_open)

var amount: float = 0.0
var held_open: bool = false
var _guest: float = 0.0


func _ready() -> void:
	super._ready()
	_pose(preview_open if Engine.is_editor_hint() else amount)


func _pose(fraction: float) -> void:
	if not is_inside_tree():
		return
	var angle: float = School.smooth(0, 1, fraction) * 1.49
	var left: Node3D = get_node_or_null("LeftHinge")
	var right: Node3D = get_node_or_null("RightHinge")
	if not left or not right:
		return
	if sliding:
		var x: float = opening * 0.25 + slide_offset * School.smooth(0, 1, fraction)
		left.position.x = -x
		right.position.x = x
		if not Engine.is_editor_hint():
			left.visible = fraction < 0.988
			right.visible = fraction < 0.988
	else:
		left.rotation.y = -angle
		right.rotation.y = angle


func inside(local: Vector3, depth: float) -> bool:
	return absf(local.x) < opening * 0.5 and absf(local.z) < depth and absf(local.y) < 3.8


func approach(point: Vector3) -> void:
	var local: Vector3 = to_local(point)
	if (
		absf(local.x) < opening * 0.5 + 0.9
		and absf(local.z) < approach_distance
		and absf(local.y) < 3.8
	):
		_guest = 0.32


func advance(point: Vector3, delta: float, velocity: Vector2 = Vector2.ZERO) -> void:
	var local: Vector3 = to_local(point)
	var near: bool = (
		absf(local.x) < opening * 0.5 + 0.9
		and absf(local.z) < approach_distance
		and absf(local.y) < 3.8
	)
	if (
		not near
		and not sliding
		and local.z > 0
		and absf(local.y) < 3.8
		and not velocity.is_zero_approx()
	):
		# The swinging leaves open outwards. Start on the approach so the
		# visitor cannot reach the arc while a heavy panel is still turning.
		var local_speed: Vector3 = global_basis.inverse() * Vector3(velocity.x, 0, velocity.y)
		if local_speed.z < -0.02:
			var until: float = maxf(0, local.z - opening * 0.5 - 0.42) / -local_speed.z
			var crossing: float = local.x + local_speed.x * until
			near = until < swing_seconds + delta and absf(crossing) < opening * 0.5 + 0.9
	_guest = maxf(_guest - delta, 0)
	var target: float = 1.0 if (held_open or near or _guest > 0) and not locked else 0.0
	if amount != target:
		amount = move_toward(amount, target, delta / swing_seconds)
		_pose(amount)


func blocks(point: Vector3) -> bool:
	if amount >= 0.91:
		return false
	var local: Vector3 = to_local(point)
	if not inside(local, opening * 0.6):
		return false
	if sliding:
		var gap: float = slide_offset * School.smooth(0, 1, amount) - 0.25
		return absf(local.z) < 0.37 and absf(local.x) >= gap
	var side: float = signf(local.x)
	var axis: Vector2 = Vector2(side * opening * 0.5, 0)
	var angle: float = School.smooth(0, 1, amount) * 1.49
	var tip: Vector2 = axis + Vector2(-side * cos(angle), sin(angle)) * opening * 0.5
	var at: Vector2 = Vector2(local.x, local.z)
	return Geometry2D.get_closest_point_to_segment(at, axis, tip).distance_to(at) < 0.39
