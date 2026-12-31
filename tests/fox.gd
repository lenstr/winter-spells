extends SceneTree

var _failures: int = 0


func _initialize() -> void:
	var old := Progress.new()
	old.learn("griffin")
	old.day = 17
	var src: Dictionary = old.encode()
	src.erase("fox")
	src.erase("foxLights")
	var imported: Progress = Progress.decode(src, 0)
	_expect(imported.fox.is_empty() and imported.fox_lights.is_empty(), "old pupil can meet the fox")
	_expect(imported.knows("griffin") and imported.day == 17, "old achievements unchanged")
	src.fox = "whistle"
	src.foxLights = [2, 1, 0]
	_expect(Progress.decode(src, 0).fox_lights.is_empty(), "the whistle alone cannot open the ice")
	src.fox = "den"
	src.foxLights = [0, -1, 2, 9, 0]
	_expect(Progress.decode(src, 1).fox_lights == [0, 2], "count each lantern once")
	src.fox = "friend"
	var companion: Progress = Progress.decode(src, 1)
	_expect(companion.fox_lights == [0, 1, 2], "all flames restored")
	_expect(companion.reset().fox.is_empty(), "new pupil has no fox")
	src.fox = "invalid"
	_expect(Progress.decode(src, 0).fox.is_empty(), "unknown chapter does not grant a friend")
	print("Amber den and companion saves, failures ", _failures)
	quit(_failures)


func _expect(condition: bool, label: String) -> void:
	if not condition:
		push_error(label)
		_failures += 1
