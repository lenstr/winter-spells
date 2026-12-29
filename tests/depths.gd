extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _route(paths: SchoolPaths, a: Vector2, b: Vector2, access: int = 1) -> void:
	var path: PackedVector2Array = paths.route(a, b, access)
	_expect(path.size() > 0, "route %s to %s" % [a, b])
	for point: Vector2 in path:
		_expect(paths.clear_segment(a, point, access), "solid route %s %s" % [a, point])
		a = point


func _initialize() -> void:
	call_deferred("_test")


## The exporter reads a detached scene. On entry the same palace has
## already run its ready callbacks, at the authored offset from the school.
func _exported_grid() -> void:
	var scene: Campus = preload("res://game/scenes/depths.tscn").instantiate() as Campus
	var source: SchoolPaths = SchoolPaths.new(null, null, scene, SchoolPaths.STEP)
	var packed: PackedByteArray = source.bake_routes()
	root.add_child(scene)
	var live: DepthPaths = DepthPaths.new(scene)
	live._create_network()
	_expect(live._region == source._region, "seabed bounds when entering the lake")
	_expect(live._step == source._step, "seabed step in the export")
	_expect(live.layout.grid_signature() == source.layout.grid_signature(), "same palace layout")
	var restored: bool = live.layout.restore(live._network, live._step, packed)
	_expect(restored, "reusable seabed grid")
	if restored:
		for access: int in [0, 1, 3, 7, 129, 131, 259, 1, 0]:
			_match_grid(source, live, access)
	scene.free()


func _match_grid(source: SchoolPaths, live: DepthPaths, access: int) -> void:
	for paths: SchoolPaths in [source, live]:
		paths.layout.set_access(
			paths._network, paths._step, access, paths._base_flags, paths._base_height
		)
	var region: Rect2i = source._region
	for y: int in range(region.position.y, region.end.y):
		for x: int in range(region.position.x, region.end.x):
			var cell: Vector2i = Vector2i(x, y)
			if source._network.is_point_solid(cell) != live._network.is_point_solid(cell):
				_expect(false, "wrong cell %s in exported layer %d" % [cell, access])
				return


func _test() -> void:
	_exported_grid()
	var scene: Campus = preload("res://game/scenes/depths.tscn").instantiate() as Campus
	# All the surveyed shore and door coordinates below are local.
	scene.position = Vector3.ZERO
	root.add_child(scene)
	var paths: DepthPaths = DepthPaths.new(scene)
	var start: Vector2 = SchoolPaths.flat(School.point(paths.waypoints.landing))
	var at: int = Time.get_ticks_msec()
	paths.prepare()
	print("Seabed grid ms ", Time.get_ticks_msec() - at)
	_expect(paths.zone(start) == "basin", "landing on sand")
	_expect(
		paths.can_step(Vector2(0, 40.5), 1) and not paths.can_step(Vector2(0, 41.01), 1), "shore"
	)
	_expect(
		paths.can_step(Vector2(0, 7.8), 1) and not paths.can_step(Vector2(0, 7.8), 0), "front door"
	)
	_expect(
		not paths.can_step(Vector2(0, -4.3), 1) and paths.can_step(Vector2(0, -4.3), 3),
		"royal seal"
	)
	_expect(
		not paths.can_step(Vector2(-8.2, -9.4), 1) and paths.can_step(Vector2(-8.2, -9.4), 3),
		"royal grille"
	)
	var goal: Vector2 = SchoolPaths.flat(School.point(paths.waypoints.king))
	_expect(paths.route(start, goal, 1).is_empty(), "no early throne audience")
	for key: String in ["tea", "stargazer"]:
		var seat: Vector2 = SchoolPaths.flat(School.point(paths.waypoints[key]))
		_expect(paths.zone(seat) == key, "open house " + key)
		_route(paths, start, seat)
		_route(paths, seat, start)
	for spot: SchoolTrigger in scene.triggers:
		# The scene at the throne begins behind the released seal.
		if spot is PalacePatrol or spot.key == "betrayal":
			continue
		var point: Vector2 = SchoolPaths.flat(spot.global_position)
		var storey: int = DepthPaths.storey_at(spot.global_position.y)
		if spot.key in ["lure", "song", "chart"]:
			_reach(paths, spot, storey, start)
			continue
		_expect(spot.contains(paths.ground(point)), "trigger on walkable floor " + spot.key)
		if spot is EncounterZone:
			var access: int = 7 if spot.key == "shark" else 3
			_route(paths, start, point, access)
			_route(paths, point, goal, access)
			if spot.key == "shark":
				_expect(paths.route(start, point, 3).is_empty(), "no bypass around moon grille")
		else:
			_route(paths, start, point)
			_route(paths, point, goal, 3)
	_route(paths, start, goal, 3)
	for x: float in [-5.45, 5.45]:
		_route(paths, goal, Vector2(x, -24), 3)
		_stairs(paths, Vector2(x, -16.3), Vector2(x, -23))
	_stairs(paths, Vector2(0, 7.6), Vector2(0, 14.4))
	var people: int = 0
	var gates: int = 0
	for node: Node in scene.find_children("*", "", true, false):
		if node is WaterResident:
			var dweller: WaterResident = node
			# The villagers have homes and routines of their own.
			if dweller.silent or dweller is VillageResident:
				continue
			people += 1
			_expect(dweller.figure.model.get_bone_count() > 8, "articulated resident")
			if dweller.curve:
				_swim(dweller, paths)
		if node is RoyalGate:
			var door: RoyalGate = node
			_open(door)
			gates += 1
	_expect(people == 6 and gates == 10, "residents %d and doors %d" % [people, gates])
	_storeys(paths, start, goal)
	_move(scene)
	scene.free()
	print("Depths failures ", failures)
	quit(failures)


## A solid prop stands in the middle of these places. Walk up to it.
func _reach(paths: DepthPaths, spot: SchoolTrigger, storey: int, start: Vector2) -> void:
	var label: String = "%s %d" % [spot.key, spot.index]
	var centre: Vector2 = SchoolPaths.flat(spot.global_position)
	for i: int in range(16):
		var at: Vector2 = centre + Vector2.from_angle(TAU * i / 16) * 1.05
		if spot.key == "chart":
			at = centre + Vector2.from_angle(TAU * i / 16) * 2.6
		if not paths.stands(at, storey, 1):
			continue
		var water: Vector3 = paths.ground(at, 1 | DepthPaths.MASKS[storey])
		if not spot.contains(water):
			continue
		paths.aim(at, storey)
		var way: PackedVector2Array = paths.route(start, at, 1)
		_expect(not way.is_empty(), "way to " + label)
		var rides: int = paths.rides.size()
		_expect(rides <= storey, "at most one current per storey " + label)
		paths.aim(start, 0)
		var back: int = 1 | DepthPaths.MASKS[storey]
		_expect(not paths.route(at, start, back).is_empty(), "way back from " + label)
		return
	_expect(false, "open side of " + label)


## Every storey is a separate floor plan. Nobody can step off a balcony or
## walk under a gallery as if it were solid.
func _storeys(paths: DepthPaths, start: Vector2, king: Vector2) -> void:
	var up: int = DepthPaths.MASKS[1] | 1
	var top: int = DepthPaths.MASKS[2] | 1
	for spot: Array in [
		[Vector2(6.4, 0), "nave_gallery", 0.6, up],
		[Vector2(0, 9), "balcony", 0.6, up],
		[Vector2(-7, -9.4), "royal_box", 0.6, up],
		[Vector2(-10, 0), "jelly_garden", 0.6, up],
		[Vector2(10, 0), "chart_hall", 0.6, up],
		[Vector2(-9.9, -9.4), "west_passage", 0.6, up],
		[Vector2(9.9, -16), "east_balcony", 0.6, up],
		[Vector2(0, 6.3), "terrace", 8.4, top],
		[Vector2(6.4, 0), "coral", -6.6, 1],
	]:
		var at: Vector2 = spot[0]
		var mask: int = spot[3]
		var y: float = spot[2]
		var zone: String = spot[1]
		_expect(paths.zone(at, mask) == zone, "%s is %s" % [zone, paths.zone(at, mask)])
		_expect(absf(paths.height(at, mask) - y) < 0.01, "height of " + zone)
	for edge: Array in [
		[Vector2(5.4, 0), Vector2(3.4, 0), up],
		[Vector2(1.6, 9.4), Vector2(1.6, 11.4), up],
		[Vector2(-7, -9.4), Vector2(-5, -9.4), up],
		[Vector2(-10.6, -9.4), Vector2(-12.6, -9.4), up],
		[Vector2(0, 6.4), Vector2(0, 9), top],
		[Vector2(-15.8, -11), Vector2(-18, -11), top],
	]:
		var from: Vector2 = edge[0]
		var to: Vector2 = edge[1]
		var mask: int = edge[2]
		_expect(paths.can_step(from, mask), "beside the railing %s" % from)
		_expect(not paths.clear_segment(from, to, mask), "railing at %s" % to)
	for side: int in [-1, 1]:
		var y: float = paths.height(Vector2(15.05 * side, -1.9), 1)
		for i: int in range(101):
			var at: Vector2 = Vector2(15.05 * side, lerpf(-1.9, 5.9, i / 100.0))
			var mask: int = 1 if i < 50 else up
			var next: float = paths.height(at, mask)
			_expect(next >= y - 0.001 and next - y < 0.082, "continuous flight at %d" % i)
			_expect(paths.can_step(at, mask), "open flight at %d" % i)
			y = next
		_expect(absf(y - 0.6) < 0.01, "top of the flight")
	_expect(paths.lifts.size() == 6, "six currents")
	for lift: BubbleLift in paths.lifts:
		var at: Vector2 = SchoolPaths.flat(lift.global_position)
		for level: int in [lift.lower, lift.lower + 1]:
			_expect(paths.stands(at, level, 1), "open landing %s %d" % [at, level])
			_expect(
				absf(paths.height(at, 1 | DepthPaths.MASKS[level]) - lift.landing(level).y) < 0.05,
				"landing height %s %d" % [at, level]
			)
	paths.aim(king, 0)
	_expect(not paths.route(Vector2(0, 6.3), king, top | 2).is_empty(), "terrace to the king")
	_expect(paths.rides.size() >= 1, "ride down from the terrace")
	_expect(paths.route(Vector2(0, 6.3), king, top).is_empty(), "no way around the royal seal")
	paths.aim(start, 0)


func _stairs(paths: SchoolPaths, start: Vector2, goal: Vector2) -> void:
	var y: float = paths.height(start, 3)
	for i: int in range(101):
		var next: float = paths.height(start.lerp(goal, i / 100.0), 3)
		_expect(
			next <= y + 0.001 and absf(next - y) < 0.082,
			"continuous stairs %s %s at %s" % [y, next, i]
		)
		y = next
	_expect(absf(y + 10.44) < 0.01, "at sand")


func _swim(person: WaterResident, paths: SchoolPaths) -> void:
	var start: Vector3 = person.position_now()
	for i: int in range(900):
		person.advance(1.0 / 30, i / 30.0, Vector3(0, 0, 110), 0)
		var point: Vector3 = person.position_now()
		if start.distance_to(point) > 0.082 or not paths.can_step(SchoolPaths.flat(point)):
			_expect(
				false, "continuous route " + person.name + " " + str(point) + " from " + str(start)
			)
			return
		start = point
	for i: int in range(12):
		person.advance(1.0 / 30, (900 + i) / 30.0, start + Vector3.BACK * 2, 0)
	_expect(
		(
			person.visiting
			and person.distance > 0
			and start.distance_to(person.position_now()) < 0.0001
		),
		"pause and wave"
	)


func _open(gate: RoyalGate) -> void:
	var here: Vector3 = gate.global_position
	gate.advance(here, 0, 0)
	_expect(gate.blocks(here, 0.46), "closed")
	gate.advance(here, 1.1, 0)
	var free: bool = gate.kind in [RoyalGate.Kind.ENTRY, RoyalGate.Kind.SHELL]
	_expect(gate.blocks(here, 0.46) != free, "invitation")
	gate.advance(here, 1.25, 3)
	_expect(not gate.blocks(here, 0.46), "pass through")
	gate.advance(here + Vector3(25, 0, 20), 1.2, 0)
	_expect(gate.blocks(here, 0.46), "leave and close")


func _move(scene: Campus) -> void:
	var desk: WorldPiece = scene.find_child("Чайный столик", true, false) as WorldPiece
	var before: Vector2 = SchoolPaths.flat(desk.global_position)
	var after: Vector2 = before + Vector2(2.05, 1.64)
	var paths: SchoolPaths = SchoolPaths.new(null, null, scene, 0.5)
	_expect(not paths.can_step(before) and paths.can_step(after), "table")
	desk.position += Vector3(2.05, 0, 1.64)
	paths = SchoolPaths.new(null, null, scene, 0.5)
	_expect(paths.can_step(before) and not paths.can_step(after), "move table")
	_expect(paths.lens_blocked(paths.ground(after) + Vector3.UP * 2, 0), "camera obstacle")
