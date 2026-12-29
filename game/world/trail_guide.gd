@tool
class_name TrailGuide
extends RefCounted

## Measure distance along the curve using a polyline. Keep all explicit
## turns and subdivide long bends until a chord stays inside the paving.
var routes: Dictionary[int,Line] = {}
var woods: Array[Line] = []
var lanes: Array[Line] = []
var entrances: Dictionary[String,Vector3] = {}
var _network: AStar2D


class Line:
	var trail_name: String
	var points: PackedVector2Array = []
	var steps: PackedFloat32Array = []
	var distance: float = 0
	var shoulder: float = 0
	var forward: Vector2

	func _init(path: EstateTrail, guide: Curve3D, pose: Transform3D) -> void:
		trail_name = path.name
		shoulder = maxf(0.08, path.width * 0.17)
		_append(_point(guide, pose, 0, 0))
		for i: int in range(guide.point_count - 1):
			_trace(guide, pose, i, 0, 1)
		if points.size() > 1:
			forward = (points[1] - points[0]).normalized()

	func _append(at: Vector2) -> void:
		if points.size() > 0:
			var gap: float = at.distance_to(points[-1])
			if gap < 0.001:
				return
			distance += gap
		steps.append(distance)
		points.append(at)

	func _point(guide: Curve3D, pose: Transform3D, index: int, t: float) -> Vector2:
		var at: Vector3 = pose * guide.sample(index, t)
		return Vector2(at.x, at.z)

	func _trace(guide: Curve3D, pose: Transform3D, index: int, low: float, high: float) -> void:
		var a: Vector2 = points[-1]
		var b: Vector2 = _point(guide, pose, index, high)
		if high - low > 0.015625:
			for part: float in [0.25, 0.5, 0.75]:
				var check: Vector2 = _point(guide, pose, index, lerpf(low, high, part))
				var line: Vector2 = Geometry2D.get_closest_point_to_segment(check, a, b)
				if line.distance_to(check) > shoulder:
					var mid: float = (low + high) * 0.5
					_trace(guide, pose, index, low, mid)
					_trace(guide, pose, index, mid, high)
					return
		_append(b)

	## X is distance along the curve, Y is distance from its centreline.
	func nearest(at: Vector2) -> Vector2:
		var best: Vector2 = Vector2(0, INF)
		for i: int in range(1, points.size()):
			var closest: Vector2 = Geometry2D.get_closest_point_to_segment(
				at, points[i - 1], points[i]
			)
			var gap: float = at.distance_to(closest)
			if gap < best.y:
				best = Vector2(steps[i - 1] + points[i - 1].distance_to(closest), gap)
		return best

	func advance(at: Vector2) -> float:
		return (at - points[0]).dot(forward)

	func section(start: float, end: float) -> PackedVector2Array:
		var result: PackedVector2Array = []
		var upward: bool = start < end
		var low: float = minf(start, end)
		var high: float = maxf(start, end)
		for i: int in range(steps.size()):
			if steps[i] > low + 0.12 and steps[i] < high - 0.12:
				result.append(points[i])
		if not upward:
			result.reverse()
		return result


func add(trail: EstateTrail, pose: Transform3D) -> void:
	var entrance: Vector3 = entrances.get(trail.entrance, Vector3.INF)
	var curve: Curve3D = trail.guide_curve(pose, entrance)
	if not curve:
		return
	var line: Line = Line.new(trail, curve, pose)
	if line.points.size() < 2:
		return
	if trail.role in [EstateTrail.Role.WOODLAND, EstateTrail.Role.RING]:
		woods.append(line)
	elif trail.role == EstateTrail.Role.LANE:
		lanes.append(line)
		_network = null
	else:
		routes[trail.role] = line


func _at(
	sites: Dictionary[String,Dictionary], key: String, point: Vector2, reach: float = 0.18
) -> bool:
	if not sites.has(key):
		return false
	var marker: Dictionary = sites[key]
	var x: float = marker.x
	var z: float = marker.z
	return point.distance_to(Vector2(x, z)) < reach


func _join(route: PackedVector2Array, more: PackedVector2Array) -> void:
	for knot: Vector2 in more:
		if route.is_empty() or route[-1].distance_to(knot) > 0.12:
			route.append(knot)


## A small graph for walking along the lanes from one sign to the next.
## Only the ends join nearby roads, so two parallel curves never acquire
## spurious shortcuts. SchoolPaths checks each chosen leg against the
## actual doors, people and obstacles in the edited scene.
func _plan_lanes() -> void:
	_network = AStar2D.new()
	var spans: Array[Vector2i] = []
	for line: Line in lanes:
		var first: int = _network.get_point_count()
		_network.add_point(first, line.points[0])
		for i: int in range(1, line.points.size()):
			var a: Vector2 = line.points[i - 1]
			var b: Vector2 = line.points[i]
			var subdivisions: int = maxi(1, ceili(a.distance_to(b) / 1.8))
			for j: int in range(1, subdivisions + 1):
				var id: int = _network.get_point_count()
				_network.add_point(id, a.lerp(b, float(j) / subdivisions))
				_network.connect_points(id - 1, id)
		spans.append(Vector2i(first, _network.get_point_count() - 1))
	for span: Vector2i in spans:
		for endpoint: int in [span.x, span.y]:
			var at: Vector2 = _network.get_point_position(endpoint)
			for other: Vector2i in spans:
				if other == span:
					continue
				var anchor: int = -1
				var gap: float = 2.64 * 2.64
				for id: int in range(other.x, other.y + 1):
					var d: float = at.distance_squared_to(_network.get_point_position(id))
					if d < gap:
						anchor = id
						gap = d
				if anchor >= 0 and not _network.are_points_connected(endpoint, anchor):
					_network.connect_points(endpoint, anchor)


func _nearby_lanes(
	start: Vector2, goal: Vector2, sites: Dictionary[String,Dictionary]
) -> PackedVector2Array:
	if lanes.is_empty() or start.distance_to(goal) < 6.0:
		return []
	var pin: bool = false
	for site: String in sites:
		if _at(sites, site, goal):
			pin = true
			break
	if not pin:
		return []
	if not _network:
		_plan_lanes()
	var first: int = _network.get_closest_point(start)
	var last: int = _network.get_closest_point(goal)
	var margin: float = 5.2
	var enter: float = _network.get_point_position(first).distance_to(start)
	var exit: float = _network.get_point_position(last).distance_to(goal)
	if enter > margin and not _at(sites, "yard", start, 6.0):
		return []
	if exit > margin and not _at(sites, "yard", goal):
		return []
	var knots: PackedVector2Array = _network.get_point_path(first, last)
	if knots.is_empty():
		return []
	var length: float = enter + exit
	var result: PackedVector2Array = []
	var previous: Vector2 = start
	for i: int in range(knots.size()):
		var at: Vector2 = knots[i]
		if i > 0:
			length += knots[i - 1].distance_to(at)
		if i + 1 < knots.size() and i > 0:
			if at.distance_to(previous) < 0.12:
				continue
			var incoming: Vector2 = previous.direction_to(at)
			if incoming.dot(at.direction_to(knots[i + 1])) > 0.99995:
				continue
		if at.distance_to(previous) > 0.12 and at.distance_to(goal) > 0.12:
			result.append(at)
			previous = at
	# Don't send a child all the way around a loop for a nearby errand.
	return result if length <= start.distance_to(goal) * 1.47 + 3.0 else PackedVector2Array()


func _station(start: Vector2, goal: Vector2) -> PackedVector2Array:
	var road: Line = routes.get(EstateTrail.Role.STATION)
	if not road or road.advance(start) > road.distance * 0.47:
		return []
	var entry: Vector2 = road.nearest(start)
	if road.advance(start) > -1 and entry.y > 14:
		return []
	var origin: float = entry.x if road.advance(start) > -1 else -1.0
	return road.section(origin, road.nearest(goal).x)


func bends(
	start: Vector2, goal: Vector2, sites: Dictionary[String,Dictionary], from_pitch: bool
) -> PackedVector2Array:
	var lane: Line = routes.get(EstateTrail.Role.MEADOW)
	if not lane or start.distance_to(goal) < 1.0:
		return []
	if _at(sites, "station", goal):
		return _station(start, goal)
	var forest: Line = routes.get(EstateTrail.Role.FOREST)
	var pitch: Line = routes.get(EstateTrail.Role.PITCH)
	var to_forest: bool = forest and _at(sites, "forest", goal)
	var to_pitch: bool = pitch and _at(sites, "pitch", goal, 1.51)
	var to_meadow: bool = _at(sites, "meadow", goal)
	var start_along: float = lane.advance(start)
	var end_along: float = lane.advance(goal)
	var returning: bool = end_along < 0 and start_along > 11
	if not (to_pitch or to_meadow or to_forest or returning):
		# Use the main arch on a long trip to a more distant map pin.
		if start_along < 11 and end_along > lane.distance * 0.58 and lane.points.size() > 2:
			return PackedVector2Array([lane.points[2]])
		return _nearby_lanes(start, goal, sites)
	var course: PackedVector2Array = []
	var here: Vector2 = lane.nearest(start)
	var begin: float = here.x if start_along > -0.5 else -1.0
	var at_woods: bool = forest and forest.nearest(start).y < 4.0 and forest.nearest(start).x > 2
	if from_pitch and pitch:
		if to_pitch:
			return []
		_join(course, pitch.section(pitch.distance + 0.5, -1))
		begin = lane.nearest(pitch.points[0]).x
	elif at_woods:
		if to_forest:
			return []
		_join(course, forest.section(forest.nearest(start).x, -1))
		begin = lane.nearest(forest.points[0]).x
	elif start_along > 11 and here.y > 7:
		return []
	var exit: Line = forest if to_forest else pitch if to_pitch else null
	var end: float = lane.distance if to_meadow else -1.0
	if exit:
		end = lane.nearest(exit.points[0]).x
	_join(course, lane.section(begin, end))
	if exit:
		_join(course, exit.section(-1, exit.nearest(goal).x))
	return course
