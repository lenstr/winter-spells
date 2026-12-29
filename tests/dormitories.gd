extends SceneTree

var failures: int = 0


func _expect(condition: bool, reason: String) -> void:
	if not condition:
		print("FAIL ", reason)
		failures += 1


func _initialize() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	for i: int in range(4):
		var key: String = School.HOUSES[i]
		var entry: Dictionary = paths.waypoints[key]
		var portal: Transform3D = Transform3D(
			Basis(Vector3.UP, School.number(entry.angle)), School.point(entry)
		)
		var start: Vector2 = SchoolPaths.flat(portal.origin)
		var bedroom: Vector2 = SchoolPaths.flat(portal * Vector3(0, 0, -19.25))
		var lounge: Vector2 = SchoolPaths.flat(School.point(paths.waypoints[key + "_inside"]))
		var stairs: Vector2 = SchoolPaths.flat(School.point(paths.waypoints[key + "_ramp"]))
		var lower: int = 4 << i
		var male: int = lower | SchoolPaths.STUDENT
		var high: int = male | SchoolPaths.UPSTAIRS
		_expect(not paths.can_step(bedroom, 0), "closed " + key)
		_expect(not paths.can_step(bedroom, male), "blocked lower floor " + key)
		_expect(not paths.can_step(stairs, lower), "blocked stair " + key)
		_expect(paths.zone(lounge, lower) == "lounge", "lounge " + key)
		_expect(paths.zone(bedroom, lower) == "girls", "lower bedroom " + key)
		_expect(paths.zone(bedroom, high) == "boys", "upper bedroom " + key)
		_expect(
			absf(paths.height(bedroom, high) - paths.height(bedroom, lower) - 4.2) < 0.001,
			"storey separation " + key
		)
		for j: int in range(3):
			var goal: Vector2 = SchoolPaths.flat(portal * Vector3((j - 1) * 3, 0, -19.25))
			_expect(not paths.route(start, goal, lower).is_empty(), "lower bed %s/%d" % [key, j])
			var route: PackedVector2Array = paths.route(start, goal, male)
			_expect(route.has(stairs), "upper bed %s/%d" % [key, j])
			_expect(paths.route(goal, start, high).has(stairs), "return from %s/%d" % [key, j])
			_expect(paths.route(start, goal, 0).is_empty(), "private bed %s/%d" % [key, j])
			_expect(paths.route(start, goal, lower | 3).size() > 0, "cache switch %s/%d" % [key, j])
			var bed: Vector2 = SchoolPaths.flat(portal * Vector3((j - 1) * 3, 0, -22.38))
			_expect(
				not paths.can_step(bed, lower) and not paths.can_step(bed, high),
				"solid bed %s/%d" % [key, j]
			)
	print("8 dormitories, 24 beds, failures ", failures)
	quit(1 if failures else 0)
