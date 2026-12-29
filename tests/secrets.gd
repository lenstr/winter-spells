extends SceneTree

## Geometry of the enchanted locks without a renderer. Every place where the
## player has to stand must be on the floor and within reach of the fixture.
var failures: int = 0
var paths: SchoolPaths
var wings: Campus


func _expect(condition: bool, reason: String) -> void:
	if not condition:
		print("FAIL ", reason)
		failures += 1


func _initialize() -> void:
	paths = SchoolPaths.new()
	wings = (load("res://game/scenes/wings.tscn") as PackedScene).instantiate() as Campus
	root.add_child(wings)
	await process_frame
	for portal: FacultyPortal in wings.portals:
		var riddle: SecretRiddle = portal.get_node_or_null(portal.riddle) as SecretRiddle
		_expect(riddle != null, "riddle of " + portal.house)
		if not riddle:
			continue
		riddle.setup(SecretVisitor.new())
		_expect(riddle.state == SecretRiddle.State.IDLE, "asleep " + portal.house)
		_approach(portal.house)
	_moth(wings.get_node("Skyways/Bridge_grove/Foyer/Lock/Riddle") as MothRiddle)
	_stars(wings.get_node("Skyways/Bridge_star/Foyer/Lock/Riddle") as StarRiddle)
	_pearl(wings.get_node("Skyways/Bridge_tide/Foyer/Lock/Riddle") as PearlRiddle)
	_corridor("West/WestSecret", 1)
	_corridor("East/EastSecret", 2)
	_ice(wings.get_node("West/WestSecret/Secret/Latch/Riddle") as IceRiddle)
	_sun(wings.get_node("East/EastSecret/Secret/Latch/Riddle") as SunRiddle)
	print("5 locks, failures ", failures)
	wings.queue_free()
	await process_frame
	quit(1 if failures else 0)


func _floor(node: Node3D, at: Vector3) -> bool:
	return paths.can_step(SchoolPaths.flat(node.to_global(at)))


## The new fixtures leave the way from the yard to every door open.
func _approach(house: String) -> void:
	var start: Vector2 = SchoolPaths.flat(paths.spawns[0])
	var door: Vector2 = SchoolPaths.flat(School.point(paths.waypoints[house]))
	_expect(not paths.route(start, door).is_empty(), "way to " + house)


func _near(node: Node3D, at: Vector3, reach: float) -> bool:
	for ring: float in [0.45, 0.7]:
		for i: int in range(16):
			var angle: float = TAU * i / 16
			var step: Vector3 = Vector3(cos(angle), 0, sin(angle)) * reach * ring
			if _floor(node, Vector3(at.x, 0, at.z) + step):
				return true
	return false


func _moth(riddle: MothRiddle) -> void:
	_expect(riddle._buds.size() == 2, "two moonflowers")
	_expect(_near(riddle, riddle.lamp.position, 2.5), "stand by the lantern")
	for i: int in range(1, 4):
		_expect(_near(riddle, riddle.home(i), riddle.bud_reach), "rest beside flower %d" % i)
	_expect(riddle.calm_speed > 4.3 and riddle.calm_speed < 7, "a walk is calm, a run is not")


func _stars(riddle: StarRiddle) -> void:
	for place: int in range(riddle._stances.size()):
		_expect(_floor(riddle, riddle._stances[place].position), "stance on the carpet")
		for shape: int in range(StarRiddle.figures.size()):
			riddle.figure = shape
			riddle._hang(place)
			var eye: Vector3 = riddle.solution()
			for i: int in range(5):
				var spot: Vector3 = riddle._project(eye, riddle._places[i])
				_expect(spot.distance_to(riddle.socket(i)) < 0.001, "ray through the star")
				_expect(riddle._places[i].z < eye.z - 1.2, "star ahead of the visitor")
			for side: Vector3 in [Vector3.LEFT, Vector3.RIGHT]:
				var worst: float = 0
				for i: int in range(5):
					var spot: Vector3 = riddle._project(eye + side, riddle._places[i])
					worst = maxf(worst, spot.distance_to(riddle.socket(i)))
				_expect(worst > riddle.tolerance, "one step aside scatters the figure")


func _pearl(riddle: PearlRiddle) -> void:
	for i: int in range(riddle.shells.size()):
		var at: float = riddle.shells[i] * riddle._length
		_expect(_near(riddle, riddle.place(at), riddle.reach), "stand by shell %d" % i)
		if i > 0:
			_expect(riddle.shells[i] > riddle.shells[i - 1], "shells follow the stream")
		var speed: float = (riddle._length + 2.0) / riddle.flood_seconds
		var seconds: float = (riddle.window.x + riddle.window.y) / speed / 1.3
		_expect(seconds > 0.4, "enough time to push on the fastest tide")


func _corridor(place: String, mask: int) -> void:
	var latch: Node3D = wings.get_node(place + "/Secret/Latch")
	var here: Vector2 = SchoolPaths.flat(latch.to_global(Vector3(0, 0, 1.97)))
	var beyond: Vector2 = SchoolPaths.flat(latch.to_global(Vector3(0, 0, -2.6)))
	_expect(paths.route(here, beyond, 0).is_empty(), "locked " + place)
	_expect(not paths.route(here, beyond, mask).is_empty(), "open " + place)


func _ice(riddle: IceRiddle) -> void:
	for i: int in range(24):
		riddle.reset()
		var sorted: Array[int] = riddle.order.duplicate()
		_expect(sorted != [0, 1, 2, 3] and sorted != [3, 2, 1, 0], "not already in order")
		sorted.sort()
		_expect(sorted == [0, 1, 2, 3], "four different icicles")
	for hook: Marker3D in riddle._hooks:
		_expect(_floor(riddle, Vector3(hook.position.x, 0, 1.9)), "stand in front of an icicle")
	for i: int in range(3):
		_expect(IceRiddle.LENGTHS[i + 1] - IceRiddle.LENGTHS[i] > 0.2, "visibly longer")
		_expect(IceRiddle.NOTES[i + 1] < IceRiddle.NOTES[i], "longer sounds lower")


func _sun(riddle: SunRiddle) -> void:
	for sun: SecretProp in riddle._suns:
		var gap: float = absf(riddle.track(sun.position.x) - sun.position.y)
		_expect(gap < 0.05, "spot runs through every sun")
		_expect(absf(atan2(sun.position.x, 1.9)) < 0.8, "sun within a glance")
