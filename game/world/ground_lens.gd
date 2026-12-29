class_name GroundLens
extends RefCounted

## A moving third-person boom. The hard limit is a swept segment. The
## predicted turns below let the lens retract before reaching a post.
const SKIN: float = 0.045
const FORECAST: float = 0.32
const RADIAL_SPEED: float = 18.0
const MAX_SPEED: float = 24.0

var _arm: float = 1.0
var _ready: bool = false
var _previous: Vector3
var _last_pivot: Vector3
var _last_yaw: float
var _last_pitch: float
var _heading: float
var _nearby: Array[SchoolDoor] = []
var _paths: SchoolPaths
var _layout: SceneLayout
var _mask: int = 0
var _country: bool = false


## A turning flight carries the camera together with its passenger.
func turn(centre: Vector2, angle: float) -> void:
	if not _ready:
		return
	var axis: Vector3 = Vector3(centre.x, 0, centre.y)
	_previous = axis + (_previous - axis).rotated(Vector3.UP, angle)
	_last_pivot = axis + (_last_pivot - axis).rotated(Vector3.UP, angle)
	_last_yaw += angle
	_heading += angle


func _inside_door(at: Vector3) -> bool:
	for door: SchoolDoor in _nearby:
		if door.blocks(at):
			return true
	return false


func _surface(at: Vector3) -> bool:
	if _country:
		return _paths.lens_blocked(at, _mask)
	return _paths.surface_blocks_eye(at, _mask)


func _solid(first: Vector3, last: Vector3, extra: float = SKIN) -> float:
	return _layout.first_hit(first, last, SceneLayout.LENS, _mask, extra)


func _limit(pivot: Vector3, eye: Vector3) -> float:
	var span: float = pivot.distance_to(eye)
	var hit: float = _solid(pivot, eye)
	var amount: float = maxf(0, hit - 0.017 / maxf(span, 0.01)) if hit != INF else 1.0
	var steps: int = maxi(
		1, ceili(amount * span / (0.14 if _country or not _nearby.is_empty() else 0.235))
	)
	for i: int in range(1, steps + 1):
		var fraction: float = amount * i / steps
		var point: Vector3 = pivot.lerp(eye, fraction)
		if _surface(point) or _inside_door(point):
			var before: float = amount * (i - 1) / steps
			for refine: int in range(3):
				var mid: float = (before + fraction) * 0.5
				var sample: Vector3 = pivot.lerp(eye, mid)
				if _surface(sample) or _inside_door(sample):
					fraction = mid
				else:
					before = mid
			return before
	return amount


func _approach(pivot: Vector3, eye: Vector3, yaw: float, delta: float, hard: float) -> float:
	if not _ready:
		_arm = hard
		return hard
	var velocity: Vector3 = (pivot - _last_pivot) / delta
	var spin: float = clampf(angle_difference(_last_yaw, yaw) / delta, -5.7, 5.7)
	var boom: Vector3 = eye - pivot
	var length: float = maxf(0.5, boom.length())
	var target: float = hard
	if velocity.length_squared() > 0.01 or absf(spin) > 0.04:
		for i: int in range(1, 7):
			var advance: float = FORECAST * i / 6.0
			var from: Vector3 = pivot + velocity * advance
			var to: Vector3 = from + boom.rotated(Vector3.UP, spin * advance)
			var contact: float = _solid(from, to, SKIN + 0.095)
			if contact > 0.001 and contact < 1:
				target = minf(target, contact + advance * 6.35 / length)
	if target < _arm:
		_arm = move_toward(_arm, target, RADIAL_SPEED * delta / length)
	else:
		var extension: float = lerpf(_arm, target, 1 - exp(-delta * 6.8))
		_arm = move_toward(_arm, extension, 8.9 * delta / length)
	_arm = minf(_arm, hard)
	return _arm


func _clear(pivot: Vector3, eye: Vector3) -> bool:
	if _solid(pivot, eye, 0.012) != INF or _surface(eye) or _inside_door(eye):
		return false
	if not _nearby.is_empty():
		var count: int = ceili(pivot.distance_to(eye) / 0.17)
		for i: int in range(1, count):
			if _inside_door(pivot.lerp(eye, float(i) / count)):
				return false
	return true


func _raised(pivot: Vector3, eye: Vector3, height: float) -> Vector3:
	var target: Vector3 = eye
	var floor_piece: SceneLayout.Shape = _paths.surface(SchoolPaths.flat(eye), _mask)
	if floor_piece:
		var surface: float = floor_piece.level(SchoolPaths.flat(eye))
		height = minf(height, surface + floor_piece.headroom - 0.047)
	target.y = height
	if _clear(pivot, target):
		return target
	# Lift along a wall only as far as the lintel or ceiling allows.
	var low: float = 0.0
	var high: float = 1.0
	for i: int in range(6):
		var mid: float = (low + high) * 0.5
		if _clear(pivot, eye.lerp(target, mid)):
			low = mid
		else:
			high = mid
	return eye.lerp(target, low)


func _safe_step(pivot: Vector3, candidate: Vector3) -> bool:
	return (
		pivot.distance_squared_to(candidate) > 0.84
		and _solid(_previous, candidate, 0) == INF
		and _clear(pivot, candidate)
	)


func _slide(pivot: Vector3, eye: Vector3, delta: float) -> Vector3:
	if not _ready:
		return eye
	var step: float = MAX_SPEED * delta
	# Keep the follow speed relative to the moving hero, with a tighter
	# turning circle in a narrow passage than on open ground.
	var same_offset: Vector3 = _previous + (pivot - _last_pivot)
	var pace: float = clampf(pivot.distance_to(same_offset) * 3.95, 4.5, 20)
	# Retraction must keep up with the forecast, even when the arm is
	# already short. A slower slide can strand the camera on the far
	# side of a post during a tight turn on a gallery.
	if pivot.distance_squared_to(eye) < pivot.distance_squared_to(same_offset):
		pace = maxf(pace, RADIAL_SPEED)
	step = minf(step, pivot.distance_to(_last_pivot) + pace * delta)
	var desired: Vector3 = _previous.move_toward(same_offset.move_toward(eye, pace * delta), step)
	if _safe_step(pivot, desired):
		return desired
	# Find the nearest clear tangent when a pillar interrupts an orbit.
	var shoulder: Vector3 = _last_pivot + Vector3.UP * minf(1.12, maxf(0.94, eye.y - pivot.y))
	var retreat: Vector3 = _previous.move_toward(shoulder, step)
	var best: Vector3 = Vector3.INF
	var score: float = INF
	var travel: Vector3 = desired - _previous
	var inward: Vector3 = (pivot - _previous).normalized()
	var along: Vector3 = Vector3.UP.cross(inward).normalized()
	var options: PackedVector3Array = [
		_previous.lerp(desired, 0.5),
		_previous.lerp(retreat, 0.55),
		retreat,
		_previous.move_toward(_last_pivot, step)
	]
	for side: float in [-1, 1]:
		var move: Vector3 = along * side
		options.append(_previous + (inward * 0.86 + move * 0.51) * step)
		options.append(_previous + (inward * 0.52 + move * 0.85) * step)
		options.append(_previous + (travel + move * step).limit_length(step))
	for choice: Vector3 in options:
		var cost: float = (
			choice.distance_squared_to(desired) + 0.15 * choice.distance_squared_to(eye)
		)
		if cost < score and _safe_step(pivot, choice):
			score = cost
			best = choice
	if best.is_finite():
		return best
	for i: int in range(1, 13):
		var nearer: Vector3 = retreat.lerp(shoulder, float(i) / 12.0)
		if _safe_step(pivot, nearer):
			return nearer
	return eye


func follow(
	walker: Traveller,
	pivot: Vector3,
	desired: Vector3,
	reach: float,
	delta: float,
	room: float = 0,
	side: float = 0
) -> void:
	var lens: Camera3D = walker.camera
	if delta <= 0 or _paths != walker.paths or _last_pivot.distance_squared_to(pivot) > 2.25:
		_ready = false
	_paths = walker.paths
	_layout = _paths.layout_at(walker.point)
	_country = _paths is CountryPaths
	_mask = walker.secret_mask
	_nearby.clear()
	for door: SchoolDoor in walker.doors:
		if door.amount < 0.91 and door.global_position.distance_squared_to(pivot) < 196:
			_nearby.append(door)
	var hard: float = _limit(pivot, desired)
	var arm: float = _approach(pivot, desired, walker.yaw, delta, hard)
	var eye: Vector3 = pivot.lerp(desired, arm)
	# A short boom is normal for a cat. Only a wall makes the view a close one.
	var scale_now: float = walker.hero.guise.closeness
	var close: float = 1 - smoothstep(1.0, 4.78, arm * reach / scale_now)
	var indoors: bool = walker.area & SchoolPaths.INSIDE != 0 or _country
	var rise: float = lerpf(0.95, 1.55, room) if indoors else 1.55
	rise = lerpf(rise, 0.49, side) * scale_now
	var raised: float = maxf(walker.floor_y + 0.63, eye.y) + rise * close
	if room > 0:
		var ceiling: float = lerpf(3.24, 2.55, smoothstep(0.55, 0.86, arm))
		raised = lerpf(raised, minf(raised, walker.floor_y + ceiling), room)
	if indoors:
		raised = minf(raised, _paths.height(SchoolPaths.flat(eye), _mask) + 4.02)
	var lift: float = 0
	if walker.jetty and raised < 2.67:
		var gap: float = SchoolPaths.flat(eye).distance_to(
			SchoolPaths.flat(walker.jetty.global_position)
		)
		lift = (1 - smoothstep(1.45, 3.8, gap)) * (2.67 - raised)
		raised += lift
	if not is_equal_approx(raised, eye.y):
		eye = _raised(pivot, eye, raised)
	eye = _slide(pivot, eye, delta)
	var span: float = maxf(0.22, SchoolPaths.flat(eye).distance_to(walker.point))
	# Clamping the eye to the interior wall is not a zoom gesture. Keep
	# the line of sight steady when the hero passes through the doorway.
	close = lerpf(1.0 - smoothstep(1.0, 4.78, span / scale_now), close, room)
	var down: float = -atan2(eye.y - pivot.y + 0.46 * scale_now + walker.swimming * 0.06, span)
	if indoors:
		var headroom: float = atan(0.36 * tan(deg_to_rad(walker.field_of_view()) * 0.5))
		down = lerpf(down, -atan2(eye.y - pivot.y, span) + headroom, close * (1.0 - room))
	var horizon: float = (
		walker.tilt * 0.62 - atan2(lift + 0.31 * walker.swimming, reach * cos(walker.tilt))
	)
	var tilt: float = lerpf(horizon, down, maxf(close, room * 0.62))
	tilt = lerpf(tilt, walker.tilt * 0.78 - 0.12, side)
	var heading: float = walker.yaw
	var field: float = walker.field_of_view()
	if span > 0.27:
		var before: Vector3 = desired - pivot
		var after: Vector3 = eye - pivot
		heading += angle_difference(atan2(before.x, before.z), atan2(after.x, after.z))
	if _ready:
		heading = rotate_toward(_heading, heading, delta * 5.6)
		# A narrow half-screen can lose the head during a detour around
		# a pillar. Keep the final bearing within the horizontal aperture.
		var aspect: float = lens.get_viewport().get_visible_rect().size.aspect()
		var aperture: float = atan(tan(deg_to_rad(field) * 0.5) * aspect)
		if span > absf(eye.y - pivot.y) * 0.75:
			var bearing: float = atan2(eye.x - pivot.x, eye.z - pivot.z)
			var error: float = angle_difference(heading, bearing)
			var margin: float = aperture * 0.86
			heading += error - clampf(error, -margin, margin)
	# Keep the focus inside the vertical field when a ceiling leaves only
	# a short overhead view. At steep pitch the horizontal yaw is secondary.
	var forward: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, heading)
	var sight: Vector3 = pivot - eye
	var aim: float = atan2(sight.y, maxf(0.0, forward.dot(sight)))
	var framing: float = deg_to_rad(field) * 0.39
	var preferred: float = framing * 0.46
	tilt = clampf(tilt, aim - preferred, aim + preferred)
	if _ready:
		tilt = move_toward(_last_pitch, tilt, delta * 5.25)
		tilt = clampf(tilt, aim - framing, aim + framing)
	lens.position = eye
	lens.fov = field
	lens.rotation = Vector3(tilt - walker.view_drop, heading, 0)
	_previous = eye
	_last_pivot = pivot
	_last_yaw = walker.yaw
	_last_pitch = tilt
	_heading = heading
	_ready = true
