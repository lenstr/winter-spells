@tool
class_name GalleryRoutes
extends RefCounted

## Compass inside the tall halls. Every upper storey has a small network.
## Fixed stairs and turning flights join those networks, so a route may
## walk to a gate, wait there for its flight and continue on another storey.
const STEP: float = 0.5
const TRAVEL: float = 46.0
const ROWS: int = 1

var waiting: StairEngine.Link
var _map: WeakRef
var _paths: SchoolPaths:
	get:
		var current: SchoolPaths = _map.get_ref()
		return current
var _machine: StairEngine
var _storeys: Dictionary[int, Storey] = {}


class Storey:
	var level: int
	var network: AStarGrid2D
	var tiles: Array[SceneLayout.Shape] = []
	## The next row to open. The region is ready when this reaches its end.
	var row: int
	var ready: bool = false
	## Separate balconies have different numbers. A gap between them can
	## only be crossed by a flight, never by the grid search.
	var islands: Dictionary[Vector2i, int] = {}


func _init(paths: SchoolPaths) -> void:
	_map = weakref(paths)
	_machine = paths.layout.machine


static func _mask(level: int) -> int:
	return StairEngine.LEVELS[level]


func _storey(level: int) -> Storey:
	var result: Storey = _storeys.get(level)
	if not result:
		result = _start(level)
	while not result.ready:
		_build(result, result.network.region.size.y)
	return result


func _start(level: int) -> Storey:
	var storey: Storey = Storey.new()
	storey.level = level
	storey.network = _paths.layout.storey_network(level, STEP, storey.tiles)
	storey.row = storey.network.region.position.y
	_storeys[level] = storey
	return storey


## Prepare the storeys while somebody walks in, a few rows in every frame.
## The first route upstairs then starts without a pause.
func warm() -> void:
	for level: int in range(1, StairEngine.LEVELS.size()):
		if not _storeys.has(level):
			_start(level)
			return
		if not _storeys[level].ready:
			_build(_storeys[level], ROWS)
			return


func _build(storey: Storey, count: int) -> void:
	var region: Rect2i = storey.network.region
	if storey.row < region.end.y:
		var rows: Rect2i = Rect2i(region.position.x, storey.row, region.size.x, count)
		_paths.layout.open_storey(
			storey.network,
			storey.level,
			storey.tiles,
			rows.intersection(region),
			_paths._base_flags,
			_paths._base_height
		)
		storey.row += count
		return
	_number(storey)
	storey.tiles.clear()
	storey.ready = true


func _number(storey: Storey) -> void:
	var island: int = 0
	var region: Rect2i = storey.network.region
	for y: int in range(region.position.y, region.end.y):
		for x: int in range(region.position.x, region.end.x):
			var cell: Vector2i = Vector2i(x, y)
			if storey.network.is_point_solid(cell) or storey.islands.has(cell):
				continue
			storey.islands[cell] = island
			var queue: Array[Vector2i] = [cell]
			while not queue.is_empty():
				var at: Vector2i = queue.pop_back()
				for side: Vector2i in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
					var next: Vector2i = at + side
					if (
						region.has_point(next)
						and not storey.islands.has(next)
						and not storey.network.is_point_solid(next)
					):
						storey.islands[next] = island
						queue.append(next)
			island += 1


func _cell(level: int, at: Vector2) -> Vector2i:
	var network: AStarGrid2D = _storey(level).network
	var centre: Vector2i = Vector2i((at / STEP).round())
	var found: Vector2i = Vector2i.MAX
	var best: float = INF
	for ring: int in range(6):
		for x: int in range(-ring, ring + 1):
			for y: int in range(-ring, ring + 1):
				if maxi(absi(x), absi(y)) != ring:
					continue
				var cell: Vector2i = centre + Vector2i(x, y)
				if not network.region.has_point(cell) or network.is_point_solid(cell):
					continue
				var gap: float = at.distance_squared_to(Vector2(cell) * STEP)
				if gap < best and _paths.clear_segment(at, Vector2(cell) * STEP, _mask(level)):
					best = gap
					found = cell
		if best < INF:
			break
	return found


func island(level: int, at: Vector2) -> int:
	return _storey(level).islands.get(_cell(level, at), -1)


## A route on one storey. The ground floor uses the network of the castle.
func leg(level: int, from: Vector2, to: Vector2, mask: int) -> PackedVector2Array:
	if level == 0:
		return _paths._path(from, to, mask & ~StairEngine.TRANSIENT)
	var result: PackedVector2Array = []
	var access: int = _mask(level)
	if _paths.clear_segment(from, to, access):
		result.append(to)
		return result
	var first: Vector2i = _cell(level, from)
	var last: Vector2i = _cell(level, to)
	if first == Vector2i.MAX or last == Vector2i.MAX:
		return result
	var cells: PackedVector2Array = _storey(level).network.get_point_path(first, last)
	if cells.is_empty():
		return result
	cells.append(to)
	return _paths._smooth(from, cells, access)


## Return an empty array only if the place cannot be reached at all. When
## a flight has to arrive first, stop at its gate and name it in waiting.
func find(start: Vector2, goal: Vector2, mask: int, goal_level: int = 0) -> PackedVector2Array:
	waiting = null
	var links: Array[StairEngine.Link] = _machine.links
	var riding: StairEngine.Span = _machine.span_for(mask)
	var level: int = StairEngine.level_of(mask)
	var count: int = links.size() * 2 + 2
	var home: int = count - 2
	var aim: int = count - 1
	var points: PackedVector2Array = []
	var levels: PackedInt32Array = []
	for link: StairEngine.Link in links:
		points.append(link.foot)
		points.append(link.head)
		levels.append(link.low)
		levels.append(link.high)
	points.append(start)
	points.append(goal)
	levels.append(level)
	levels.append(goal_level)
	var isles: PackedInt32Array = []
	for i: int in range(count):
		isles.append(
			0 if levels[i] == 0 or (i == home and riding) else island(levels[i], points[i])
		)
	var cost: PackedFloat32Array = []
	cost.resize(count)
	cost.fill(INF)
	cost[home] = 0
	var before: PackedInt32Array = []
	before.resize(count)
	before.fill(-1)
	var open: Array[bool] = []
	open.resize(count)
	open.fill(true)
	while true:
		var here: int = -1
		for i: int in range(count):
			if open[i] and cost[i] < INF and (here < 0 or cost[i] < cost[here]):
				here = i
		if here < 0 or here == aim:
			break
		open[here] = false
		for next: int in range(count):
			if not open[next]:
				continue
			var step: float = INF
			if here == home and riding:
				# Leave a flight only at one of its two current ends.
				if next < home and links[next >> 1].span == riding:
					if posmod(riding.wheel.goal, riding.wheel.count()) == links[next >> 1].stop:
						step = start.distance_to(points[next])
			elif here < home and next == here ^ 1:
				step = points[here].distance_to(points[next])
				if not links[here >> 1].ready():
					step += TRAVEL
			elif levels[here] == levels[next] and isles[here] == isles[next] and isles[here] >= 0:
				step = points[here].distance_to(points[next])
			if cost[here] + step < cost[next]:
				cost[next] = cost[here] + step
				before[next] = here
	if cost[aim] == INF:
		return PackedVector2Array()
	var chain: Array[int] = [aim]
	while chain[0] != home:
		chain.push_front(before[chain[0]])
	return _assemble(chain, points, levels, riding, mask)


func _assemble(
	chain: Array[int],
	points: PackedVector2Array,
	levels: PackedInt32Array,
	riding: StairEngine.Span,
	mask: int
) -> PackedVector2Array:
	var result: PackedVector2Array = []
	var home: int = points.size() - 2
	for i: int in range(1, chain.size()):
		var from: int = chain[i - 1]
		var to: int = chain[i]
		if from == home and riding:
			var ride: StairEngine.Link = _machine.links[to >> 1]
			if not ride.ready():
				waiting = ride
				break
			result.append_array(riding.crossing(points[home], points[to]))
			continue
		if from < home and to == from ^ 1:
			var link: StairEngine.Link = _machine.links[from >> 1]
			if not link.span:
				continue
			if not link.ready():
				waiting = link
				break
			result.append_array(link.span.crossing(points[from], points[to]))
			continue
		if points[from].distance_to(points[to]) < 0.05:
			continue
		var part: PackedVector2Array = leg(levels[from], points[from], points[to], mask)
		if part.is_empty():
			return PackedVector2Array()
		result.append_array(part)
	if result.is_empty():
		# Already at the gate, or still turning together with the flight.
		result.append(points[home])
	return result
