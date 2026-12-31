extends SceneTree

## Storeys and turning flights of the tall halls, without a picture. Every
## stop must meet two galleries, and every gallery must have a way out.
var paths: SchoolPaths
var engine: StairEngine
var failures: int = 0


func _expect(ok: bool, text: String) -> void:
	if not ok:
		failures += 1
		print("FAIL ", text)


func _initialize() -> void:
	var started: int = Time.get_ticks_msec()
	paths = SchoolPaths.new()
	engine = paths.machine()
	_expect(engine != null, "the school has turning flights")
	if engine:
		_entrances()
		_stops()
		_posts()
		_layers()
		_residents()
		_exits()
		_sharing()
		_descent()
	print("Galleries, failed ", failures, ", ", Time.get_ticks_msec() - started, " ms")
	quit(1 if failures else 0)


## The archive keys describe the original models. In the school, the
## stairs are now to the right of the entrance and the clock to the left.
func _entrances() -> void:
	var hall: Vector2 = SchoolPaths.flat(School.point(paths.site("hall")))
	var sectors: Array[String] = ["keep_west", "keep_east", "keep_parlour"]
	var angles: Array[float] = [-0.82, 0.82, PI]
	for i: int in range(sectors.size()):
		var stop: Dictionary = paths.stop(15 + i)
		var foot: Vector2 = SchoolPaths.flat(School.point(stop))
		_expect(paths.zone(foot) == sectors[i], "compass reaches " + sectors[i])
		_expect(foot.x > 0 if i == 0 else foot.x < 0, "side of " + sectors[i])
		var angle: float = angle_difference(angles[i], School.number(stop.angle))
		_expect(absf(angle) < 0.001, "look into " + sectors[i])
		_expect(not paths.route(hall, foot).is_empty(), "walk from the hall to " + sectors[i])
		_expect(not paths.route(foot, hall).is_empty(), "return from " + sectors[i])


## The thin corner columns can fill the screen during a quarter turn.
func _posts() -> void:
	for hall: String in ["east", "west"]:
		var scene: PackedScene = load("res://game/rooms/keep_%s.tscn" % hall) as PackedScene
		var section: Node = scene.instantiate()
		var columns: StaticBody3D = section.get_node("Hall/Shell/Columns")
		_expect(columns.collision_layer & SceneLayout.LENS != 0, hall + " posts block the camera")
		_expect(columns.collision_layer & SceneLayout.ACTOR != 0, hall + " posts block the pupil")
		section.free()


## Bring a wheel to one of its stops and leave it there.
func _bring(wheel: StairEngine.Wheel, stop: int) -> void:
	for i: int in range(400):
		if wheel.docked(stop):
			return
		wheel.request(stop)
		engine.advance(0.1)
	_expect(false, "%s never reaches stop %d" % [wheel.key, stop])


func _stops() -> void:
	_expect(engine.spans.size() == 5 and engine.docks.size() == 19, "five flights, 19 gates")
	for dock: StairEngine.Dock in engine.docks:
		_expect(not dock.stops.is_empty(), "gate %s on %d is served" % [dock.centre, dock.level])
	for link: StairEngine.Link in engine.links:
		for end: int in range(2):
			var at: Vector2 = link.foot if end == 0 else link.head
			var level: int = link.low if end == 0 else link.high
			_expect(
				paths.can_step(at, StairEngine.LEVELS[level]),
				"floor beside %s, storey %d" % [at, level]
			)
		if not link.span:
			continue
		_bring(link.span.wheel, link.stop)
		# Walk the whole flight in small steps with the ordinary rules.
		var mask: int = StairEngine.LEVELS[link.low]
		var at: Vector2 = link.foot
		var ground: float = paths.height(at, mask)
		var reached: bool = true
		for aim: Vector2 in link.span.crossing(link.foot, link.head):
			while at.distance_to(aim) > 0.02 and reached:
				var next: Vector2 = paths.slide(at, (aim - at).limit_length(0.07), mask)
				if next.distance_to(at) < 0.01:
					reached = false
					break
				at = next
				mask = paths.settle(at, mask)
				var height: float = paths.height(at, mask)
				if absf(height - ground) > 0.12:
					_expect(false, "step of %.2f m at %s" % [height - ground, at])
				ground = height
		var top: float = engine.base + link.high * StairEngine.STOREY
		_expect(
			reached and absf(ground - top) < 0.01,
			"cross %s at stop %d, ends at %s %.2f" % [link.span.key, link.stop, at, ground]
		)
		_expect(mask == StairEngine.LEVELS[link.high], "leave the flight on its upper storey")


## A turning flight may pass above another. Neither can lift a walker.
func _layers() -> void:
	for turn: int in range(60):
		engine.advance(0.7)
		for span: StairEngine.Span in engine.spans:
			for i: int in range(24):
				var at: Vector2 = span.centre + Vector2.from_angle(TAU * i / 24) * (1.4 + (i % 5))
				var ground: float = paths.height(at, 0)
				_expect(ground < engine.base + 1.11, "ground floor below %s" % span.key)
				for level: int in range(1, 4):
					var mask: int = StairEngine.LEVELS[level]
					var tile: SceneLayout.Shape = paths.surface(at, mask)
					if tile and tile.flags & SceneLayout.ACTOR:
						var gap: float = tile.level(at) - engine.base - level * StairEngine.STOREY
						_expect(absf(gap) < 2.51, "storey %d at %s" % [level, at])
	for wheel: StairEngine.Wheel in engine.wheels:
		_bring(wheel, 0)
	for dock: StairEngine.Dock in engine.docks:
		var at: Vector2 = dock.centre - dock.inward * 1.6
		var mask: int = StairEngine.LEVELS[dock.level]
		_expect(dock.open or not paths.can_step(at, mask), "no step into the open well")


## Pupils, teachers and the compass below use the old network only.
func _residents() -> void:
	var yard: Vector2 = SchoolPaths.flat(School.point(paths.site("yard")))
	for i: int in range(5):
		var goal: Vector2 = SchoolPaths.flat(School.point(paths.stop(i)))
		var route: PackedVector2Array = paths.route(yard, goal)
		_expect(not route.is_empty(), "class %d from the yard" % i)
		var here: Vector2 = yard
		for point: Vector2 in route:
			for k: int in range(1, 40):
				var at: Vector2 = here.lerp(point, k / 40.0)
				if at.y < -48.5 and at.y > -66:
					_expect(absf(at.x) < 2.1, "route to class %d stays on the stair" % i)
			here = point
	for y: float in [-61.5, -63.0, -65.0]:
		for side: float in [-1.0, 1.0]:
			var edge: Vector2 = Vector2(side * 1.4, y)
			_expect(paths.can_step(edge), "landing %s" % edge)
			_expect(
				not paths.clear_segment(edge, edge + Vector2(side * 2.4, 0)),
				"nobody falls from the landing at %s" % edge
			)
			_expect(
				paths.clear_segment(edge, edge + Vector2(side * 2.4, 0), StairEngine.LEVELS[1]),
				"open gallery beside the landing at %s" % edge
			)


## Every separate balcony has a route home for every position of the
## flights. It either starts at once or names the flight to wait for.
func _exits() -> void:
	var hall: Vector2 = SchoolPaths.flat(School.point(paths.site("hall")))
	var routes: GalleryRoutes = paths.galleries
	var west: StairEngine.Wheel = engine.wheel("west")
	var east: StairEngine.Wheel = engine.wheel("east")
	var islands: Array[int] = []
	for level: int in range(1, 4):
		var storey: GalleryRoutes.Storey = routes._storey(level)
		var samples: Dictionary[int, Vector2] = {}
		var count: Dictionary[int, int] = {}
		for cell: Vector2i in storey.islands:
			var id: int = storey.islands[cell]
			count[id] = count.get(id, 0) + 1
			if not samples.has(id):
				samples[id] = Vector2(cell) * GalleryRoutes.STEP
		islands.append(samples.size())
		for id: int in samples:
			_expect(count[id] > 6, "no unreachable sliver at %s, storey %d" % [samples[id], level])
			for stop: int in range(3):
				_bring(west, stop)
				_bring(east, stop % 2)
				var mask: int = paths.settle(samples[id], StairEngine.LEVELS[level])
				var route: PackedVector2Array = paths.route(samples[id], hall, mask)
				_expect(
					not route.is_empty(),
					"way out of balcony %s, storey %d, stop %d" % [samples[id], level, stop]
				)
				var link: StairEngine.Link = paths.awaited()
				if link:
					_bring(link.span.wheel, link.stop)
					var later: PackedVector2Array = paths.route(samples[id], hall, mask)
					_expect(
						not later.is_empty() and paths.awaited() != link, "the awaited flight helps"
					)
	print("Balconies on three storeys ", islands)
	_expect(islands[1] > 1 and islands[2] > 1, "some balconies are only reached by a flight")


## Two views advance one castle. A pause of either does not stop or rush it.
func _sharing() -> void:
	var before: float = engine.time
	for i: int in range(120):
		engine.tick(0, 1.0 / 60)
		engine.tick(1, 1.0 / 60)
	_expect(absf(engine.time - before - 2) < 0.12, "one clock for two players")
	before = engine.time
	for i: int in range(120):
		engine.tick(1, 1.0 / 60)
	_expect(absf(engine.time - before - 2) < 0.12, "one player keeps the clock")
	for i: int in range(120):
		engine.tick(0, 1.0 / 60)
	_expect(absf(engine.time - before - 4) < 0.25, "the other player takes over")


## The camera and the wand meet the same floors as the feet.
func _descent() -> void:
	var centre: Vector2 = Vector2(17.1, -53.26)
	for level: int in range(4):
		var mask: int = StairEngine.LEVELS[level]
		var at: Vector2 = centre + Vector2(-7.4, 0)
		var y: float = engine.base + level * StairEngine.STOREY
		if not paths.can_step(at, mask):
			continue
		_expect(absf(paths.height(at, mask) - y) < 0.01, "height of storey %d" % level)
		_expect(
			paths.surface_blocks_eye(Vector3(at.x, y - 0.4, at.y), mask),
			"floor %d is solid" % level
		)
		_expect(
			not paths.surface_blocks_eye(Vector3(at.x, y + 2, at.y), mask), "room above %d" % level
		)
