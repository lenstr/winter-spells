class_name CountryPaths
extends SchoolPaths

## The compass can cross multiple local grids. Only town squares require a
## full A* grid. Between the gates we follow the road mesh, with a small
## on-demand search if the traveller starts in a meadow or behind a cottage.
const FEET: Array[Vector2] = [Vector2.LEFT, Vector2.RIGHT, Vector2.UP, Vector2.DOWN]
var school: SchoolPaths
var terrain: CountryTerrain
var road: CountryRoad
var streets: Dictionary[int,SchoolPaths] = {}
var _last_x: float = -INF
var _span: CountryRoad.Span
var _center: Vector3


func _init(campus: Campus, valley: SchoolPaths) -> void:
	super(null, null, campus, SchoolPaths.STEP)
	school = valley
	terrain = CountryTerrain.new(campus, valley)
	road = CountryRoad.new(campus, waypoints)
	pitch = school.pitch
	spawns = school.spawns
	spawn_yaw = school.spawn_yaw
	# A route may cross the valley boundary while the traveller is still
	# on a castle bridge. Preserve the local destinations and floor keys.
	waypoints.merge(school.waypoints)
	destinations.merge(school.destinations)


func town_paths(number: int) -> SchoolPaths:
	if not streets.has(number):
		var town: Campus = TownVisit.STOPS[number].instantiate() as Campus
		streets[number] = SchoolPaths.new(null, null, town, SchoolPaths.STEP)
		town.free()
	return streets[number]


func _local(part: int) -> SchoolPaths:
	if part == 0:
		return school
	if part == 2 or part == 4:
		return town_paths(0 if part == 2 else 1)
	return null


func align_stride(at: Vector2, height_now: float, motion: Vector2, delta: float) -> Vector2:
	var paths: SchoolPaths = _local(road.region(at))
	if paths:
		return paths.align_stride(at, height_now, motion, delta)
	return super.align_stride(at, height_now, motion, delta)


func align_eye(eye: Vector3, from: Vector3, yaw: float) -> Vector3:
	var paths: SchoolPaths = _local(road.region(SchoolPaths.flat(from)))
	return paths.align_eye(eye, from, yaw) if paths else super.align_eye(eye, from, yaw)


func snowy(at: Vector2, mask: int = 0) -> bool:
	var paths: SchoolPaths = _local(road.region(at))
	if paths:
		return paths.snowy(at, mask)
	_sample(at.x)
	if _span and _span.bridge and absf(at.y - _center.z) < _span.width:
		return false
	return super.snowy(at, mask)


func _sample(x: float) -> void:
	if x == _last_x:
		return
	_last_x = x
	_span = road.span_at(x)
	_center = _span.sample(x) if _span else Vector3.INF


func terrain_height(at: Vector2) -> float:
	_sample(at.x)
	if _span and absf(_center.z - at.y) <= _span.width:
		return _center.y
	var tile: SceneLayout.Shape = layout.floor_at(at)
	var ground_y: float = terrain.ground(at)
	if tile:
		return maxf(ground_y, tile.level(at))
	return ground_y + 0.04


func height(at: Vector2, secret_mask: int = 0) -> float:
	var space: SchoolPaths = _local(road.region(at))
	if space:
		return space.height(at, secret_mask)
	# A swimmer's feet are lowered from the surface by Traveller.walk().
	return maxf(terrain_height(at), terrain.river_height(at))


func immersion(at: Vector2) -> float:
	var region: int = road.region(at)
	if region == 0:
		return school.immersion(at)
	if region % 2 == 0:
		return 0
	var water: float = terrain.river_height(at)
	if not is_finite(water):
		return 0
	# terrain_height includes bridges. Their planks remain dry.
	return smoothstep(0.0, 0.94, water - terrain_height(at))


func name_at(at: Vector2, secret_mask: int = 0) -> String:
	var space: SchoolPaths = _local(road.region(at))
	if space:
		return space.name_at(at, secret_mask)
	if immersion(at) > 0.1:
		return "Река у ферм"
	var floor_here: SceneLayout.Shape = layout.floor_at(at)
	if floor_here:
		return floor_here.location
	_sample(at.x)
	if _span and _span.bridge and absf(at.y - _center.z) < 2.5:
		return "Мост через реку"
	return "Горный перевал" if at.x < 190 else "Дорога через фермы"


func chamber(at: Vector2, secret_mask: int = 0) -> String:
	return school.chamber(at, secret_mask) if road.region(at) == 0 else ""


func zone(at: Vector2, secret_mask: int = 0) -> String:
	var space: SchoolPaths = _local(road.region(at))
	return space.zone(at, secret_mask) if space else "highroad"


func flags(at: Vector2, secret_mask: int = 0) -> int:
	var space: SchoolPaths = _local(road.region(at))
	if space:
		return space.flags(at, secret_mask)
	var area: int = FLOOR | LENS | SKY
	if immersion(at) > 0:
		area |= LAKE
	return area


func _slope(at: Vector2, margin: float) -> bool:
	var reach: float = maxf(0.35, margin)
	var along: Vector2 = Vector2.RIGHT * reach
	var across: Vector2 = Vector2.DOWN * reach
	var dx: float = terrain.ground(at + along) - terrain.ground(at - along)
	var dz: float = terrain.ground(at + across) - terrain.ground(at - across)
	var limit: float = 2 * reach * (0.43 if margin > 0.7 else 1.12)
	return dx * dx + dz * dz < limit * limit


func clear_ground(at: Vector2, margin: float = 0.3, swimming: bool = false) -> bool:
	if at.y < -104 or at.y > 116:
		return false
	_sample(at.x)
	if not _span:
		return false
	var gap: float = absf(at.y - _center.z)
	var deck: float = _span.width
	var field: float = terrain_height(at)
	if (
		layout.blocked(at, field, false, margin - 0.28)
		or terrain.wooded(Vector3(at.x, field, at.y), margin)
	):
		return false
	if gap + margin <= 1.32:
		return true
	if at.x < 190:
		var neck: float = 9 + 4 * smoothstep(78, 120, at.x) + 115 * smoothstep(156, 190, at.x)
		if absf(at.y - road.gates[0].y) > neck:
			return false
	var by_town: float = minf(absf(at.x - road.gates[1].x), absf(at.x - road.gates[2].x))
	if by_town < 12 + margin and at.y > -76 and at.y < 14 and gap + margin > 2.85:
		return false
	if _span.bridge and gap < deck + margin:
		return gap <= deck - margin
	if gap <= deck:
		return true
	var soil: float = terrain.ground(at)
	if gap < deck + 0.8 + margin and absf(soil - _center.y) > 0.42:
		return false
	if soil <= terrain.river_height(at) + 0.1 * margin:
		return swimming
	return _slope(at, margin)


func can_step(at: Vector2, secret_mask: int = 0) -> bool:
	var space: SchoolPaths = _local(road.region(at))
	if space:
		return space.can_step(at, secret_mask)
	return clear_ground(at, 0.3, true)


func lens_blocked(at: Vector3, secret_mask: int) -> bool:
	var point: Vector2 = flat(at)
	var space: SchoolPaths = _local(road.region(point))
	if space:
		return space.lens_blocked(at, secret_mask)
	_sample(point.x)
	if _span and _span.bridge and absf(absf(at.z - _center.z) - _span.width) < 0.44:
		if at.y < _center.y + _span.rail_height:
			return true
	return (
		at.y < height(point) + 0.18
		or layout.blocked(point, at.y, true, 0.10)
		or terrain.wooded(at, 0.17)
	)


func altitude(at: Vector2) -> float:
	var part: int = road.region(at)
	var minimum: float = road.altitude(at)
	if part == 0:
		return maxf(school.altitude(at), minimum)
	if part == 2 or part == 4:
		var town: SchoolPaths = _local(part)
		for limit: Airspace.Zone in town._airspace:
			minimum = maxf(minimum, limit.clearance - limit.slope * limit.distance(at))
	else:
		minimum = maxf(minimum, terrain.ground(at) + 4.0)
	return minimum


func takeoff(at: Vector2, mask: int = 0) -> bool:
	var space: SchoolPaths = _local(road.region(at))
	if space:
		if not space.takeoff(at, mask):
			return false
		if space != school:
			for roof: Airspace.Zone in space._airspace:
				if roof.distance(at) <= roof.landing_margin:
					return false
		return true
	if not clear_ground(at, 1.28):
		return false
	var base: float = height(at)
	if _span and _span.bridge and absf(at.y - _center.z) < 4:
		return false
	for roof: Airspace.Zone in _airspace:
		if roof.distance(at) <= roof.landing_margin:
			return false
	for direction: Vector2 in FEET:
		var foot: Vector2 = at + direction * 1.12
		if not can_step(foot) or absf(height(foot) - base) > 0.7:
			return false
	return true


func landing(at: Vector2) -> bool:
	var part: int = road.region(at)
	if part == 0:
		return school.landing(at)
	if not takeoff(at):
		return false
	return part % 2 == 0 or not TrailApproach.find(at, road, self).is_empty()


func clearing(at: Vector2) -> Vector2:
	var part: int = road.region(at)
	if part == 0:
		return school.nearest(at, 12, true)
	if part % 2 == 0:
		return nearest(at, 12, true)
	if landing(at):
		return at
	var radius: float = 0.75
	var checked: int = 0
	while radius <= 128 and checked < 460:
		var n: int = mini(128, ceili(TAU * radius / 1.3))
		for i: int in range(n):
			var pick: Vector2 = at + Vector2.from_angle(TAU * i / n) * radius
			if road.region(pick) == part and takeoff(pick):
				checked += 1
				if not TrailApproach.find(pick, road, self).is_empty():
					return pick
		radius += 0.75 if radius < 5 else 1.5 if radius < 36 else 4.0
	for d: int in range(1150):
		for dx: int in [-d, d]:
			var sample: Vector3 = road.at(at.x + dx)
			if sample.is_finite() and takeoff(flat(sample)):
				return flat(sample)
	return Vector2.INF


func route(start: Vector2, goal: Vector2, mask: int = 0) -> PackedVector2Array:
	var path: PackedVector2Array = []
	var here: Vector2 = start
	var region: int = road.region(start)
	var last: int = road.region(goal)
	var direction: int = 1 if region <= last else -1
	while true:
		var target: Vector2 = (
			goal if region == last else road.gates[region if direction == 1 else region - 1]
		)
		if here.distance_squared_to(target) > 0.000001:
			var segment: PackedVector2Array
			if region % 2 == 0:
				segment = _local(region).route(here, target, mask)
			else:
				segment = _lane(here, target)
			if segment.is_empty() or segment[-1].distance_to(target) > 0.12:
				return PackedVector2Array()
			path.append_array(segment)
		if region == last:
			break
		here = target
		region += direction
	return path


func _lane(start: Vector2, goal: Vector2) -> PackedVector2Array:
	if absf(goal.x - start.x) < 32 and clear_segment(start, goal):
		return PackedVector2Array([goal])
	var path: PackedVector2Array = TrailApproach.find(start, road, self)
	var end: PackedVector2Array = TrailApproach.find(goal, road, self)
	if path.is_empty() or end.is_empty():
		return PackedVector2Array()
	var first: Vector2 = path[-1]
	var last: Vector2 = end[-1]
	var count: int = ceili(absf(last.x - first.x) / 2)
	for i: int in range(1, count):
		var x: float = lerpf(first.x, last.x, float(i) / count)
		var sampled: Vector3 = road.at(x)
		if not sampled.is_finite():
			return PackedVector2Array()
		path.append(flat(sampled))
	end.reverse()
	path.append_array(end)
	if path[-1].distance_to(goal) > 0.001:
		path.append(goal)
	return path


func flight_blocked(at: Vector3) -> bool:
	var point: Vector2 = flat(at)
	var area: SchoolPaths = _local(road.region(point))
	if area:
		return area.layout.blocked(point, at.y, true, 0.11) or at.y < area.height(point) + 0.4
	return lens_blocked(at, 0)


func layout_at(point: Vector2) -> SceneLayout:
	var space: SchoolPaths = _local(road.region(point))
	return space.layout if space else layout


func surface(at: Vector2, mask: int = 0) -> SceneLayout.Shape:
	return layout_at(at).floor_at(at, mask)


func slide(origin: Vector2, movement: Vector2, secret_mask: int = 0) -> Vector2:
	var where: int = road.region(origin)
	var shift: Vector2 = movement
	if where % 2 == 1 and absf(shift.y) < 0.00001 and absf(shift.x) > 0.0001:
		var lane: Vector3 = road.at(origin.x)
		var next: Vector3 = road.at(origin.x + shift.x)
		if lane.is_finite() and next.is_finite() and absf(origin.y - lane.z) < 1.03:
			var magnitude: float = Vector2(shift.x, next.z - lane.z).length()
			shift.x *= absf(shift.x) / magnitude
			shift.y = road.at(origin.x + shift.x).z - lane.z
	var result: Vector2 = super.slide(origin, shift, secret_mask)
	var area: int = road.region(result)
	if area != where:
		var gate_index: int = mini(where, area)
		var gate: Vector2 = road.gates[gate_index]
		var width: float = 9 if gate_index == 0 else 1.64
		if is_equal_approx(origin.x, result.x):
			return origin
		var crossing: float = (gate.x - origin.x) / (result.x - origin.x)
		var across: float = lerpf(origin.y, result.y, crossing)
		if crossing < 0 or crossing > 1 or absf(across - gate.y) > width:
			return origin
	return result


func clear_segment(start: Vector2, end: Vector2, secret_mask: int = 0) -> bool:
	var first: int = road.region(start)
	var last: int = road.region(end)
	if first != last:
		if absi(first - last) > 1 or is_equal_approx(start.x, end.x):
			return false
		var index: int = mini(first, last)
		var gate: Vector2 = road.gates[index]
		var fraction: float = (gate.x - start.x) / (end.x - start.x)
		if fraction < 0 or fraction > 1:
			return false
		var z: float = lerpf(start.y, end.y, fraction)
		if absf(z - gate.y) > (9.0 if index == 0 else 1.60):
			return false
	if not super.clear_segment(start, end, secret_mask):
		return false
	if first % 2 == 0 and last % 2 == 0:
		return true
	# On the long, steep approaches the lamps stand close to the walkable
	# edge. Test the chords as well as the sampled terrain and river banks.
	var segments: int = maxi(1, ceili(start.distance_to(end) / 3.0))
	var from: Vector3 = ground(start, secret_mask)
	for i: int in range(1, segments + 1):
		var to: Vector3 = ground(start.lerp(end, i / float(segments)), secret_mask)
		if layout.crosses(from, to, SceneLayout.ACTOR, secret_mask, 0.02):
			return false
		from = to
	return true
