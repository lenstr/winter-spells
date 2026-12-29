extends SceneTree

var failures: int = 0


func _expect(condition: bool, case_name: String) -> void:
	if not condition:
		print("FAIL ", case_name)
		failures += 1


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var valley: Campus = preload("res://game/scenes/valley.tscn").instantiate()
	root.add_child(valley)
	var bridge: RailBridge = valley.sector("railway") as RailBridge
	bridge.stream(Vector3.ZERO, 999)
	_expect(
		bridge.track.point_count == 22 and absf(bridge.length - 252) < 0.3,
		"22 supports and smooth path"
	)
	_expect(bridge.get_node("Пролёты").get_child_count() == 21, "one arch per section")
	_expect(absf(bridge.stop - 151.71) < 0.09, "engine stop")
	var station: Node3D = bridge.get_node("Станция")
	var local: SchoolPaths = SchoolPaths.new(null, null, station)
	var gate: Vector2 = SchoolPaths.flat(School.point(paths.site("station")))
	var target: Vector2 = SchoolPaths.flat(School.point(local.waypoints["boarding"]))
	_expect(paths.can_step(gate) and local.can_step(gate), "same entrance on each side")
	_expect(
		paths.can_step(Vector2(11, 94)) and is_zero_approx(paths.height(Vector2(11, 94))),
		"walk under staircase"
	)
	_expect(
		local.can_step(Vector2(11, 94)) and local.height(Vector2(11, 94)) > 12,
		"walk over staircase"
	)
	_expect(
		not paths.can_step(Vector2(14, 94)) and not paths.can_step(Vector2(25.5, 91.6)),
		"columns and gate"
	)
	_expect(not local.can_step(Vector2(11, 90)), "no shortcut off the stairs")
	_expect(
		paths.altitude(Vector2(0, 104)) > 28.9 and not paths.takeoff(Vector2(0, 104)),
		"rail clearance"
	)
	_expect(
		paths.can_step(Vector2(0, 104)) and not paths.lens_blocked(Vector3(0, 2, 104), 0),
		"walk through central arch"
	)
	_expect(local.height(target) == 18.75, "platform height")
	_route(local, gate, target)
	_route(local, target, gate)
	_piers(bridge)
	_service(bridge)
	valley.free()
	_moved(paths)
	print("Rail line, station and timetable failures ", failures)
	quit(1 if failures else 0)


func _route(paths: SchoolPaths, start: Vector2, goal: Vector2) -> void:
	var route: PackedVector2Array = paths.route(start, goal)
	print("Station path ", route)
	_expect(route.size() >= 4 and route[-1].distance_to(goal) < 0.05, "stairs path")
	var previous: Vector2 = start
	var max_slope: float = 0
	for current: Vector2 in route:
		_expect(paths.clear_segment(previous, current), "no obstacle between landings")
		var count: int = ceili(previous.distance_to(current) / 0.07)
		for i: int in range(count):
			var a: Vector2 = previous.lerp(current, float(i) / count)
			var b: Vector2 = previous.lerp(current, float(i + 1) / count)
			max_slope = maxf(max_slope, absf(paths.height(b) - paths.height(a)))
		previous = current
	_expect(max_slope < 0.08, "no gap in staircase")


func _piers(bridge: RailBridge) -> void:
	var active: ExpressTrain = bridge.get_node("Поезд")
	active.update_cars(bridge.stop, 1, 1.7)
	for i: int in range(4):
		var expected: float = (25.71 - 6.57 * i) / 210
		var point: Vector3 = Vector3(210 * sin(expected), 17.93, 210 * (cos(expected) - 1))
		var car: Node3D = active.vehicles[i]
		_expect(point.distance_to(car.position) < 0.12, "aligned at platform")
		_expect(absf(car.rotation.y - expected) < 0.01, "axle follows tangent")
	var landing: Boarding = bridge.get_node(bridge.boarding)
	var first: Vector3 = landing.marks[0].global_position
	active.spacing -= 0.55
	bridge.fit()
	active.update_cars(bridge.stop, 1, 1.7)
	var now: Vector3 = landing.marks[0].global_position
	_expect(first.distance_to(now) > 0.5, "changing spacing moves approach")
	var offset: Vector3 = active.vehicles[1].to_local(now)
	_expect(absf(offset.x) < 0.001 and absf(offset.z + landing.edge) < 0.01, "mark follows door")
	var support: RailPier = bridge.supports()[8]
	support.position.z -= 4.2
	bridge.fit()
	var joint: Vector3 = support.position + Vector3.UP * support.rail_height
	var distance: float = bridge.track.get_closest_offset(joint)
	active.update_cars(distance, 0, 0)
	_expect(active.vehicles[0].position.distance_to(joint) < 0.02, "train moves with support")
	var arch: Node3D = bridge.get_node("Пролёты/Пролёт9")
	var corner: Vector3 = arch.transform * Vector3(-6, 17.93, 0)
	_expect(corner.distance_to(joint) < 0.6, "arch reaches pier")


func _service(bridge: RailBridge) -> void:
	var service: RailService = RailService.new(bridge, null)
	service.express = true
	for i: int in range(260):
		service.advance(1.0 / 60, true)
	_expect(service.docked() and service.lead == bridge.stop, "call train")
	for i: int in range(900):
		service.advance(1.0 / 60, true)
	_expect(service.docked() and service.lead == bridge.stop, "wait for boarding")
	for i: int in range(45):
		service.advance(1.0 / 60, false)
	_expect(service.opening == 0 and service.lead > bridge.stop, "depart after closing")
	service.bring_back()
	_expect(service.docked() and service.hold == 8, "return train")


func _moved(old: SchoolPaths) -> void:
	var line: RailBridge = preload("res://game/places/railway.tscn").instantiate()
	line.position.z = 138
	var moved: RailPier = line.get_node("Опоры/Опора12")
	moved.position.x += 2.9
	var prior: Vector2 = SchoolPaths.flat(Vector3(5.99918, 0, 103.9143))
	var where: Vector2 = SchoolPaths.flat(line.transform * moved.position)
	var snap: PackedScene = PackedScene.new()
	_expect(snap.pack(line) == OK, "save a changed railway")
	var paths: SchoolPaths = SchoolPaths.new(null, snap)
	_expect(not old.can_step(prior) and paths.can_step(prior), "old pier released")
	_expect(
		not paths.can_step(where) and paths.can_step(where - Vector2.RIGHT * 2.9),
		"new pier position"
	)
	_expect(paths.takeoff(Vector2(0, 104)) and not paths.takeoff(Vector2(0, 138)), "shift airspace")
	_expect(
		paths.altitude(Vector2(0, 104)) < 24 and paths.altitude(Vector2(0, 138)) > 28,
		"shift flight threshold"
	)
	_expect(
		paths.can_step(Vector2(14, 94)) and not paths.can_step(Vector2(14, 128)),
		"shift staircase columns"
	)
	var target: Vector2 = SchoolPaths.flat(School.point(paths.site("station")))
	_expect(target.distance_to(Vector2(25.5, 123.4)) < 0.01, "station entrance follows viaduct")
	_expect(not paths.route(Vector2(2, 113), target).is_empty(), "route to moved entrance")
	root.add_child(line)
	_expect(
		is_zero_approx(line.camera_restriction(Vector3(0, 11, 104))), "release camera at old track"
	)
	_expect(line.camera_restriction(Vector3(0, 11, 138)) > 0.98, "short view below relocated track")
	_expect(is_zero_approx(line.camera_restriction(Vector3(0, 28, 138))), "full view above deck")
	line.rotation.y = PI / 2
	var close: Vector3 = line.to_global(
		line.track.sample_baked(line.length * 0.68) - Vector3.UP * 5
	)
	_expect(line.camera_restriction(close) > 0.98, "camera follows rotating arch")
	line.free()
