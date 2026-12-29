extends SceneTree


func _initialize() -> void:
	var initial: PackedScene = load("res://game/scenes/courtyard.tscn")
	var yard: Campus = initial.instantiate(PackedScene.GEN_EDIT_STATE_INSTANCE) as Campus
	var before: SchoolPaths = SchoolPaths.new(initial)
	var issues: Array[String] = VerifyLayout.validate(before, false)
	var bench: Node3D = yard.get_node("Benches/West1")
	var lamp: Node3D = yard.get_node("Lanterns/West1")
	var door: Node3D = yard.get_node("Architecture/SouthWall/Arch")
	bench.position = Vector3(-0.2, 0, 6.6)
	bench.rotation.y = 0
	lamp.position = Vector3(2.95, 0, 10.1)
	door.position.x = 4.75
	var copy_at: Vector2 = Vector2(1, 11.92)
	var twin: Node3D = lamp.duplicate() as Node3D
	lamp.get_parent().add_child(twin)
	twin.owner = yard
	twin.position = Vector3(copy_at.x, 0, copy_at.y)
	var removed: Node = yard.get_node("Benches/East1")
	removed.free()
	yard.get_node("Stars/Star8").free()
	yard.get_node("Destinations/Совятня").free()
	var copy: PackedScene = PackedScene.new()
	var path: String = "user://court-fixture-%d.tscn" % Time.get_ticks_usec()
	if copy.pack(yard) != OK or ResourceSaver.save(copy, path) != OK:
		issues.append("scene save")
	else:
		var reopened: PackedScene = ResourceLoader.load(
			path, "PackedScene", ResourceLoader.CACHE_MODE_IGNORE
		)
		var changed: SchoolPaths = SchoolPaths.new(reopened)
		issues.append_array(VerifyLayout.validate(changed, true))
		if not before.can_step(copy_at) or changed.can_step(copy_at):
			issues.append(
				"duplicate lamp %s %s" % [before.can_step(copy_at), changed.can_step(copy_at)]
			)
		if not changed.can_step(Vector2(12.33, -6.38)):
			issues.append("deleted bench still blocks")
		if not changed.site("owls").is_empty():
			issues.append("destination restored from old data")
		var check: Campus = reopened.instantiate() as Campus
		check.index_scene()
		if check.find(WorldAnchor.Kind.STAR, 7):
			issues.append("deleted quest object")
		check.free()
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	yard.free()
	for error: String in issues:
		push_error(error)
	print("Editable courtyard failures ", issues.size())
	quit(0 if issues.is_empty() else 1)
