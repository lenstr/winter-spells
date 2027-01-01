extends SceneTree

var _failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		_failures += 1


func _initialize() -> void:
	var school := SchoolPaths.new()
	var entry: Vector2 = school.passage
	var start: Vector2 = SchoolPaths.flat(school.spawns[0])
	_expect(school.zone(entry, StairEngine.GROUND) == "keep_passage", "behind the minute")
	_expect(not school.route(start, entry).is_empty(), "walk to the portal")
	_expect(not school.route(entry, start, StairEngine.GROUND).is_empty(), "return to school")
	var stairs: PackedVector2Array = LibraryLoft.approach()
	var previous: float = school.height(stairs[0])
	for i: int in range(1, stairs.size()):
		_expect(school.clear_segment(stairs[i - 1], stairs[i]), "library stair %d" % i)
		var height: float = school.height(stairs[i])
		_expect(height >= previous and height - previous < 0.42, "step height %d" % i)
		previous = height
	_expect(school.zone(LibraryLoft.return_point()) == "library_upper", "return to shelves")
	var survey: SchoolPaths = HourPlan.survey()
	var names: Array[String] = []
	for i: int in range(HourPlan.NAMES.size()):
		var hall: NorthPlan.Room = HourPlan.hall(i)
		_expect(hall.title not in names, hall.title)
		names.append(hall.title)
		_expect(survey.name_at(hall.at) == hall.title, hall.title)
		_expect(survey.height(hall.at) == HourPlan.HEIGHT, "floor of " + hall.title)
		_expect(survey.clear_segment(hall.at, hall.at + hall.focus), "clock " + hall.title)
		_expect(not survey.route(HourPlan.DAWN, hall.at).is_empty(), "enter " + hall.title)
		_expect(not survey.route(hall.at, HourPlan.DAWN).is_empty(), "leave " + hall.title)
		var sides: Array[Vector2] = [Vector2.LEFT, Vector2.RIGHT, Vector2.UP, Vector2.DOWN]
		for bit: int in range(sides.size()):
			var edge: Vector2 = hall.at + sides[bit] * HourPlan.SPAN
			var open: bool = bool(hall.doors & (1 << bit))
			if i == HourPlan.ENTRY and sides[bit] == Vector2.DOWN:
				open = false
			_expect(survey.clear_segment(hall.at, edge) == open, "arch %d/%d" % [i, bit])
	var data: Dictionary = Progress.new().encode()
	data.erase("hourLights")
	var legacy: Progress = Progress.decode(data, 0)
	_expect(legacy.hour_lights.is_empty(), "old game")
	data.hourLights = [0, 0, 19, -1, 21]
	var save: Progress = Progress.decode(data, 1)
	_expect(save.hour_lights == [0, 19], "valid lights")
	_expect(Progress.decode(save.encode(), 1).hour_lights == [0, 19], "remember lights")
	print("Time halls ", names.size(), " failures ", _failures)
	quit(1 if _failures else 0)
