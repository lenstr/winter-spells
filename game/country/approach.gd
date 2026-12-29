class_name TrailApproach
extends RefCounted

## A river bend can place the nearest point of the path on the far bank.
## Search only as far as the first reachable road shoulder.
const CELL: float = 0.85
const LIMIT: int = 24000
const DIRECTIONS: Array[Vector2i] = [
	Vector2i.LEFT,
	Vector2i.RIGHT,
	Vector2i.UP,
	Vector2i.DOWN,
	Vector2i(-1, -1),
	Vector2i(1, -1),
	Vector2i(-1, 1),
	Vector2i(1, 1)
]


class Step:
	var at: Vector2
	var cost: float
	var previous: Step

	func _init(point: Vector2, distance: float = 0, parent: Step = null) -> void:
		at = point
		cost = distance
		previous = parent


class Bucket:
	var steps: Array[Step] = []


static func find(start: Vector2, road: CountryRoad, paths: SchoolPaths) -> PackedVector2Array:
	var nearest: Vector3 = road.at(start.x)
	if not nearest.is_finite():
		return PackedVector2Array()
	var center: Vector2 = SchoolPaths.flat(nearest)
	if paths.clear_segment(start, center):
		return PackedVector2Array([center])
	var queue: Dictionary[int,Bucket] = {0: Bucket.new()}
	queue[0].steps.append(Step.new(start))
	var seen: Dictionary[Vector2i,bool] = {Vector2i.ZERO: true}
	var first: int = 0
	var last: int = 0
	while first <= last and seen.size() < LIMIT:
		if not queue.has(first) or queue[first].steps.is_empty():
			first += 1
			continue
		var current: Step = queue[first].steps.pop_back()
		var target: Vector2 = SchoolPaths.flat(road.at(current.at.x))
		if current.at.distance_squared_to(target) < 1 and paths.clear_segment(current.at, target):
			return _shortcuts(Step.new(target, 0, current), paths)
		for heading: Vector2i in DIRECTIONS:
			var next: Vector2 = current.at + Vector2(heading) * CELL
			var key: Vector2i = Vector2i(((next - start) / CELL).round())
			if seen.has(key):
				continue
			var lane: Vector3 = road.at(next.x)
			if not lane.is_finite() or not paths.can_step(next):
				seen[key] = true
				continue
			if not _safe(current.at, next, paths):
				continue
			seen[key] = true
			var cost: float = current.cost + Vector2(heading).length()
			var priority: int = floori(cost + 2 * absf(next.y - lane.z))
			if not queue.has(priority):
				queue[priority] = Bucket.new()
			queue[priority].steps.append(Step.new(next, cost, current))
			first = mini(first, priority)
			last = maxi(last, priority)
	return PackedVector2Array()


static func _safe(from: Vector2, to: Vector2, paths: SchoolPaths) -> bool:
	for i: int in range(1, 5):
		if not paths.can_step(from.lerp(to, i * 0.2)):
			return false
	return true


static func _shortcuts(step: Step, paths: SchoolPaths) -> PackedVector2Array:
	var history: PackedVector2Array = []
	while step:
		history.append(step.at)
		step = step.previous
	var out: PackedVector2Array = []
	var cursor: int = history.size() - 1
	while cursor > 0:
		var next: int = cursor - 1
		while next > 0 and paths.clear_segment(history[cursor], history[next - 1]):
			next -= 1
		out.append(history[next])
		cursor = next
	return out
