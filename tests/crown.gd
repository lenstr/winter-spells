extends SceneTree

var _failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		_failures += 1


func _initialize() -> void:
	var castle := SchoolPaths.new()
	var gate: Vector2 = CrownPlan.GATE
	_expect(castle.can_step(gate), "east arch")
	var origin: Vector2 = SchoolPaths.flat(castle.spawns[0])
	_expect(not castle.route(origin, gate + 1.9 * Vector2.LEFT).is_empty(), "approach east arch")
	var count: int = 0
	var titles: Dictionary[String, bool] = {}
	var stairs: int = 0
	var balconies: int = 0
	var longest: int = 0
	for level: int in range(CrownPlan.STOREYS):
		var began: int = Time.get_ticks_usec()
		var paths: SchoolPaths = CrownPlan.survey(level)
		paths.prepare()
		longest = maxi(longest, Time.get_ticks_usec() - began)
		var start: Vector2 = CrownPlan.centre(CrownPlan.ENTRY)
		var site: Dictionary = castle.stop(CrownPlan.CLASSES[level])
		_expect(not site.is_empty(), "missing classroom %d" % CrownPlan.CLASSES[level])
		if site:
			_expect(castle.can_step(SchoolPaths.flat(School.point(site))), str(site))
		for room: int in range(CrownPlan.COUNT):
			var at: Vector2 = CrownPlan.centre(room)
			var title: String = CrownPlan.title(level, room)
			titles[title] = true
			_expect(paths.zone(at) == "crown%d" % room, title)
			_expect(paths.height(at) == CrownPlan.height(level), title + " level")
			_expect(not paths.route(start, at).is_empty(), "route %d %d " % [level, room] + title)
			if CrownPlan.has_balcony(room):
				var balcony: Vector2 = CrownPlan.balcony(room)
				_expect(paths.clear_segment(at, balcony), "balcony " + title)
				_expect(not paths.can_step(balcony + Vector2.RIGHT * signf(at.x) * 4), "edge " + title)
				balconies += 1
			count += 1
		for col: int in CrownPlan.STAIRS:
			var next: int = CrownPlan.adjacent(level, col)
			if next <= level:
				continue
			stairs += 1
			var foot: Vector2 = CrownPlan.centre(col + CrownPlan.COLUMNS)
			var head: Vector2 = CrownPlan.centre(col)
			var mid: Vector2 = foot.lerp(head, 0.5)
			var upper: SchoolPaths = CrownPlan.survey(next)
			_expect(paths.clear_segment(foot, mid), "bottom flight")
			_expect(upper.clear_segment(mid, head), "top flight")
			_expect(paths.height(mid) == upper.height(mid), "seamless stair")
			_expect(paths.height(mid) == CrownPlan.height(level) + 4, "half height")
	_expect(count == 400 and titles.size() == count, "named halls")
	_expect(stairs == 38 and balconies == 80, "stacked wings")
	var data: Dictionary = Progress.new().encode()
	data.crownLights = [400, 0, 399, 156, 0, -1]
	var saved: Progress = Progress.decode(data, 0)
	_expect(saved.crown_lights == [0, 156, 399], "keep every valid light up to the summit")
	_expect(Progress.decode(saved.encode(), 0).crown_lights == saved.crown_lights, "reload lights")
	print("Crown rooms ", count, ", balconies ", balconies, ", stairs ", stairs,
		", peak floor build ", longest / 1000.0, " ms, failures ", _failures)
	quit(1 if _failures else 0)
