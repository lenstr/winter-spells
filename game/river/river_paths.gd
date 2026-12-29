class_name RiverPaths
extends SchoolPaths

## The river is a kilometre long, so there is no grid for all of it. The
## compass follows the open middle of the bed, and only a start or a goal
## behind a rock or inside a house asks for a search in a small window.
const NODE: float = 7.0
const WINDOW: float = 9.0
const TRIES: Array[float] = [6.0, 10.0, 3.0, 14.0, 0.0, 19.0, -4.0]
var course: RiverCourse
var reaches: Array[RiverReach] = []
var _solid: Dictionary[Vector2i, bool] = {}


func _init(scene: RiverScene) -> void:
	course = scene.course
	reaches = scene.reaches
	super(null, null, scene, STEP)


func _base_flags(at: Vector2) -> int:
	var place: Vector2 = course.locate(at)
	if place.x < 0:
		return 0
	var edge: float = course.beyond(at, place.x, place.y)
	if edge < -0.6:
		return FLOOR | LENS
	return LENS if edge < 3.5 else 0


func _base_height(at: Vector2) -> float:
	return course.ground(at)


func zone(at: Vector2, secret_mask: int = 0) -> String:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	return tile.zone if tile else "river"


func reach_at(s: float) -> RiverReach:
	var found: RiverReach = reaches[0]
	for reach: RiverReach in reaches:
		if s >= reach.from:
			found = reach
	return found


func name_at(at: Vector2, secret_mask: int = 0) -> String:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	return tile.location if tile else reach_at(course.locate(at).x).caption


func clear_segment(start: Vector2, end: Vector2, secret_mask: int = 0) -> bool:
	return _sample_range(
		start, end, secret_mask, maxi(1, ceili(start.distance_to(end) * 5.0)), 1,
		maxi(1, ceili(start.distance_to(end) * 5.0))
	)


func route(start: Vector2, goal: Vector2, mask: int = 0) -> PackedVector2Array:
	if start.distance_to(goal) < 40 and clear_segment(start, goal, mask):
		return PackedVector2Array([goal])
	var from: float = course.locate(start).x
	var to: float = course.locate(goal).x
	if from < 0 or to < 0:
		return PackedVector2Array()
	if absf(to - from) < 24:
		return _search(start, goal, mask)
	var sense: float = signf(to - from)
	var first: PackedVector2Array = _approach(start, from, sense, mask)
	var last: PackedVector2Array = _approach(goal, to, -sense, mask)
	if first.is_empty() or last.is_empty():
		return PackedVector2Array()
	var path: PackedVector2Array = first
	var s: float = course.locate(first[-1]).x
	var finish: float = course.locate(last[-1]).x
	var count: int = maxi(1, ceili(absf(finish - s) / NODE))
	for i: int in range(1, count):
		path.append(course.spot(lerpf(s, finish, float(i) / count)))
	last.reverse()
	path.append_array(last)
	if path[-1] != goal:
		path.append(goal)
	return path


## A short way from here to the open middle, a little further along.
func _approach(at: Vector2, s: float, sense: float, mask: int) -> PackedVector2Array:
	for ahead: float in TRIES:
		var lane: Vector2 = course.spot(s + ahead * sense)
		if clear_segment(at, lane, mask):
			return PackedVector2Array([lane])
	return _search(at, course.spot(s + 6 * sense), mask)


func _search(start: Vector2, goal: Vector2, mask: int) -> PackedVector2Array:
	var area: Rect2 = Rect2(start, Vector2.ZERO).expand(goal).grow(WINDOW)
	_region = SceneLayout._grid_bounds(area, _step)
	_create_network()
	for y: int in range(_region.position.y, _region.end.y):
		for x: int in range(_region.position.x, _region.end.x):
			var cell: Vector2i = Vector2i(x, y)
			if not _solid.has(cell):
				_solid[cell] = _tight(Vector2(cell) * _step)
			if _solid[cell]:
				_network.set_point_solid(cell)
	var first: Vector2i = _grid_point(start, mask)
	var last: Vector2i = _grid_point(goal, mask)
	if first == Vector2i.MAX or last == Vector2i.MAX:
		return PackedVector2Array()
	return straighten(start, _network.get_point_path(first, last), goal, mask)


func _tight(at: Vector2) -> bool:
	return not can_step(at) or layout.blocked(at, height(at), false, 0.12)


func surface_blocks_eye(at: Vector3, secret_mask: int) -> bool:
	var point: Vector2 = flat(at)
	var tile: SceneLayout.Shape = layout.floor_at(point, secret_mask)
	if tile:
		var above: float = at.y - tile.level(point)
		return above < 0.18 or above > tile.headroom
	return at.y < course.ground(point) + 0.3 or at.y > course.ceiling() - 0.35
