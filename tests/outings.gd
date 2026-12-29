extends SceneTree

var paths: SchoolPaths
var failures: int = 0
var count: int = 0
var lines: int = 0
var seen: Dictionary[int, bool] = {}


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	paths = SchoolPaths.new()
	for scene: PackedScene in [
		preload("res://game/scenes/courtyard.tscn"), preload("res://game/scenes/valley.tscn")
	]:
		var place: Node3D = scene.instantiate() as Node3D
		_visit(place, Transform3D.IDENTITY)
		place.free()
	if count != 8:
		print("FAIL expected eight outings")
		failures += 1
	print("Outings ", count, ", lines ", lines, ", failures ", failures)
	quit(1 if failures else 0)


func _visit(node: Node, origin: Transform3D) -> void:
	var pose: Transform3D = origin
	if node is Node3D:
		var spatial: Node3D = node
		pose = origin * spatial.transform
	if node is Outing:
		var trip: Outing = node.duplicate() as Outing
		trip.transform = pose
		root.add_child(trip)
		_check_stops(trip, false)
		_traverse(trip, false)
		if trip.seasonal_route:
			_check_stops(trip, true)
			_traverse(trip, true)
		count += 1
		trip.free()
		return
	for child: Node in node.get_children():
		_visit(child, pose)


func _check_stops(trip: Outing, winter: bool) -> void:
	var chain: Array[WalkStop] = trip.stops(winter)
	var previous: Vector2
	if not winter:
		if seen.has(chain[0].index) or chain[0].kind != WorldAnchor.Kind.RESIDENT:
			print("FAIL duplicate resident ", trip.name)
			failures += 1
		seen[chain[0].index] = true
	var evening: bool = false
	for i: int in range(chain.size()):
		var spot: WalkStop = chain[i]
		var point: Vector2 = SchoolPaths.flat(spot.global_position)
		lines += 1
		if not paths.can_step(point):
			failures += 1
			print(
				"FAIL blocked ",
				trip.name,
				" ",
				spot.name,
				" ",
				point,
				" nearest ",
				paths.nearest(point)
			)
		if absf(paths.height(point) - spot.global_position.y) > 0.21:
			print(
				"FAIL marker height ",
				trip.name,
				" ",
				spot.name,
				" expected ",
				paths.height(point),
				" got ",
				spot.global_position.y
			)
			failures += 1
		if not spot.line:
			print("FAIL no line ", trip.name)
			failures += 1
		if i > 0:
			if paths.route(previous, point).is_empty() or paths.route(point, previous).is_empty():
				print("FAIL cannot reach ", trip.name, " ", spot.name, " ", previous, " ", point)
				failures += 1
		if spot.evening and spot.evening_line:
			evening = true
		previous = point
	if not evening or not trip.question or not trip.reply:
		failures += 1
		print("FAIL schedule ", trip.name)


func _traverse(trip: Outing, winter: bool) -> void:
	var model: SchoolActor = SchoolActor.new()
	root.add_child(model)
	var walk: Stroll = Stroll.new(trip, paths, model)
	var hero: Vector3 = Vector3(110, 0, 320)
	var before: Vector3 = paths.ground(walk.point)
	var visited: Dictionary[int,bool] = {}
	var points: Array[WalkStop] = trip.stops(winter)
	var doors: Array[SchoolDoor] = []
	var gate: SchoolDoor = SchoolDoor.new()
	if trip.name == "Альт":
		root.add_child(gate)
		gate.position = Vector3(0, 0, 18.86)
		doors.append(gate)
	var opened: bool = false
	for i: int in range(5200):
		if not doors.is_empty():
			gate.advance(hero, 0.08)
		walk.advance(0.08, hero, winter, 0.08 * i, false, doors)
		var after: Vector3 = model.position
		if after.distance_to(before) > 0.34:
			print("FAIL jump ", trip.name, " ", before, " -> ", after)
			failures += 1
			break
		if not paths.can_step(walk.point):
			print("FAIL walks through obstacle ", trip.name, " ", walk.point, " ", walk.index)
			failures += 1
			break
		if gate.amount > 0.95:
			opened = true
		var goal: Vector3 = points[walk.index].global_position
		if after.distance_to(goal) < 0.04:
			visited[walk.index] = true
		before = after
		if visited.size() == points.size() and walk.index == 0 and after.distance_to(goal) < 0.04:
			break
	if not doors.is_empty() and not opened:
		print("FAIL doors did not move for ", trip.name)
		failures += 1
	if visited.size() != points.size() or walk.missed > 0:
		print("FAIL unfinished walk ", trip.name, " ", visited, " missing ", walk.missed)
		failures += 1
	gate.free()
	model.free()
