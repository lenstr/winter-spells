extends SceneTree

## The river without a player. Distances, collisions and the compass come
## from one curve, so a moved point must not leave a rock in the lane.
var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	call_deferred("_test")


func _test() -> void:
	var scene: RiverScene = (
		(load("res://game/river/river.tscn") as PackedScene).instantiate() as RiverScene
	)
	root.add_child(scene)
	var paths: RiverPaths = RiverPaths.new(scene)
	scene.plant(paths)
	var course: RiverCourse = scene.course
	var from: float = scene.distance_of(scene.spots["arrival"])
	var to: float = scene.distance_of(scene.spots["nymphadora"])
	_expect(absf(to - from - 150) < 0.1, "150 metres between the dungeon and the aunt")
	var upstream: float = scene.distance_of(scene.spots["headwaters"])
	_lane(paths, course, upstream, to)
	_banks(paths, course)
	_routes(paths, scene, upstream, to)
	_people(paths, scene, upstream, to)
	_saves()
	_palace()
	_checkpoints(upstream, from)
	scene.free()
	print("River failures ", failures)
	quit(1 if failures else 0)


func _lane(paths: RiverPaths, course: RiverCourse, from: float, to: float) -> void:
	var s: float = from
	while s < to - 8:
		for side: float in [-1.4, 0.0, 1.4]:
			_expect(paths.can_step(course.spot(s, side)), "open lane at %.0f, %.1f" % [s, side])
		var back: Vector2 = course.locate(course.spot(s, 2.0))
		_expect(absf(back.x - s) < 0.8 and absf(back.y - 2.0) < 0.2, "measure at %.0f" % s)
		s += 2


func _banks(paths: RiverPaths, course: RiverCourse) -> void:
	for i: int in range(0, 1030, 9):
		for side: int in [-1, 1]:
			var wide: float = course.width(i)
			_expect(
				not paths.can_step(course.spot(i, side * (wide + 1.6))), "bank at %d, %d" % [i, side]
			)


func _follows(paths: RiverPaths, start: Vector2, goal: Vector2, label: String) -> void:
	var path: PackedVector2Array = paths.route(start, goal)
	_expect(not path.is_empty() and path[-1].distance_to(goal) < 0.01, "route " + label)
	var here: Vector2 = start
	for point: Vector2 in path:
		_expect(paths.clear_segment(here, point), "clear route %s at %s" % [label, here])
		here = point


func _routes(paths: RiverPaths, scene: RiverScene, from: float, to: float) -> void:
	var course: RiverCourse = scene.course
	var hut: Vector2 = SchoolPaths.flat(scene.spots["nymphadora"].global_position)
	_follows(paths, course.spot(from), hut, "down the whole river")
	_follows(paths, hut, course.spot(from), "up the whole river")
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 5
	for i: int in range(40):
		var ends: Array[Vector2] = []
		while ends.size() < 2:
			var s: float = random.randf_range(from, to - 12)
			var at: Vector2 = course.spot(s, random.randf_range(-1, 1) * course.width(s))
			# A pocket between a stone and the bank has no way out for anyone.
			if not paths.can_step(at) or paths._approach(at, s, 1, 0).is_empty():
				continue
			ends.append(at)
		_follows(paths, ends[0], ends[1], "%d" % i)


func _people(paths: RiverPaths, scene: RiverScene, from: float, to: float) -> void:
	var kinds: PackedInt32Array = [0, 0, 0]
	for crab: RiverCrab in scene.crabs:
		kinds[crab.species] += 1
		_follows(paths, scene.course.spot(to - 20), crab.home, crab.name)
	for kind: int in range(3):
		_expect(kinds[kind] >= 3, "crabs of kind %d" % kind)
	_expect(scene.residents.size() >= 8, "residents")
	_expect(scene.reaches.size() == 7, "seven reaches")
	for i: int in range(1, scene.reaches.size()):
		_expect(scene.reaches[i].from == scene.reaches[i - 1].to, "reaches join at %d" % i)
	_expect(scene.signs.size() >= 12, "signs")
	var last: float = from
	for post: RiverSign in scene.signs:
		if post.measured:
			var s: float = scene.distance_of(post)
			_expect(s - last < 95, "a sign within sight of the previous one at %.0f" % s)
			# The arrow of the model looks along local -Z.
			var tip: Vector2 = SchoolPaths.flat(-post.global_basis.z)
			_expect(tip.dot(scene.course.along(s)) > 0.45, "arrow at %.0f points downstream" % s)
			last = s


func _saves() -> void:
	var save: Progress = Progress.new(0)
	save.friendship = "dive"
	save.rescue = "prison"
	_expect(not RiverJourney.waiting(save), "the cell comes first")
	for step: String in RiverJourney.STEPS:
		save.river_step = step
		_expect(RiverJourney.waiting(save), "resume at " + step)
	save.river_step = "surfaced"
	_expect(not RiverJourney.waiting(save), "the chapter is over")
	for state: String in ["waiting", "arrived", "read"]:
		save.river_letter = state
		var copy: Progress = Progress.decode(save.encode(), 0)
		_expect(copy.river_letter == state, "keep letter " + state)
	var legacy: Dictionary = save.encode()
	legacy.erase("riverLetter")
	var migrated: Progress = Progress.decode(legacy, 0)
	_expect(migrated.river_letter == "waiting", "the old ending receives a letter too")
	for step: String in ["bracelet", "gallery", "chamber", "return", "done"]:
		save.heist = step
		var restored: Progress = Progress.decode(save.encode(), 0)
		_expect(restored.heist == step, "palace checkpoint " + step)
		_expect(restored.reunited == (step == "done"), "handover required " + step)
	save.river_letter = "arrived"
	var early: Progress = Progress.decode(save.encode(), 0)
	_expect(early.heist.is_empty() and not early.reunited, "no bracelet before reading the letter")


func _palace() -> void:
	for inner: bool in [false, true]:
		var maze: PalaceMaze = PalaceMaze.new(inner)
		_expect(maze.watches.size() >= 5, "a full patrol in each wing")
		_expect(not maze.move(Vector2i.DOWN) and maze.turn == 0, "walls do not spend a turn")
		for watch: PalaceMaze.Patrol in maze.watches:
			for turn: int in range(watch.length * 2):
				_expect(maze.floor_at(watch.at(turn)), "guards stay in corridors")
		for turn: int in range(120):
			_expect(maze.start not in maze.lit and maze.gate not in maze.lit, "safe entrances")
			for watch: PalaceMaze.Patrol in maze.watches:
				_expect(watch.at(turn + 1) in maze.lit, "the lamp predicts the next step")
			maze.move(Vector2i.ZERO)
		maze.reset()
		_expect(maze.turn == 0 and maze.position == maze.start, "caught in the same wing")


func _checkpoints(origin: float, arrival: float) -> void:
	var save: Progress = Progress.new(0)
	save.friendship = "dive"
	save.rescue = "prison"
	for step: String in ["current", "aunt"]:
		save.river_step = step
		save.river_distance = arrival - origin - 80.0
		var legacy: Dictionary = save.encode()
		legacy.erase("riverCheckpoint")
		var old: Progress = Progress.decode(legacy, 0)
		_expect(RiverJourney.entry_station(old, origin, arrival) == arrival, "shortcut for old " + step)
		save.river_checkpoint = true
		for distance: float in [0.0, arrival - origin - 80.0]:
			save.river_distance = distance
			var copy: Progress = Progress.decode(save.encode(), 0)
			var station: float = RiverJourney.entry_station(copy, origin, arrival)
			_expect(is_equal_approx(station, origin + distance), "upstream stop for " + step)
	save.river_step = "surfaced"
	_expect(RiverJourney.entry_station(save, origin, arrival) == arrival, "dive from the farms")
