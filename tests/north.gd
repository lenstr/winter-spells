extends SceneTree

var _failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		_failures += 1
		print("FAIL ", label)


func _initialize() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var old: float = 0.0
	var added: float = 0.0
	for tile: SceneLayout.Shape in paths.layout._shapes:
		if not tile.floor_piece or not tile.flags & SchoolPaths.FLOOR:
			continue
		if tile.zone in ["mill", "yard"] or tile.bounds.position.y > 0:
			continue
		var area: float = tile.extent.x * tile.extent.y * 4
		if tile.zone.begins_with("north") or tile.zone.begins_with("spire"):
			added += area
		else:
			old += area
	_expect(old > 9000 and added >= 2.0 * old, "triple the floor area of the castle")
	print("Castle floor regions (m²) ", old, " + ", added, " = ", old + added)
	_expect(NorthPlan.NAMES.size() == NorthRiddles.VERSES.size(), "one question per lantern")
	var exhibits: Array[int] = NorthPlan.EXHIBITS.duplicate()
	exhibits.sort()
	_expect(exhibits == range(40), "each exhibit has its own room")
	_expect(NorthPlan.room(12).at.x < 0 and NorthPlan.room(32).at.x > 0, "west and east arcades")
	var start: Vector2 = SchoolPaths.flat(paths.spawns[0])
	var doors: int = 0
	for hall: NorthPlan.Room in NorthPlan.rooms():
		var opened: int = 0
		if hall.id in NorthPlan.LOCKS:
			doors += 1
			opened = NorthPlan.PASS_BITS[NorthPlan.LOCKS.find(hall.id)]
			_expect(paths.route(start, hall.at).is_empty(), "no shortcut " + hall.title)
		var walk: PackedVector2Array = paths.route(start, hall.at, opened)
		_expect(not walk.is_empty(), "arrive at " + hall.title)
		var here: Vector2 = start
		for point: Vector2 in walk:
			_expect(paths.clear_segment(here, point, opened), "clear path " + hall.title)
			here = point
		_expect(paths.zone(hall.at) == hall.zone(), "map and floor agree " + hall.title)
		_expect(not paths.route(hall.at, start, opened).is_empty(), "return from " + hall.title)
	_expect(doors == 3, "three new hidden rooms")
	print("North rooms ", NorthPlan.NAMES.size(), ", failures ", _failures)
	quit(1 if _failures else 0)
