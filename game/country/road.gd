class_name CountryRoad
extends RefCounted

## Every span is read in its authored frame. Guide points, deck elevation,
## rail clearance and the visible timber come from the same road mesh.
var sections: Array[Span] = []
var gates: PackedVector2Array = []
var _last: Span
var _columns: Dictionary[int,Span] = {}


class Span:
	var source: RoadRibbon
	var points: PackedVector3Array = []
	var start: float
	var end: float
	var width: float
	var bridge: bool
	var rail_height: float

	func sample(x: float) -> Vector3:
		if points.size() < 2:
			return Vector3.ZERO
		var n: int = points.size() - 1
		var t: float = clampf((x - start) / (end - start), 0, 1) * n
		var i: int = mini(floori(t), n - 1)
		if points[i].x > x or points[i + 1].x < x:
			var low: int = 0
			var high: int = n
			while high - low > 1:
				i = (low + high) >> 1
				if points[i].x < x:
					low = i
				else:
					high = i
			i = low
		var first: Vector3 = points[i]
		var second: Vector3 = points[i + 1]
		var mix: float = clampf((x - first.x) / maxf(0.00001, second.x - first.x), 0, 1)
		return first.lerp(second, mix)


func _init(campus: Campus, markers: Dictionary[String,Dictionary]) -> void:
	for id: String in ["castle", "west", "east", "harbour"]:
		gates.append(SchoolPaths.flat(School.point(markers[id])))
	var libraries: Dictionary[String,ArtPack] = {}
	for piece: WorldPiece in campus.pieces:
		if not piece is RoadRibbon:
			continue
		var ribbon: RoadRibbon = piece as RoadRibbon
		var key: String = piece.archive.get_file().get_basename()
		if not libraries.has(key):
			libraries[key] = ArtPack.get_pack(key)
		var source: Array = libraries[key].header.road[ribbon.model]
		var span: Span = Span.new()
		span.source = ribbon
		span.bridge = ribbon.bridge
		span.width = ribbon.half_width * absf(ribbon.global_basis.get_scale().z)
		span.rail_height = ribbon.rail_height
		for point: Array in source:
			span.points.append(ribbon.to_global(School.vector(point)))
		if span.points[0].x > span.points[-1].x:
			span.points.reverse()
		span.start = span.points[0].x
		span.end = span.points[-1].x
		sections.append(span)
		for x: int in range(ceili(span.start), floori(span.end) + 1):
			_columns[x] = span
	sections.sort_custom(_before)


static func _before(a: Span, b: Span) -> bool:
	return a.start < b.start


func span_at(x: float) -> Span:
	if _last and x >= _last.start and x < _last.end:
		return _last
	var band: Span = _columns.get(floori(x))
	if band and x >= band.start and x < band.end:
		_last = band
		return band
	for candidate: Span in sections:
		if x >= candidate.start - 0.0001 and x <= candidate.end + 0.0001:
			_last = candidate
			return candidate
	return null


func at(x: float) -> Vector3:
	var band: Span = span_at(x)
	return band.sample(x) if band else Vector3.INF


func region(point: Vector2) -> int:
	if point.x < gates[0].x or (point.x < 78 and absf(point.y - gates[0].y) > 9):
		return 0
	# The eastern end of the north court reaches beyond the old valley edge.
	if point.y <= NorthPlan.ENTRANCE + NorthPlan.DEPTH * 0.5 and point.x < 112:
		return 0
	if point.y > 100 and point.x <= half_width(point.y):
		return 0
	if point.x < gates[1].x:
		return 1
	if point.x <= gates[2].x:
		return 2
	if point.x < gates[3].x:
		return 3
	return 4


static func half_width(south: float) -> float:
	return maxf(78, 68 + 31 * smoothstep(39, 74, south) + 13 * smoothstep(134, 225, south))


func altitude(point: Vector2) -> float:
	if point.x <= 53 or point.y > 124:
		return 0
	var outside: float = smoothstep(70, 124, point.y) * (1 - smoothstep(78, 124, point.x))
	var ridge: float = smoothstep(53, 121, point.x) * (1 - outside)
	var fields: float = lerpf(53, 36, smoothstep(199, 278, point.x))
	if point.x < 600:
		return fields * ridge
	var town: Vector2 = Vector2((gates[1].x + gates[2].x) * 0.5, 0)
	if point.x > (town.x + gates[3].x + 52) * 0.5:
		town = Vector2(gates[3].x + 52, 0)
	var gap: float = point.distance_to(town)
	var outskirts: float = lerpf(28, 53, smoothstep(33, 94, gap))
	return lerpf(outskirts, fields, smoothstep(94, 174, gap))
