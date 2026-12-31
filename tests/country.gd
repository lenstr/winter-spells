extends SceneTree

var failures: int = 0
var school: SchoolPaths
var campus: Campus
var paths: CountryPaths


func _initialize() -> void:
	_run.call_deferred()


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _run() -> void:
	school = SchoolPaths.new()
	school.prepare()
	campus = preload("res://game/scenes/country.tscn").instantiate()
	root.add_child(campus)
	paths = CountryPaths.new(campus, school)
	_staging()
	_school_end()
	_check_roads()
	_check_strolls()
	_check_yards()
	_check_trees()
	_check_edits()
	campus.free()
	print("Country route and scenery failures ", failures)
	quit(1 if failures else 0)


func _staging() -> void:
	var band: SchoolSector = campus.sector("cliff0")
	var at: Vector3 = band.global_position
	band.stream(at, 0, Time.get_ticks_usec() - 1)
	_expect(band.cursor == 0 and not band.visible, "expired loading slice defers even nearby art")
	band.stream(at, 1)
	_expect(band.visible and band.cursor == band.pieces.size(), "live camera sees a complete slope")
	band.stream(at + Vector3.RIGHT * 1800, 0)
	_expect(not band.visible and band.cursor == 0, "release hidden fields")


func _school_end() -> void:
	_expect(paths.spawn_yaw == school.spawn_yaw, "retain home orientation")
	_expect(paths.site("yard") == school.site("yard"), "courtyard from intercity grid")
	for hall: NorthPlan.Room in NorthPlan.rooms():
		_expect(paths.road.region(hall.at) == 0, "campus boundary " + hall.title)
		_expect(paths.zone(hall.at) == hall.zone(), "intercity map " + hall.title)
	for id: int in range(SpirePlan.NAMES.size()):
		var centre: Vector2 = SpirePlan.centre(id)
		_expect(paths.road.region(centre) == 0, "campus boundary " + SpirePlan.NAMES[id])
		_expect(paths.zone(centre) == "spire%d" % id, "intercity map " + SpirePlan.NAMES[id])
	for index: int in range(4):
		var id: String = School.HOUSES[index]
		var inside: String = id + "_inside"
		_expect(paths.waypoints.has(inside), "suite marker " + id)
		var point: Vector2 = SchoolPaths.flat(School.point(school.waypoints[inside]))
		var region: SceneLayout.Shape = paths.surface(point, 4 << index)
		_expect(region and region.zone == "lounge", "suite floor " + id)


func _check_roads() -> void:
	var bridges: int = 0
	var lights: int = 0
	for part: CountryRoad.Span in paths.road.sections:
		if not part.bridge:
			continue
		bridges += 1
		var point: Vector3 = part.sample((part.start + part.end) * 0.5)
		var center: Vector2 = SchoolPaths.flat(point)
		var rail: Vector3 = point + Vector3(0, 1.42, part.width)
		_expect(
			paths.can_step(center) and absf(paths.height(center) - point.y) < 0.001,
			"walk on " + part.source.model
		)
		_expect(
			not paths.can_step(SchoolPaths.flat(rail)) and paths.lens_blocked(rail, 0),
			"rail clearance"
		)
		_expect(not paths.takeoff(center), "no landing on bridge")
		for child: Node in part.source.get_children():
			if child is WorldPiece:
				lights += 1
	_expect(bridges == 7 and lights == 48, "seven wooden bridges and 48 lanterns")
	var yard: Vector2 = SchoolPaths.flat(School.point(school.site("yard")))
	var sea: Vector2 = SchoolPaths.flat(School.point(paths.town_paths(1).waypoints.walk_arrival))
	for direction: int in range(2):
		var origin: Vector2 = yard if direction == 0 else sea
		var goal: Vector2 = sea if direction == 0 else yard
		var line: PackedVector2Array = paths.route(origin, goal)
		_expect(line.size() > 720, "long hike")
		var bad: int = 0
		for point: Vector2 in line:
			if not paths.clear_segment(origin, point):
				bad += 1
			origin = point
		_expect(bad == 0 and origin.distance_to(goal) < 0.01, "continuous path in both directions")
	for i: int in range(paths.road.gates.size()):
		var gate: Vector2 = paths.road.gates[i]
		var side: Vector2 = gate + Vector2.DOWN * (10.3 if i == 0 else 3.1)
		_expect(paths.can_step(gate), "gate " + str(i))
		_expect(
			not paths.clear_segment(side - Vector2.RIGHT, side + Vector2.RIGHT),
			"no bypass of gate " + str(i)
		)
	var point: Vector2 = SchoolPaths.flat(paths.road.at(289))
	var distance: float = 0
	for i: int in range(285):
		var next: Vector2 = paths.slide(point, Vector2.RIGHT * 0.2)
		distance += point.distance_to(next)
		point = next
	_expect(
		absf(distance - 57) < 0.36 and absf(paths.road.at(point.x).z - point.y) < 0.07,
		"constant-speed road following"
	)
	var grassy: int = 0
	var wet: int = 0
	for x: int in range(201, 1120, 7):
		for z: int in range(-95, 109, 6):
			var at: Vector2 = Vector2(x, z)
			if absf(paths.road.at(x).z - z) < 3:
				continue
			var soil: float = paths.terrain.ground(at)
			if soil < paths.terrain.river_height(at) - 0.25:
				wet += 1
				if paths.can_step(at):
					var level: float = paths.terrain.river_height(at)
					_expect(paths.height(at) >= level, "stay at the surface " + str(at))
					if paths.immersion(at) > 0:
						_expect(paths.flags(at) & SchoolPaths.LAKE != 0, "swim in the river")
						_expect(not paths.takeoff(at), "no takeoff from the water")
			elif paths.can_step(at):
				grassy += 1
	_expect(wet > 300 and grassy > 1200, "water and passable banks")
	var landing: Marker3D = campus.get_node("Выход из реки")
	var bank: Vector2 = SchoolPaths.flat(landing.global_position)
	var pool: Vector2 = bank + Vector2.UP * 5
	_expect(paths.immersion(bank) == 0 and paths.immersion(pool) > 0.9, "a dry bank and deep water")
	_expect(paths.clear_segment(bank, pool), "wade into the current")
	_expect(paths.clear_segment(pool, bank), "climb out again")
	print("Open fields ", grassy, ", river ", wet, ", bridges ", bridges)


func _check_strolls() -> void:
	var visits: int = 0
	_expect(campus.posts.size() == 21, "21 travellers")
	for member: ResidentPost in campus.posts:
		var plan: Outing = member.get_parent().get_parent() as Outing
		_expect(plan and plan.reply and plan.question, "follow-up " + member.full_name)
		var stops: Array[WalkStop] = plan.stops(false)
		var previous: Vector2
		for i: int in range(stops.size()):
			var stop: WalkStop = stops[i]
			var point: Vector2 = SchoolPaths.flat(stop.global_position)
			_expect(paths.can_step(point), member.full_name + " " + str(i) + " at " + str(point))
			_expect(stop.wait_seconds > 0 and stop.line, "waiting with dialogue")
			if i:
				var path: PackedVector2Array = paths.route(previous, point)
				_expect(
					path and path[-1].distance_to(point) < 0.01,
					"connect " + member.full_name + " " + str(i)
				)
				for turn: Vector2 in path:
					_expect(
						paths.clear_segment(previous, turn),
						member.full_name + " walks through " + str(turn)
					)
					previous = turn
			previous = point
			visits += 1
	_expect(visits == 80, "80 places to pause")


func _check_yards() -> void:
	var pens: int = 0
	var houses: int = 0
	var animals: int = 0
	for i: int in range(9):
		var farm: SchoolSector = campus.sector("farm" + str(i))
		farm.stream(farm.global_position, 999)
		for piece: WorldPiece in farm.pieces:
			if piece is Farmhouse:
				houses += 1
				_expect(not paths.can_step(SchoolPaths.flat(piece.global_position)), "solid house")
			if piece is Pasture:
				var pen: Pasture = piece as Pasture
				pens += 1
				animals += pen.animals.size()
				_expect(
					not paths.can_step(SchoolPaths.flat(pen.global_position)), "stay outside fence"
				)
				_expect(
					pen.animals.size() == (8 if pen.stock == Pasture.Stock.COW else 10), "stock"
				)
				for n: int in range(36):
					pen.graze(n * 0.73)
					for j: int in range(pen.animals.size()):
						var pose: Transform3D = pen.bodies.get_instance_transform(j)
						_expect(
							absf(pose.origin.x) < 13.4 and absf(pose.origin.z) < 7.8,
							"herd in bounds"
						)
		farm.stream(farm.global_position + Vector3.RIGHT * 1800, 999)
	_expect(houses == 33 and animals == 82 and pens == 9, "farm inventory")
	print("Farmers ", campus.posts.size(), ", cottages ", houses, ", grazing ", animals)


func _check_trees() -> void:
	var count: int = 0
	for i: int in range(12):
		var template: PackedScene = load("res://game/country/trees%d.tscn" % i)
		var grove: RoadGrove = template.instantiate() as RoadGrove
		var first: RoadTree = grove.get_child(0) as RoadTree
		var before: Vector3 = first.position
		var next: Vector3 = Vector3(0, 2, 300)
		var compiled: RoadGrove = RoadGrove.new()
		compiled.read_batches(grove.export_batches())
		root.add_child(compiled)
		count += compiled.tree_count
		_expect(compiled.blocks(before, 0.3), "solid tree from compiled geometry")
		compiled.free()
		first.position = next
		var after: RoadGrove = RoadGrove.new()
		after.read_batches(grove.export_batches())
		root.add_child(after)
		_expect(
			not after.blocks(before, 0.2) and after.blocks(next, 0.2), "relocate tree " + str(i)
		)
		after.free()
		grove.free()
	_expect(count == 8586, "full forest")
	print("Batched trees ", count)


func _check_edits() -> void:
	var farm: SchoolSector = campus.sector("farm2")
	var house: Farmhouse = farm.get_node("Дом1")
	var before: Vector2 = SchoolPaths.flat(house.global_position)
	var shift: Vector3 = Vector3(0, 0, 45)
	house.position += shift
	house.rotation.y += 1.2
	var after: Vector2 = SchoolPaths.flat(house.global_position)
	var updated: CountryPaths = CountryPaths.new(campus, school)
	_expect(
		updated.can_step(before) and not updated.can_step(after), "house collision follows edit"
	)
	var bridge: RoadRibbon = campus.sector("bridge2").get_node("Дорожное полотно")
	var old: Vector3 = paths.road.at(305)
	bridge.position.y += 2
	updated = CountryPaths.new(campus, school)
	_expect(
		absf(updated.height(SchoolPaths.flat(old)) - old.y - 2) < 0.01, "automatic bridge height"
	)
