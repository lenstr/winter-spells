extends SceneTree

var failures: int = 0
var checks: int = 0
var samples: int = 0
var lanes: Array[PackedVector2Array] = []
var worst: float = 0
var _country: CountryPaths


func _expect(condition: bool, case_name: String) -> void:
	checks += 1
	if not condition:
		if failures < 18:
			print("FAIL ", case_name)
		failures += 1


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var valley: Campus = preload("res://game/scenes/valley.tscn").instantiate() as Campus
	var world: Campus = preload("res://game/scenes/country.tscn").instantiate() as Campus
	root.add_child(world)
	_country = CountryPaths.new(world, paths)
	_expect(
		(
			paths.trails.routes.size() == 4
			and paths.trails.woods.size() == 5
			and paths.trails.lanes.size() == 8
		),
		"authored route count"
	)
	_measure(valley, paths)
	world.free()
	_expect(_nearest(Vector2(0, 104)) < 0.24, "under the railway")
	_expect(_nearest(Vector2(-15, 247)) < 0.24, "woodland gate")
	_expect(not paths.can_step(Vector2(-67, 272)), "solid ancient tree")
	_expect(
		paths.clear_segment(_site(paths, "meadow"), _site(paths, "forest")),
		"lawn free for manual shortcuts"
	)
	for start: String in ["stones", "meadow"]:
		_guide(paths, start, "forest", Vector2(0, 246.5))
		_guide(paths, "forest", start, Vector2(0, 246.5))
	for start: String in ["stones", "meadow", "forest"]:
		_guide(paths, start, "pitch", Vector2(2.8, 136))
		_guide(paths, "pitch", start, Vector2(2.8, 136))
	_guide(paths, "yard", "station", Vector2(15, 59), false)
	_local_lanes(valley, paths)
	_rebuild(valley)
	valley.free()
	print(
		"Trails ",
		samples,
		" curve samples, ",
		checks,
		" checks, peak distance ",
		worst,
		" m, failures ",
		failures
	)
	quit(1 if failures > 0 else 0)


func _measure(root: Node, paths: SchoolPaths) -> void:
	if root is EstateTrail:
		var route: EstateTrail = root as EstateTrail
		var placement: Transform3D = EstateTrail.pose_of(route)
		var track: Curve3D = route.guide_curve(placement)
		var dots: PackedVector3Array = placement * track.get_baked_points()
		var all: PackedVector2Array = []
		var previous: Vector2 = SchoolPaths.flat(dots[0])
		for point: Vector3 in dots:
			var at: Vector2 = SchoolPaths.flat(point)
			# The pass crosses from the school's map into the farm map.
			var network: SchoolPaths = _country if route.role == EstateTrail.Role.LANE else paths
			_expect(network.clear_segment(previous, at), "pass " + route.name + " at " + str(at))
			if route.role == EstateTrail.Role.LANE:
				_expect(
					not paths.layout.blocked(at, paths.height(at), false, 0.48),
					"free shoulders " + route.name + " at " + str(at)
				)
			if route.role <= EstateTrail.Role.PITCH:
				# The normal walking margin is 0.28 m. Check a 1.1 m
				# shoulder, including the space for the familiar.
				_expect(
					not paths.layout.blocked(at, paths.height(at), false, 0.82),
					"wide lane " + route.name + " at " + str(at)
				)
				all.append(at)
			previous = at
			samples += 1
		if not all.is_empty():
			lanes.append(all)
	for node: Node in root.get_children():
		_measure(node, paths)


func _nearest(at: Vector2) -> float:
	var best: float = INF
	for lane: PackedVector2Array in lanes:
		for dot: Vector2 in lane:
			best = minf(best, dot.distance_squared_to(at))
	return sqrt(best)


func _local_lanes(valley: Campus, paths: SchoolPaths) -> void:
	var yard: Vector2 = _site(paths, "yard")
	var cottage: Vector2 = _site(paths, "hut")
	var previous: PackedVector2Array = paths.route(yard, cottage)
	var fork: EstateTrail = valley.get_node("Тракт/К дому лесничего")
	var before: Vector3 = fork.curve.get_point_position(1)
	var after: Vector3 = before + Vector3(-0.49, 0, 1.08)
	_expect(previous.has(SchoolPaths.flat(before)), "follow the original turn to the cottage")
	fork.curve.set_point_position(1, after)
	var snapshot: PackedScene = PackedScene.new()
	_expect(snapshot.pack(valley) == OK, "save a changed local lane")
	var revised: SchoolPaths = SchoolPaths.new(null, snapshot)
	var changed: PackedVector2Array = revised.route(yard, cottage)
	_expect(
		changed.has(SchoolPaths.flat(after)) and not changed.has(SchoolPaths.flat(before)),
		"replace a turn on the compass after editing the curve"
	)
	var origin: Vector2 = yard
	for at: Vector2 in changed:
		_expect(revised.clear_segment(origin, at), "pass the moved junction")
		origin = at
	fork.curve.set_point_position(1, before)


func _site(paths: SchoolPaths, key: String) -> Vector2:
	return SchoolPaths.flat(School.point(paths.site(key)))


func _guide(
	paths: SchoolPaths, start: String, end: String, fork: Vector2, paved: bool = true
) -> void:
	var at: Vector2 = _site(paths, start)
	var goal: Vector2 = _site(paths, end)
	var route: PackedVector2Array = paths.route(at, goal)
	var label: String = start + " to " + end
	_expect(not route.is_empty() and route[-1].distance_to(goal) < 0.001, "arrive " + label)
	var crosses: bool = false
	for turn: Vector2 in route:
		crosses = crosses or turn.distance_to(fork) < 0.001
		_expect(paths.clear_segment(at, turn), "free section " + label)
		if paved:
			var total: int = ceili(at.distance_to(turn) * 2.5)
			for i: int in range(total):
				var point: Vector2 = at.lerp(turn, float(i) / total)
				if point.y >= 63.0:
					var gap: float = _nearest(point)
					worst = maxf(worst, gap)
					_expect(
						gap < 2.15,
						"follow paving " + label + " at " + str(point) + " miss " + str(gap)
					)
		at = turn
	if not crosses:
		print("TURNS ", label, " ", route)
	_expect(crosses, "through fork " + label)


func _rebuild(valley: Campus) -> void:
	var main: EstateTrail = valley.get_node("Тракт/Дальние луга") as EstateTrail
	var fork: Vector3 = main.curve.get_point_position(10) + Vector3(3.28, 0, 1.2)
	main.curve.set_point_position(10, fork)
	var spruce: WorldPiece = (
		preload("res://game/props/woodland_tree.tscn").instantiate() as WorldPiece
	)
	valley.add_child(spruce)
	spruce.owner = valley
	spruce.position = main.curve.get_point_position(5)
	var edited: PackedScene = PackedScene.new()
	_expect(edited.pack(valley) == OK, "save a changed bend")
	var changed: SchoolPaths = SchoolPaths.new(null, edited)
	var west: TrailGuide.Line = changed.trails.routes[EstateTrail.Role.FOREST]
	_expect(
		west.points[0].distance_to(SchoolPaths.flat(fork)) < 0.001, "branch joined to shifted knot"
	)
	_expect(not changed.can_step(SchoolPaths.flat(spruce.position)), "new obstruction")
	_guide(changed, "stones", "forest", SchoolPaths.flat(fork), false)
	_guide(changed, "forest", "meadow", SchoolPaths.flat(fork), false)
