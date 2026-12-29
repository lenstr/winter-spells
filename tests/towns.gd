extends SceneTree

var failures: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _run() -> void:
	for number: int in range(TownVisit.STOPS.size()):
		_stage(number)
		var town: Campus = TownVisit.STOPS[number].instantiate()
		root.add_child(town)
		var paths: SchoolPaths = SchoolPaths.new(null, null, town, SchoolPaths.STEP)
		_check_grid(paths)
		var sites: Array[String] = paths.map_keys()
		_expect(sites.size() == (9 if number == 0 else 7), "all destinations")
		for first: String in sites:
			var origin: Vector2 = SchoolPaths.flat(School.point(paths.site(first)))
			_expect(paths.can_step(origin), "walkable " + first)
			for last: String in sites:
				if last != first:
					var finish: Vector2 = SchoolPaths.flat(School.point(paths.site(last)))
					var path: PackedVector2Array = paths.route(origin, finish)
					_expect(path and path[-1].distance_to(finish) < 0.05, first + " → " + last)
		for index: int in range(4):
			town.set_season(index)
			for source: WorldPiece in town.pieces:
				if source.variants and source.get_parent() is not BatchedScenery:
					_expect(
						source.art and source.art.name == source.variants[index],
						"season " + str(source.get_path())
					)
		_excursion(town, paths)
		if number == 0:
			_shops(town, paths)
		else:
			_seaside(town, paths)
		town.free()
	print("Two towns, 114 walking routes and editable landmarks, failures ", failures)
	quit(1 if failures else 0)


func _stage(number: int) -> void:
	var destination: PackedScene = TownVisit.STOPS[number]
	var dock: Node3D = Node3D.new()
	root.add_child(dock)
	var pending: SceneryQueue = SceneryQueue.new(destination, number, 1)
	var cold: Campus = pending.take()
	_expect(not cold.is_inside_tree() and not pending.paths, "skip before prefetch")
	cold.free()
	pending = SceneryQueue.new(destination, number, 1)
	for step: int in range(500):
		pending.warm(dock)
		if pending.ready():
			break
	_expect(pending.ready() and not pending.street.visible, "hidden town prepared")
	_expect(pending.paths and pending.paths._network, "routes preloaded")
	var town: Campus = pending.take()
	_expect(town.get_parent() == dock and town.preview_season == 1, "one winter scene")
	pending = null
	_expect(is_instance_valid(town) and not town.is_queued_for_deletion(), "transfer ownership")
	town.free()
	dock.free()


func _excursion(town: Campus, paths: SchoolPaths) -> void:
	var tour: TourRoute = town.find_children("*", "TourRoute", true, false)[0] as TourRoute
	var boarding: Vector3 = School.point(paths.site(tour.destination))
	var start: Vector3 = tour.transport.global_position
	_expect(tour.entry.contains(boarding), "send the hero to the boarding volume")
	var shift: Vector3 = Vector3(6, 0, 0)
	var base: Node3D = tour.get_parent_node_3d()
	base.position += shift
	paths = SchoolPaths.new(null, null, town, SchoolPaths.STEP)
	var next: Vector3 = School.point(paths.site(tour.destination))
	_expect(
		(
			(next - boarding).is_equal_approx(shift)
			and tour.entry.contains(next)
			and not tour.entry.contains(boarding)
		),
		"landing and trigger travel with pier"
	)
	_expect(
		tour.transport.global_position.distance_to(start + shift) < 0.002,
		"vehicle follows destination"
	)
	var max_delta: float = 0
	for rate: int in [12, 30, 60, 120]:
		var steps: int = roundi(tour.duration * rate)
		var previous: Vector3 = start + shift
		var distance: float = 0
		for i: int in range(steps + 1):
			var t: float = float(i) / steps
			var fraction: float = t - sin(t * TAU) / TAU
			if tour.journey == TourRoute.Journey.LAUNCH:
				var passage: float = tour.duration - TownTrip.BOARDING * 2
				var time: float = clampf(i / float(rate) - TownTrip.BOARDING, 0, passage)
				fraction = TownTrip._distance(time, passage, TownTrip.RAMP)
			tour.sample(fraction)
			var at: Vector3 = tour.transport.global_position
			max_delta = maxf(max_delta, previous.distance_to(at) * rate)
			distance += previous.distance_to(at)
			previous = at
		_expect(
			absf(distance - tour.length) < 0.64 and previous.distance_to(start + shift) < 0.002,
			"same home and arc length at %d Hz" % rate
		)
	_expect(max_delta < 23, "no jumps at segment boundaries")
	base.position -= shift
	tour.sample(0)


func _shops(town: Campus, paths: SchoolPaths) -> void:
	var seller: ResidentPost
	for source: ResidentPost in town.posts:
		if source.identity == 4:
			seller = source
	var shop: Node3D = town.get_node("Чайная")
	var origin: Vector3 = School.point(paths.site("tea"))
	_expect(seller and seller.can_serve(origin), "inside cafe")
	var before: Vector3 = seller.global_position
	shop.position.z += 6.0
	paths = SchoolPaths.new(null, null, town, SchoolPaths.STEP)
	var target: Vector3 = School.point(paths.site("tea"))
	_expect(not seller.can_serve(origin) and seller.can_serve(target), "counter area follows door")
	_expect(
		seller.global_position.distance_to(before + Vector3.BACK * 6) < 0.01,
		"tea master follows room"
	)
	_expect(paths.can_step(SchoolPaths.flat(target)), "shifted customer spot is walkable")
	var bed: WorldPiece = town.get_node("Сад бабочек/Клумба1")
	var butterflies: Butterflies = bed.get_node("Бабочки")
	var point: Vector2 = SchoolPaths.flat(bed.global_position)
	_expect(not paths.can_step(point), "garden bed")
	bed.position += Vector3.BACK * 5
	var changed: SchoolPaths = SchoolPaths.new(null, null, town, SchoolPaths.STEP)
	_expect(
		(
			changed.can_step(point)
			and not changed.can_step(SchoolPaths.flat(butterflies.global_position))
		),
		"garden bed and butterflies"
	)


func _seaside(town: Campus, paths: SchoolPaths) -> void:
	var beacon: WorldPiece = town.get_node("Набережная/Маяк/Башня")
	var lamp: WorldPiece = town.get_node("Набережная/Фонари/Фонарь7")
	var bench: WorldPiece = town.get_node("Набережная/Скамьи/Скамья3")
	var old: Vector3 = lamp.bulb_position(lamp.fixtures[0])
	var start: Vector2 = SchoolPaths.flat(bench.global_position)
	var shift: Vector3 = Vector3(4.5, 0, 0)
	_expect(
		(
			not paths.can_step(start)
			and paths.lens_blocked(bench.global_position + Vector3.UP * 0.4, 0)
		),
		"bench and lens"
	)
	_expect(beacon.fixtures and beacon.get_node("Луч") is TownMotion, "light and beam")
	bench.position += shift
	lamp.position += shift
	var next: SchoolPaths = SchoolPaths.new(null, null, town, SchoolPaths.STEP)
	var end: Vector2 = SchoolPaths.flat(bench.global_position)
	_expect(next.can_step(start) and not next.can_step(end), "moved bench")
	_expect(
		not next.lens_blocked(bench.global_position - shift + Vector3.UP * 0.4, 0),
		"old bench frees camera"
	)
	_expect(
		lamp.bulb_position(lamp.fixtures[0]).distance_to(old + shift) < 0.001, "moved dock lamp"
	)


func _check_grid(paths: SchoolPaths) -> void:
	var began: int = Time.get_ticks_usec()
	paths.prepare()
	print("Local grid ", paths._region.size, " ", (Time.get_ticks_usec() - began) * 0.001, " ms")
	var network: AStarGrid2D = paths._network
	var mismatches: int = 0
	for x: int in range(network.region.position.x, network.region.end.x):
		for z: int in range(network.region.position.y, network.region.end.y):
			var cell: Vector2i = Vector2i(x, z)
			var point: Vector2 = Vector2(cell) * paths._step
			var standard: bool = paths.layout._solid_at(
				point, 0, paths._base_flags, paths._base_height
			)
			if standard != network.is_point_solid(cell):
				mismatches += 1
				if mismatches <= 3:
					print("Cell ", point, " expected solid ", standard)
	_expect(mismatches == 0, "grid agrees with direct collisions: %d mismatches" % mismatches)
