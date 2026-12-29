class_name RouteBook
extends RefCounted

## Long walks are divided at doors. The section between two doors is found
## once and walked in both directions by everybody. New sections are looked
## up one at a time, so a school bell never costs more than one search.
const LIMIT: int = 720
## A search near the far bridge may take a few milliseconds on a phone.
const PHONE_PAUSE: int = 3

## Cells of a residence examined in one step.
const SURVEY: int = 120

var paths: SchoolPaths
var searches: int = 0
var failures: Array[String] = []
var _legs: Dictionary[Vector4i, PackedVector2Array] = {}
var _queue: Array[Journey] = []
var _rest: int = 0
var _departures: int = 0
var _annexes: Dictionary[int, Annex] = {}


## A complete walk. Every point keeps the access that its floor needs, and
## whether it lies behind the secret entrance of a house.
class Journey:
	var points: PackedVector2Array = []
	var masks: PackedInt32Array = []
	var secret: PackedByteArray = []
	var start: Vector2
	var urgent: bool = false
	var ready: bool = false
	var failed: bool = false
	var dropped: bool = false
	var length: float = 0
	var _parts: Array[Part] = []

	func section(from: Vector2, to: Vector2, mask: int, private: bool) -> void:
		var part: Part = Part.new()
		part.from = from
		part.to = to
		part.mask = mask
		part.private = private
		_parts.append(part)


class Part:
	var from: Vector2
	var to: Vector2
	var mask: int
	var private: bool
	var found: PackedVector2Array


## The rooms behind a secret entrance. Opening them in the network of the
## whole country for every pupil would touch thousands of cells each time.
class Annex:
	const STEP: float = 0.5
	var grid: AStarGrid2D = AStarGrid2D.new()
	var mask: int
	var cursor: int = 0

	func _init(venue: PupilPlaces.Venue, access: int, landing: Vector2) -> void:
		mask = access
		var area: Rect2 = Rect2(landing, Vector2.ZERO)
		for spot: PupilPlaces.Spot in venue.spots:
			area = area.expand(spot.access)
		for door: Vector2 in venue.doors:
			area = area.expand(door)
		area = area.grow(1.5)
		var corner: Vector2i = Vector2i((area.position / STEP).floor())
		grid.region = Rect2i(corner, Vector2i((area.size / STEP).ceil()) + Vector2i.ONE)
		grid.cell_size = Vector2.ONE * STEP
		grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
		grid.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
		grid.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
		grid.update()

	func ready() -> bool:
		return cursor >= grid.region.get_area()

	func survey(paths: SchoolPaths, count: int) -> void:
		var last: int = mini(cursor + count, grid.region.get_area())
		while cursor < last:
			var cell: Vector2i = (
				grid.region.position
				+ Vector2i(cursor % grid.region.size.x, cursor / grid.region.size.x)
			)
			grid.set_point_solid(cell, not paths.can_step(Vector2(cell) * STEP, mask))
			cursor += 1

	func nearest(paths: SchoolPaths, point: Vector2) -> Vector2i:
		var centre: Vector2i = Vector2i((point / STEP).round())
		var best: float = INF
		var found: Vector2i = Vector2i.MAX
		for y: int in range(-3, 4):
			for x: int in range(-3, 4):
				var cell: Vector2i = centre + Vector2i(x, y)
				if not grid.region.has_point(cell) or grid.is_point_solid(cell):
					continue
				var gap: float = point.distance_squared_to(Vector2(cell) * STEP)
				if gap < best and paths.clear_segment(point, Vector2(cell) * STEP, mask):
					best = gap
					found = cell
		return found

	func route(paths: SchoolPaths, from: Vector2, to: Vector2) -> PackedVector2Array:
		if paths.clear_segment(from, to, mask):
			return PackedVector2Array([to])
		var first: Vector2i = nearest(paths, from)
		var last: Vector2i = nearest(paths, to)
		if first == Vector2i.MAX or last == Vector2i.MAX:
			return PackedVector2Array()
		return paths.straighten(from, grid.get_point_path(first, last), to, mask)


func _init(terrain: SchoolPaths) -> void:
	paths = terrain


func request(
	entry: PupilRoster.Entry,
	from: Vector2,
	home: PupilPlaces.Spot,
	to: PupilPlaces.Spot,
	urgent: bool = true
) -> Journey:
	var journey: Journey = Journey.new()
	journey.start = from
	journey.urgent = urgent
	_divide(journey, entry, from, home, to)
	if urgent:
		var place: int = 0
		while place < _queue.size() and _queue[place].urgent:
			place += 1
		_queue.insert(place, journey)
	else:
		_queue.append(journey)
	return journey


func hurry(journey: Journey) -> void:
	if journey.dropped:
		again(journey)
	if journey.ready or journey.urgent:
		return
	journey.urgent = true
	_queue.erase(journey)
	_queue.push_front(journey)


## Yesterday's plans are over. Walks under way ask for their route again.
func forget() -> void:
	for journey: Journey in _queue:
		journey.dropped = true
	_queue.clear()


func again(journey: Journey) -> void:
	journey.dropped = false
	journey.urgent = true
	_queue.push_front(journey)


func _divide(
	journey: Journey,
	entry: PupilRoster.Entry,
	from: Vector2,
	home: PupilPlaces.Spot,
	to: PupilPlaces.Spot
) -> void:
	var here: Vector2 = from
	var goal: Vector2 = to.access
	var inside: int = home.mask(entry)
	var target: int = to.mask(entry)
	if home.venue == to.venue and inside == target:
		journey.section(here, goal, inside, inside != 0)
		return
	if inside & SchoolPaths.UPSTAIRS:
		var turn: Vector2 = _landing(entry.house)
		journey.section(here, turn, inside, true)
		here = turn
		inside = entry.mask
	if home.venue == to.venue:
		var turn: Vector2 = _landing(entry.house)
		if target & SchoolPaths.UPSTAIRS:
			journey.section(here, turn, entry.mask, true)
			here = turn
		journey.section(here, goal, target, true)
		return
	var exit: Vector2 = _door(home.venue, here, goal)
	if exit != Vector2.INF:
		journey.section(here, exit, inside, inside != 0)
		here = exit
		for point: Vector2 in home.venue.approach:
			journey.section(here, point, 0, false)
			here = point
	var entrance: Vector2 = _door(to.venue, goal, here)
	if entrance != Vector2.INF:
		for i: int in range(to.venue.approach.size() - 1, -1, -1):
			journey.section(here, to.venue.approach[i], 0, false)
			here = to.venue.approach[i]
		journey.section(here, entrance, 0, false)
		here = entrance
	if target & SchoolPaths.UPSTAIRS:
		var turn: Vector2 = _landing(entry.house)
		journey.section(here, turn, entry.mask, true)
		here = turn
	journey.section(here, goal, target, target != 0)


func _landing(house: int) -> Vector2:
	var key: String = School.HOUSES[house] + "_ramp"
	return SchoolPaths.flat(School.point(paths.waypoints[key]))


func _door(venue: PupilPlaces.Venue, near: Vector2, far: Vector2) -> Vector2:
	var best: Vector2 = Vector2.INF
	var shortest: float = INF
	for door: Vector2 in venue.doors:
		var length: float = near.distance_to(door) + door.distance_to(far)
		if length < shortest:
			shortest = length
			best = door
	return best


static func _key(from: Vector2, to: Vector2) -> Vector4i:
	var a: Vector2i = Vector2i((from * 8.0).round())
	var b: Vector2i = Vector2i((to * 8.0).round())
	return Vector4i(a.x, a.y, b.x, b.y)


func _known(part: Part) -> bool:
	if part.from.distance_squared_to(part.to) < 0.0004:
		part.found = [part.to]
		return true
	var key: Vector4i = _key(part.from, part.to)
	if _legs.has(key):
		part.found = _legs[key]
		return true
	var back: Vector4i = Vector4i(key.z, key.w, key.x, key.y)
	if not _legs.has(back):
		return false
	var route: PackedVector2Array = _legs[back].duplicate()
	route.reverse()
	route.remove_at(0)
	route.append(part.to)
	part.found = route
	return true


func _survey(mask: int) -> bool:
	if not _annexes.has(mask):
		for house: int in range(School.HOUSES.size()):
			if mask & (4 << house):
				_annexes[mask] = Annex.new(paths.pupils.lounge(house), mask, _landing(house))
	var annex: Annex = _annexes[mask]
	annex.survey(paths, SURVEY)
	return annex.ready()


func _search(part: Part) -> void:
	searches += 1
	var route: PackedVector2Array
	if part.mask:
		route = _annexes[part.mask].route(paths, part.from, part.to)
	else:
		route = paths.route(part.from, part.to)
	if route.is_empty():
		failures.append("%s to %s, %d" % [part.from, part.to, part.mask])
	elif _legs.size() < LIMIT:
		_legs[_key(part.from, part.to)] = route
	part.found = route


## Returns after a single new search. Known sections cost nothing.
func advance() -> void:
	_departures = 1 if PhoneGraphics.enabled else 2
	_rest = maxi(0, _rest - 1)
	while not _queue.is_empty():
		var journey: Journey = _queue[0]
		for part: Part in journey._parts:
			if not part.found.is_empty() or _known(part):
				continue
			if _rest > 0 or (part.mask and not _survey(part.mask)):
				return
			_search(part)
			_rest = PHONE_PAUSE if PhoneGraphics.enabled or not journey.urgent else 1
			if part.found.is_empty():
				journey.failed = true
				break
		if not journey.failed:
			_join(journey)
		journey.ready = true
		_queue.pop_front()


## Tests and a clock that jumps forward cannot wait for the queue.
func finish(journey: Journey) -> void:
	while not journey.ready:
		_rest = 0
		hurry(journey)
		advance()


func _join(journey: Journey) -> void:
	var here: Vector2 = journey.start
	for part: Part in journey._parts:
		for point: Vector2 in part.found:
			var stride: float = here.distance_to(point)
			if stride < 0.01:
				continue
			journey.points.append(point)
			journey.masks.append(part.mask)
			journey.secret.append(1 if part.private else 0)
			journey.length += stride
			here = point
	journey._parts.clear()


## After a bell everybody leaves at once. A few people start in every step,
## because the lane of a long walk is measured against all of its walls.
func may_depart() -> bool:
	_departures -= 1
	return _departures >= 0


## People keep to the right and friends walk next to each other. The shifted
## line is tested against the same walls and falls back to the middle.
func lane(journey: Journey, offset: float) -> PackedVector2Array:
	var source: PackedVector2Array = journey.points
	if source.size() < 2 or absf(offset) < 0.02:
		return source
	var result: PackedVector2Array = []
	var before: Vector2 = journey.start
	var here: Vector2 = journey.start
	for i: int in range(source.size()):
		var point: Vector2 = source[i]
		var mask: int = journey.masks[i]
		var chosen: Vector2 = point
		if i < source.size() - 1 and mask == journey.masks[i + 1]:
			var way: Vector2 = (
				before.direction_to(point) + point.direction_to(source[i + 1])
			)
			var side: Vector2 = way.normalized().orthogonal() * -offset
			for share: float in [1.0, 0.5]:
				var shifted: Vector2 = point + side * share
				if (
					paths.can_step(shifted, mask)
					and paths.clear_segment(here, shifted, mask)
					and paths.clear_segment(shifted, source[i + 1], mask)
				):
					chosen = shifted
					break
		if chosen == point and here != before and not paths.clear_segment(here, point, mask):
			return source
		result.append(chosen)
		before = point
		here = chosen
	return result
