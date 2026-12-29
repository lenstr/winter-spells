@tool
class_name PrisonGuard
extends Path3D

## A sentry on duty outside the cell. Without a curve the guard keeps to the
## post. A curve is walked there and back. The head follows the prisoner.
@export_enum("Риф:4", "Бриз:5") var role: int = 4:
	set(value):
		role = value
		if is_inside_tree():
			_build()
@export_range(0.0, 4.0, 0.05) var speed: float = 0.85
@export_range(0.0, 4.0, 0.05) var hover: float = 1.5
## Seconds of rest at both ends of the beat.
@export_range(0.0, 8.0, 0.1) var rest: float = 1.8
@export_range(0.5, 1.2, 0.01) var stature: float = 0.86

var figure: TideFigure
var distance: float = 0
var forward: bool = true
var waiting: float = 0
## From the post to the stairs, in local space. Built when the break begins.
var _way: Curve3D
var _absent: float = 0
var _facing: float = 0
var _gaze: Vector2 = Vector2.ZERO


func _ready() -> void:
	_build()


func _build() -> void:
	if figure:
		figure.model.queue_free()
	figure = TideFigure.new(role)
	add_child(figure.model, false, Node.INTERNAL_MODE_BACK)
	figure.model.scale = Vector3.ONE * stature
	figure.model.position = Vector3.UP * hover
	if _walks():
		figure.model.position += curve.sample_baked(0)
	figure.animate(role * 1.3, 0, false, 1)


func _walks() -> bool:
	return curve != null and curve.point_count > 1


## The way to the stairs is shared, its points are given in global space.
func advance(
	delta: float,
	seconds: float,
	prisoner: Vector3,
	absence: float = 0,
	stairs: PackedVector3Array = []
) -> void:
	var model: Skeleton3D = figure.model
	var sway: float = 0.06 * sin(seconds * 1.7 + role)
	model.visible = absence < 1
	if absence > 0 and not stairs.is_empty():
		if not _way:
			_way = _route(stairs)
		_travel(delta, absence)
		model.position = _way.sample_baked(absence * _way.get_baked_length(), true)
		model.position.y += hover + sway
	else:
		_way = null
		_absent = 0
		if _walks():
			_march(delta)
		else:
			_facing = lerp_angle(_facing, 0, 1 - exp(-delta * 4))
		model.position = _post() + Vector3.UP * (hover + sway)
	model.rotation.y = _facing
	figure.animate(seconds + role * 1.3, delta, false, 1)
	_watch(delta, prisoner)


func _post() -> Vector3:
	return curve.sample_baked(distance) if _walks() else Vector3.ZERO


func _route(stairs: PackedVector3Array) -> Curve3D:
	var points: PackedVector3Array = [_post()]
	for point: Vector3 in stairs:
		points.append(to_local(point))
	var way: Curve3D = Curve3D.new()
	for i: int in range(points.size()):
		var bend: Vector3 = Vector3.ZERO
		if i > 0 and i + 1 < points.size():
			var near: float = minf(
				points[i].distance_to(points[i - 1]), points[i].distance_to(points[i + 1])
			)
			bend = (points[i + 1] - points[i - 1]).normalized() * near * 0.3
		way.add_point(points[i], -bend, bend)
	return way


func _travel(delta: float, absence: float) -> void:
	var length: float = _way.get_baked_length()
	var at: float = absence * length
	var ahead: Vector3 = (
		_way.sample_baked(minf(length, at + 0.15)) - _way.sample_baked(maxf(0, at - 0.15))
	)
	# A loaded game may start on the way back, without an earlier position.
	if absence < _absent:
		ahead = -ahead
	_absent = absence
	_facing = lerp_angle(_facing, atan2(ahead.x, ahead.z), 1 - exp(-delta * 5))


func _march(delta: float) -> void:
	var length: float = curve.get_baked_length()
	var goal: float = 0.0
	if waiting > 0:
		waiting -= delta
		# Look at the cell while standing at the end of the beat.
		goal = 0
		if waiting <= 0:
			forward = not forward
	else:
		distance = clampf(distance + speed * delta * (1 if forward else -1), 0, length)
		if (forward and distance >= length) or (not forward and distance <= 0):
			waiting = maxf(0.01, rest)
		var ahead: Vector3 = (
			curve.sample_baked(minf(length, distance + 0.1))
			- curve.sample_baked(maxf(0, distance - 0.1))
		)
		if not forward:
			ahead = -ahead
		goal = atan2(ahead.x, ahead.z)
	_facing = lerp_angle(_facing, goal, 1 - exp(-delta * 4))


func _watch(delta: float, prisoner: Vector3) -> void:
	var model: Skeleton3D = figure.model
	var head: int = model.find_bone(&"head")
	var pivot: Vector3 = model.get_bone_global_pose(head).origin
	var local: Vector3 = model.to_local(prisoner) - pivot
	var goal: Vector2 = Vector2.ZERO
	if local.length() < 12:
		var yaw: float = atan2(local.x, local.z)
		if absf(yaw) < 1.9:
			goal.x = clampf(yaw, -1.05, 1.05)
			goal.y = clampf(-atan2(local.y, Vector2(local.x, local.z).length()), -0.3, 0.4)
	_gaze = _gaze.lerp(goal, 1 - exp(-delta * 4.6))
	var nod: float = 0.03 * sin(distance * 2 + _gaze.x)
	model.set_bone_pose_rotation(
		head, Basis.from_euler(Vector3(_gaze.y + nod, _gaze.x, 0)).get_rotation_quaternion()
	)
