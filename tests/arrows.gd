extends SceneTree

## The arrows must lie on the way of the compass on every storey, turn with
## it, stop at a current and never give away an undiscovered passage.
var failures: int = 0
var paths: DepthPaths
var walker: Traveller
var row: RouteArrows


func _initialize() -> void:
	call_deferred("_test")


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _place(key: String) -> Vector3:
	return School.point(paths.waypoints[key])


func _lead(from: Vector2, storey: int, goal: Vector3, access: int = 3) -> bool:
	walker.cancel()
	walker.point = from
	walker.secret_mask = access | DepthPaths.MASKS[storey]
	walker.floor_y = paths.height(from, walker.secret_mask)
	var at: Vector2 = SchoolPaths.flat(goal)
	paths.aim(at, DepthPaths.storey_at(goal.y))
	return walker.guide("test", "", at, 0)


func _follow_row(label: String) -> void:
	row.trace(walker)
	_expect(row.places.size() == row.courses.size(), "one direction each " + label)
	_expect(row.places.size() <= RouteArrows.ROW, "short row " + label)
	for i: int in range(row.places.size()):
		var at: Vector2 = SchoolPaths.flat(row.places[i])
		var gap: float = INF
		var here: Vector2 = walker.point
		for turn: Vector2 in walker.route:
			gap = minf(gap, Geometry2D.get_closest_point_to_segment(at, here, turn).distance_to(at))
			here = turn
		_expect(gap < 0.01, "arrow %d on the way %s" % [i, label])
		_expect(row.courses[i].is_normalized(), "arrow %d has a direction %s" % [i, label])
		if i > 0:
			var stride: float = at.distance_to(SchoolPaths.flat(row.places[i - 1]))
			_expect(stride < RouteArrows.SPACING + 0.01, "even row " + label)


func _test() -> void:
	var scene: Campus = preload("res://game/scenes/depths.tscn").instantiate() as Campus
	scene.position = Vector3.ZERO
	root.add_child(scene)
	paths = DepthPaths.new(scene)
	walker = Traveller.new()
	walker.add_child(walker.snow)
	walker.paths = paths
	row = RouteArrows.new()
	_village()
	_stairs()
	_currents()
	_secret()
	_pose()
	row.free()
	walker.free()
	scene.free()
	print("Arrows failures ", failures)
	quit(failures)


func _village() -> void:
	var start: Vector2 = SchoolPaths.flat(_place("landing"))
	for key: String in ["tea", "stargazer", "snail", "nautilus", "boat", "workshop", "garden", "bell"]:
		_expect(_lead(start, 0, _place(key), 1), "way to " + key)
		_follow_row(key)
		_expect(row.places.size() > 5, "a row towards " + key)
		var mask: int = walker.secret_mask
		for at: Vector3 in row.places:
			_expect(absf(paths.height(SchoolPaths.flat(at), mask) - at.y) < 0.01, "on sand " + key)
	# The row is counted from the goal and does not travel with the hero.
	_lead(start, 0, _place("tea"), 1)
	row.trace(walker)
	var before: PackedVector3Array = row.places.duplicate()
	walker.point = walker.point.move_toward(walker.route[0], RouteArrows.SPACING)
	row.trace(walker)
	_expect(row.places[0].distance_to(before[1]) < 0.01, "arrows keep their places")


func _stairs() -> void:
	_expect(_lead(Vector2(-15, 6), 1, _place("king")), "down to the king")
	# Walk around the lifts on purpose, the stairs are the subject here.
	walker.route = PackedVector2Array([Vector2(-15, 2), Vector2(-15, -3)])
	paths.rides.clear()
	row.trace(walker)
	_expect(row.places[0].y > -1 and row.places[-1].y < -6, "from storey to storey")
	for i: int in range(1, row.places.size()):
		_expect(row.places[i].y <= row.places[i - 1].y + 0.01, "steadily down")
	_expect(row.courses[2].y < -0.3, "tilted along the flight")
	walker.point = Vector2(-15, -3)
	walker.secret_mask = 3
	walker.route = PackedVector2Array([Vector2(-15, 2), Vector2(-15, 6)])
	row.trace(walker)
	_expect(row.places[0].y < -6 and row.places[-1].y > 0.5, "and back up")


func _currents() -> void:
	_expect(_lead(Vector2(-2, 6), 0, _place("room_terrace")), "to the terrace")
	_follow_row("current")
	_expect(row._lift == paths.rides[0] and not row._lift_down, "rise with the bubbles")
	for at: Vector3 in row.places:
		_expect(absf(at.y + 6.6) < 0.01, "stay on this side of the current")
	_expect(_lead(Vector2(-7, 2.4), 2, _place("room_garden")), "to the garden")
	_follow_row("sink")
	_expect(row._lift != null and row._lift_down, "sink with the bubbles")
	_expect(_lead(Vector2(-9, 1), 1, _place("room_garden")), "same storey")
	row.trace(walker)
	_expect(row._lift == null, "no current on the way")


## The compass used to lead from the garden straight through the shells.
func _secret() -> void:
	var from: Vector2 = Vector2(-10, 0)
	var hidden: DepthPaths.Link
	for link: DepthPaths.Link in paths._links:
		if link.secret and link.at.x < 0:
			hidden = link
	_expect(hidden != null, "a hidden current in the west")
	if not hidden:
		return
	_expect(_lead(from, 1, _place("crabs")), "to the cave")
	_expect(hidden.lift not in paths.rides, "the shell keeps its secret")
	hidden.doors[0].found = true
	_expect(_lead(from, 1, _place("crabs")), "to the cave again")
	_expect(hidden.lift in paths.rides, "a discovered passage is a short cut")
	hidden.doors[0].found = false


func _pose() -> void:
	for course: Vector3 in [Vector3.FORWARD, Vector3.RIGHT, Vector3.BACK, Vector3.UP, Vector3.DOWN]:
		for eye: Vector3 in [Vector3(0, 1.5, 5), Vector3(4, 2, -1), Vector3(0, 6, 0.01)]:
			var pose: Transform3D = RouteArrows.pose(Vector3.ZERO, course, eye, 1)
			_expect(pose.basis.is_finite() and absf(pose.basis.determinant() - 1) < 0.01, "pose")
	var far: Transform3D = RouteArrows.pose(Vector3.ZERO, Vector3.FORWARD, Vector3(0, 1.5, 5), 1)
	_expect(far.basis.z.dot(Vector3(0, 1.5, 5).normalized()) > 0.7, "readable from behind")
	_expect(far.basis.y.dot(Vector3.FORWARD) > 0.6, "still points away")
