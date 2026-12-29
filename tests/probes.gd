extends SceneTree

## The game loads individual GPU probes only on request. Check their type
## safety also on machines where a particular scene is never recorded.
func _initialize() -> void:
	var total: int = 0
	var failures: int = 0
	for file: String in DirAccess.get_files_at("res://game/qa"):
		if not file.ends_with(".gd"):
			continue
		var script: GDScript = load("res://game/qa/" + file) as GDScript
		total += 1
		if not script or not script.can_instantiate():
			print("FAIL could not load ", file)
			failures += 1
	if total == 0:
		print("FAIL missing scenario scripts")
		failures += 1
	print("Scenario scripts ", total, ", failures ", failures)
	quit(failures)
