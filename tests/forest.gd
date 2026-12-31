extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	for i: int in range(3):
		_rounds(i)
	var paths: SchoolPaths = SchoolPaths.new()
	var entrance: Vector2 = SchoolPaths.flat(School.point(paths.site("forest")))
	var here: Vector2 = entrance
	for key: String in ["glade0", "hollow", "glade1", "glade2", "glade4", "glade3", "glade5"]:
		var stop: Vector2 = SchoolPaths.flat(School.point(paths.waypoints[key]))
		_expect(paths.can_step(stop), "clear " + key)
		var walk: PackedVector2Array = paths.route(here, stop)
		_expect(not walk.is_empty(), "reach " + key)
		for point: Vector2 in walk:
			_expect(paths.clear_segment(here, point), "walkable stretch to " + key)
			here = point
	_expect(paths.altitude(here) >= 26, "canopy clearance")
	_expect(not paths.route(here, entrance).is_empty(), "return to arch")
	_move_trunk(paths)
	print("Forest routes, spells and parries, failures ", failures)
	quit(1 if failures else 0)


func _move_trunk(paths: SchoolPaths) -> void:
	var scene: PackedScene = preload("res://game/places/forest.tscn")
	var forest: ForestGlade = scene.instantiate() as ForestGlade
	forest.position = Vector3(-60, 0, 270)
	var trunk: WorldPiece = forest.get_node("Woods/Oak001")
	var before: Vector3 = forest.transform * trunk.position
	_expect(not paths.can_step(SchoolPaths.flat(before)), "oak blocks path")
	trunk.position = Vector3(20, 1, -17)
	var after: Vector3 = forest.transform * trunk.position
	_expect(paths.can_step(SchoolPaths.flat(after)), "clear trail")
	var next: PackedScene = PackedScene.new()
	_expect(next.pack(forest) == OK, "save oak placement")
	var updated: SchoolPaths = SchoolPaths.new(null, next)
	_expect(updated.can_step(SchoolPaths.flat(before)), "no stale tree")
	_expect(not updated.can_step(SchoolPaths.flat(after)), "obstacle moved")
	forest.free()


func _rounds(index: int) -> void:
	var duel: Duel = Duel.new(index)
	duel.advance(90)
	_expect(duel.phase == Duel.Phase.CHOICE and not duel.cast(), "peace before reply")
	duel.start()
	var time: float = duel.flight()
	for i: int in range(3):
		duel.advance(duel.windup())
		duel.advance(duel.flight())
		_expect(duel.misses == i + 1 and duel.phase == Duel.Phase.HURT, "miss")
		_expect(duel.flight() > time and not duel.cast(), "more time")
		time = duel.flight()
		duel.advance(1.25)
	_expect(duel.phase == Duel.Phase.LOST, "lose")
	duel.start()
	_expect(duel.hits == 0 and duel.misses == 0, "reset scores")
	duel.advance(duel.windup())
	_expect(not duel.cast() and duel.mistimed and duel.misses == 1, "spamming costs a heart")
	duel.advance(1.25)
	for i: int in range(Duel.GOAL):
		_expect(not duel.cast(), "early swing")
		duel.advance(duel.windup())
		var beat: float = duel.beat()
		duel.advance(duel.flight() * beat)
		_expect(duel.cast() and is_equal_approx(duel.intercepted, beat), "intercept")
		_expect(not duel.cast() and duel.hits == i + 1, "one swing per shot")
		duel.advance(1.1)
	duel.advance(90)
	_expect(duel.phase == Duel.Phase.WON, "stable victory")
