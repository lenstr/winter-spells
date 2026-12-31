extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		print("FAIL ", label)


func _initialize() -> void:
	var paths := SchoolPaths.new()
	var bridge := Vector2(0, -170.5)
	var base: Vector2 = SpirePlan.BASE
	_expect(paths.can_step(SpirePlan.GATE), "courtyard gate is on a clear path")
	_expect(paths.clear_segment(bridge, base), "door in the north wall of the bridge")
	_expect(SpirePlan.NAMES.size() == 40, "forty halls")
	var climbs: int = 0
	for tile: SceneLayout.Shape in paths.layout._shapes:
		if tile.zone.begins_with("spire_step") and tile.treads == SpirePlan.STEPS:
			climbs += 1
	_expect(climbs == 40, "forty flights")
	for id: int in range(40):
		var at: Vector2 = SpirePlan.centre(id)
		var title: String = SpirePlan.NAMES[id]
		var step: Vector2 = at + Vector2.DOWN * 14
		var mid: float = SpirePlan.level(id) - 4.0
		_expect(paths.zone(at) == "spire%d" % id, title + " floor")
		_expect(is_equal_approx(paths.height(step), mid), title + " stair height")
		_expect(is_equal_approx(paths.height(at), mid + 4), title + " landing height")
		_expect(not paths.route(base, at).is_empty(), title + " ascent")
		_expect(not paths.route(at, base).is_empty(), title + " descent")
		_expect(paths.clear_segment(step + Vector2.DOWN * 7, step + Vector2.UP * 7), title + " climb")
	_expect(paths.height(SpirePlan.centre(39)) == 89.0, "summit")
	print("Spire stairs ", climbs, " · failures ", failures)
	quit(1 if failures else 0)
