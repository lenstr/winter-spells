class_name Stroll
extends RefCounted

## A moving student follows a reversible sequence of authored stops. Route
## corners are geometry only. Pausing mid-leg never moves the destination.
var plan: Outing
var paths: SchoolPaths
var chain: Array[WalkStop] = []
var walker: SchoolActor
var feet: Footwork = Footwork.new()
var point: Vector2
var speed: float = 0
var heading: float = 0
var index: int = 0
var attentive: bool = false
var skating: bool = false
var at_night: bool = false
var greeting: float = 0
var missed: int = 0
var _leg: PackedVector2Array = []
var _step: int = 1
var _wait: float = 0
var _at_station: float = 0
var _cache: Dictionary[Vector2i,PackedVector2Array] = {}
var _offset: Vector2
var _side: Vector2
var _evening: int = -1
var _salute: float = 7
var _attention: float = 0
var _failed_for: float = 0
var _span_goal: Vector2 = Vector2.INF
var _span_start: Vector2
var _travelled: float = 0


func _init(schedule: Outing, terrain: SchoolPaths, actor: SchoolActor) -> void:
	plan = schedule
	paths = terrain
	walker = actor
	_prepare(false, false)


func _at(i: int) -> Vector2:
	return SchoolPaths.flat(chain[i].global_position)


func _prepare(winter: bool, resume: bool) -> void:
	skating = winter and plan.seasonal_route
	chain = plan.stops(skating)
	if chain.is_empty():
		return
	_leg.clear()
	_span_goal = Vector2.INF
	_cache.clear()
	_evening = -1
	index = 0
	_step = 1
	for i: int in range(chain.size()):
		if chain[i].evening:
			_evening = i
	if resume:
		# Walk from the shore to the ice when the season changes.
		var gap: float = INF
		for i: int in range(chain.size()):
			if point.distance_squared_to(_at(i)) < gap:
				index = i
				gap = point.distance_squared_to(_at(i))
		_leg = paths.route(point, _at(index))
		if not _leg.is_empty():
			_at_station = 0
			return
	point = _at(0)
	index = 0
	heading = chain[0].global_rotation.y
	_wait = chain[0].wait_seconds
	_at_station = 0
	_offset = Vector2.ZERO


func on_duty() -> bool:
	return at_night and index == _evening and _leg.is_empty()


func line() -> String:
	if chain.is_empty():
		return ""
	if on_duty() and chain[index].evening_line:
		return chain[index].evening_line
	return chain[index].line


func _start_leg(next: int) -> void:
	var pair: Vector2i = Vector2i(index, next)
	var previous: Vector2 = point
	var anchor: Vector2 = _at(index)
	if point.distance_squared_to(anchor) < 0.00001 and _cache.has(pair):
		_leg = _cache[pair].duplicate()
	else:
		var goal: Vector2 = _at(next)
		_leg = paths.route(previous, goal)
		if _leg.is_empty():
			missed += 1
			_failed_for = 2.0
			return
		if point.distance_squared_to(anchor) < 0.00001:
			_cache[pair] = _leg.duplicate()
	index = next
	_at_station = 0


func _choose_next() -> void:
	if chain.size() < 2:
		return
	if at_night and _evening >= 0:
		if index != _evening:
			_start_leg(_evening)
		return
	if index == 0:
		_step = 1
	elif index == chain.size() - 1:
		_step = -1
	_start_leg(index + _step)


func _travel(delta: float, doors: Array[SchoolDoor]) -> void:
	if attentive:
		speed = 0
		return
	if _failed_for > 0:
		_failed_for -= delta
		return
	if _leg.is_empty():
		_at_station += delta
		_wait = maxf(0, _wait - delta)
		if _wait > 0:
			return
		_choose_next()
		if _leg.is_empty():
			return
	var turn: Vector2 = _leg[0] - point
	var gap: float = turn.length()
	var easing: float = 0.2 + 0.8 * smoothstep(0, 1.15, gap) if _leg.size() == 1 else 1.0
	var pace: float = plan.speed * (1.65 if skating else 1.0)
	speed = lerpf(speed, pace * easing, 1 - exp(-delta * 5.0))
	if gap > 0.001:
		heading = atan2(-turn.x, -turn.y)
	# Repeated float32 additions drift sideways by centimetres on the far
	# bridge. Accumulate distance in double precision along the whole chord.
	if _span_goal != _leg[0]:
		_span_start = point
		_span_goal = _leg[0]
		_travelled = 0
	var distance: float = _travelled + speed * delta
	var next: Vector2 = _span_start.move_toward(_span_goal, distance)
	if not doors.is_empty():
		var landing: Vector3 = paths.ground(next)
		for door: SchoolDoor in doors:
			if door.blocks(landing):
				speed = 0
				return
	_travelled = distance
	point = next
	if point.distance_squared_to(_leg[0]) < 0.000001:
		_span_goal = Vector2.INF
		_leg.remove_at(0)
		if _leg.is_empty():
			_wait = chain[index].wait_seconds
			speed = 0
			if not chain[index].keep_direction:
				heading = chain[index].global_rotation.y


func _yield_space(hero: Vector2, delta: float, passing: bool) -> void:
	var desired: Vector2 = Vector2.ZERO
	if passing:
		var gap: float = point.distance_to(hero)
		var distance: float = 1.04 * (1 - smoothstep(0.42, 1.45, gap))
		if _side == Vector2.ZERO:
			_side = point.direction_to(hero).orthogonal()
			if _side == Vector2.ZERO:
				_side = Vector2.RIGHT
		for direction: Vector2 in [_side, -_side]:
			var test: Vector2 = point + direction * distance
			if (
				paths.clear_segment(point, test)
				and absf(paths.height(test) - paths.height(point)) < 0.42
			):
				_side = direction
				desired = direction * distance
				break
	else:
		_side = Vector2.ZERO
	_offset = _offset.lerp(desired, 1 - exp(-delta * 13))
	if not _offset.is_zero_approx() and not paths.can_step(point + _offset):
		_offset = Vector2.ZERO


func advance(
	delta: float,
	hero: Vector3,
	winter: bool,
	clock: float,
	allow_greeting: bool,
	doors: Array[SchoolDoor]
) -> void:
	if plan.seasonal_route and skating != winter:
		_prepare(winter, true)
	if chain.is_empty():
		walker.hide()
		return
	var evening: bool = clock >= plan.curfew
	if evening != at_night:
		at_night = evening
		if at_night and _evening >= 0:
			if index != _evening:
				_start_leg(_evening)
			_wait = minf(_wait, 0.2)
		elif not at_night:
			_wait = minf(_wait, 0.4)
	var near: Vector2 = SchoolPaths.flat(hero)
	var gap: float = point.distance_to(near)
	var close: bool = gap < 4.5 and absf(paths.height(point) - hero.y) < 1.25
	if not close:
		greeting = 0
	var react: bool = close and allow_greeting and gap < (3.75 if attentive else 3.15)
	if react:
		greeting += delta
	_salute += delta
	if react and not attentive and _salute > 6.0 and greeting < 6:
		_salute = 0
	attentive = react and greeting < 6.0
	_attention = lerpf(_attention, 1.0 if attentive else 0.0, 1 - exp(-delta * 4.2))
	_travel(delta, doors)
	if gap < 1.45 or _offset.length_squared() > 0.00001:
		_yield_space(near, delta, close and gap < 1.45)
	var place: Vector3 = paths.ground(point + _offset)
	for door: SchoolDoor in doors:
		door.approach(place)
	var depth: float = 0.0 if winter else paths.immersion(point + _offset)
	walker.swimming = lerpf(walker.swimming, depth, 1 - exp(-delta * 12))
	walker.position = place - Vector3.UP * walker.swimming * walker.scale.y * 0.79
	walker.visible = gap < (35 if PhoneGraphics.enabled else 86)
	if not walker.visible:
		return
	var toward: float = atan2(place.x - hero.x, place.z - hero.z) if attentive else heading
	walker.rotation.y = lerp_angle(
		walker.rotation.y, toward, 1 - exp(-delta * (3.1 if attentive else 6.7))
	)
	walker.pace = lerpf(walker.pace, minf(1, speed / (1.49 * walker.scale.y)), 1 - exp(-delta * 10))
	walker.glide = lerpf(walker.glide, 1.0 if skating and speed > 0.1 else 0.0, 1 - exp(-delta * 6))
	walker.target = hero + Vector3.UP * 1.41 if attentive else Vector3.INF
	walker.greet = smoothstep(0, 0.37, _salute) * (1 - smoothstep(1.18, 1.78, _salute))
	walker.gesture = chain[index].gesture if chain[index].gesture != "default" else plan.gesture
	var rest: float = minf(_at_station, _wait)
	if on_duty():
		rest = _at_station
		if chain[index].evening_gesture != "default":
			walker.gesture = chain[index].evening_gesture
		# Vary the length of the resting task. An evening lookout will
		# put a hand to the brow and then lower it between observations.
		var cycle: float = fposmod(_at_station + walker.offset, 6.3)
		rest = minf(0.8, rest) * smoothstep(0, 0.9, cycle) * (1 - smoothstep(3.3, 4.6, cycle))
	walker.resting = smoothstep(0, 0.8, rest) * (1 - _attention)
	walker.animate(delta)
	if gap < (10 if PhoneGraphics.enabled else 26) and walker.is_inside_tree():
		feet.apply(walker, paths, 0, delta)
