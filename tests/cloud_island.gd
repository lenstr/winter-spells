extends SceneTree

var _failures: int = 0
var _routes: int = 0
var _paths: SchoolPaths


func _initialize() -> void:
	var started: int = Time.get_ticks_usec()
	var plan := CloudIsland.new()
	_paths = plan.paths()
	_paths.prepare()
	var elapsed: int = Time.get_ticks_usec() - started
	var square_metres: int = 0
	for z: int in range(-226, 84):
		for x: int in range(-210, 210):
			if _paths.can_step(Vector2(x + 0.5, z + 0.5)):
				square_metres += 1
	_check(square_metres >= 100000, "large walkable island")
	_check(not _paths.can_step(Vector2(0, 85)), "no walking off the edge")
	_check(_paths.clear_segment(Vector2(0, 81), Vector2(0, 0)), "clear landing")
	_check(_paths.clear_segment(Vector2(0, -26), Vector2(0, -41)), "north door")
	_check(_paths.clear_segment(Vector2(0, -161), Vector2(0, -179)), "observatory")
	for site: Vector3 in CloudPalace.SITES:
		_check(not _paths.can_step(SchoolPaths.flat(site)), "solid altar")
		var facing := Vector2(-signf(site.x), 0)
		_visit(Vector2(0, 24), SchoolPaths.flat(site) + facing * 2.72)
	for site: Vector3 in CloudPalace.VILLAGERS + CloudPalace.TREASURES + SkyPost.SENTRIES:
		var at: Vector2 = SchoolPaths.flat(site)
		if site in CloudPalace.TREASURES:
			_check(_paths.clear_segment(at + Vector2.DOWN * 3, at), "approach %s" % at)
		else:
			_check(not _paths.can_step(at), "solid neighbour %s" % at)
		_visit(Vector2(0, 24), at + Vector2.DOWN * 2.72)
		_visit(at + Vector2.DOWN * 2.72, Vector2(0, 29))
	for home: Vector3 in plan.homes:
		var at: Vector2 = SchoolPaths.flat(home)
		_check(_paths.clear_segment(at + Vector2.DOWN * 9, at), "open door %s" % at)
		_visit(Vector2.ZERO, at)
	for pose: Transform3D in plan.walls + plan.facade:
		var centre: Vector2 = SchoolPaths.flat(pose.origin)
		_check(not _paths.can_step(centre), "wall collision")
		_check(_paths.lens_blocked(pose.origin + Vector3.UP * 722, 0), "camera collision")
	for side: int in [-1, 1]:
		var index: int = 6 if side < 0 else 7
		var last: Vector2 = SchoolPaths.flat(CloudPalace.VILLAGERS[index]) + Vector2.DOWN * 2.72
		for point: Vector2 in SkyPost.COURSE:
			var next := Vector2(point.x * side, point.y)
			_check(_paths.clear_segment(last, next), "race %s to %s" % [last, next])
			last = next
	print("Cloud island %d m², %d paths, %d maze walls, survey %.1f ms, failures %d" % [
		square_metres, _routes, plan.walls.size(), elapsed / 1000.0, _failures
	])
	quit(_failures)


func _visit(start: Vector2, goal: Vector2) -> void:
	var route: PackedVector2Array = _paths.route(start, goal)
	var last: Vector2 = start
	for point: Vector2 in route:
		_check(_paths.clear_segment(last, point), "open segment")
		last = point
	_check(last.distance_to(goal) < 0.1, "open route %s to %s" % [start, goal])
	_routes += 1


func _check(condition: bool, label: String) -> void:
	if not condition:
		_failures += 1
		push_error(label)
