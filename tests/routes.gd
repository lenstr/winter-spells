extends SceneTree


func _initialize() -> void:
	var started: int = Time.get_ticks_msec()
	var paths: SchoolPaths = SchoolPaths.new()
	paths.prepare()
	print("Grid ", Time.get_ticks_msec() - started, " ms")
	var targets: Dictionary = {}
	for id: String in paths.map_keys():
		targets[id] = SchoolPaths.flat(School.point(paths.site(id)))
	var campus: Dictionary = School.read("campus")
	var places: Array = campus.places
	for index: int in range(places.size()):
		var room: Dictionary = campus.places[index]
		targets[room.title] = SchoolPaths.flat(School.point(paths.stop(index)))
	for key: String in School.HOUSES:
		targets[key] = SchoolPaths.flat(School.point(paths.waypoints[key]))
	var failures: int = 0
	var home: Vector2 = targets.yard
	for id: String in targets:
		var goal: Vector2 = targets[id]
		var route: PackedVector2Array = paths.route(home, goal)
		if route.is_empty() or route[-1].distance_to(goal) > 0.001:
			failures += 1
			print("FAIL ", id, " ", goal, " ", paths.flags(goal))
			continue
		var previous: Vector2 = home
		for turn: Vector2 in route:
			if not paths.clear_segment(previous, turn):
				failures += 1
				print("BLOCK ", id)
			previous = turn
	print(
		"Routes ",
		targets.size(),
		", failed ",
		failures,
		", ",
		Time.get_ticks_msec() - started,
		" ms"
	)
	quit(1 if failures else 0)
