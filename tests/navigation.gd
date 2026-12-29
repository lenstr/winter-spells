extends SceneTree


func _initialize() -> void:
	var probe: SchoolProbe = preload("res://game/qa/navigation.gd").new()
	probe.exercise()
	var failures: int = probe.failures
	probe.free()
	quit(1 if failures else 0)
