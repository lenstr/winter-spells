class_name IllustratedChart
extends RefCounted

## Each anchor supplies two positions. The three-dimensional destination
## controls travel. Its optional print position places the caption in the
## illustration. Moving a marker in 3D recalibrates the nearby paper map.
var region: String
var pins: Dictionary[String,Vector2] = {}
var sites: Dictionary[String,Vector2] = {}
var nearest: String = ""
var distance: float = INF
var location: Vector2
const MARGIN: Vector2 = Vector2(3, 3)
const CORNER: Vector2 = Vector2(97, 97)


func _init(paths: SchoolPaths, id: String, point: Vector2) -> void:
	region = id
	var optional: Array[String] = []
	for key: String in paths.map_keys():
		var marker: Dictionary = paths.site(key)
		var coordinates: Vector2 = marker.get("chart", Vector2.ZERO)
		var at: Vector2 = SchoolPaths.flat(School.point(marker))
		sites[key] = at
		if coordinates == Vector2.ZERO:
			optional.append(key)
		else:
			pins[key] = coordinates.clamp(MARGIN, CORNER)
		var separation: float = point.distance_to(at)
		if separation < distance:
			distance = separation
			nearest = key
	var extra: Dictionary[String,Vector2] = {}
	for key: String in optional:
		extra[key] = project(sites[key])
	pins.merge(extra)
	location = project(point)


func project(point: Vector2) -> Vector2:
	for key: String in pins:
		if sites[key].distance_squared_to(point) < 0.001:
			return pins[key]
	if region != "valley":
		return _town(point)
	var page: Vector2 = _valley(point)
	if not pins.has("station") or point.y <= sites.station.y:
		return page
	if not pins.has("pitch") or not pins.has("meadow"):
		return page
	# South of the viaduct the road is drawn left to right. Interpolate
	# between the three actual stops and keep sideways motion visible.
	var first: String = "station" if point.y < sites.pitch.y else "pitch"
	var last: String = "pitch" if first == "station" else "meadow"
	var start: Vector2 = sites[first]
	var end: Vector2 = sites[last]
	var t: float = clampf((point.y - start.y) / maxf(0.01, end.y - start.y), 0.0, 1.0)
	var nudge: float = point.x - lerpf(start.x, end.x, t)
	var road: Vector2 = pins[first].lerp(pins[last], t) + Vector2(0.044, -0.055) * nudge
	var bend: float = smoothstep(
		0, 0.6, (point.y - sites.station.y) / maxf(1, sites.pitch.y - sites.station.y)
	)
	var marker: Vector2 = page.lerp(road, bend)
	if pins.has("forest"):
		var into_wood: Vector2 = point - sites.forest
		# The forest lies just west of the meadow. Proximity alone
		# would pull a walker off the illustrated road at the junction.
		var strength: float = 1.0 - smoothstep(14, 86, into_wood.length())
		var west: float = sites.forest.x - sites.meadow.x
		if absf(west) > 0.1:
			strength *= smoothstep(0, 1, (point.x - sites.meadow.x) / west)
		else:
			var separation: float = sites.meadow.distance_to(sites.forest)
			strength *= smoothstep(0, maxf(0.1, separation), point.distance_to(sites.meadow))
		var signpost: Vector2 = pins.forest + into_wood * Vector2(0.093, 0.134)
		marker = marker.lerp(signpost, strength)
	return marker.clamp(MARGIN, CORNER)


func _valley(point: Vector2) -> Vector2:
	var scale: Vector2 = Vector2(0.65, 0.74)
	var origin: Vector2 = Vector2(50, 40)
	var sum: Vector2 = Vector2.ZERO
	var total: float = 0.001
	for key: String in pins:
		if key in ["meadow", "pitch", "forest"]:
			continue
		var at: Vector2 = sites[key]
		var weight: float = 1.0 / maxf(0.001, point.distance_squared_to(at))
		sum += (pins[key] - origin - at * scale) * weight
		total += weight
	return (origin + point * scale + sum / total).clamp(MARGIN, CORNER)


func _town(point: Vector2) -> Vector2:
	var scale: Vector2 = Vector2(0.88, 1.0) if region == "flowers" else Vector2(0.857, 1.16)
	var sum: Vector2 = Vector2.ZERO
	var total: float = 0
	for key: String in pins:
		var offset: Vector2 = point - sites[key]
		var weight: float = 1.0 / maxf(0.01, offset.length_squared())
		sum += (pins[key] + offset * scale) * weight
		total += weight
	if total <= 0:
		return Vector2(50, 50)
	return (sum / total).clamp(Vector2(4, 4), Vector2(96, 96))


func next(key: String, axis: Vector2) -> String:
	var origin: Vector2 = pins.get(key, location)
	var best: float = INF
	var found: String = ""
	for candidate: String in pins:
		var offset: Vector2 = pins[candidate] - origin
		var depth: float = offset.dot(axis)
		if depth < 0.7:
			continue
		var side: float = absf(axis.cross(offset))
		var rank: float = depth + side + side * side / depth
		if rank < best:
			best = rank
			found = candidate
	return found
