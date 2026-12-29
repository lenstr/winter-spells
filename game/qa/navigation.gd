extends SchoolProbe

## Compute an independent reference from the current scenes, even in a
## release. Compare all cells once, then every affected cell for every
## access combination, including removing access and crossing house lines.
var comparisons: int = 0


func exercise() -> void:
	for key: String in ["courtyard", "depths", "flowers", "harbour"]:
		_compare(key)
	_expect(comparisons > 1900000, "full school, towns and underwater passages")
	print("GRID checks ", comparisons, " failures ", failures)


func _paths(key: String) -> SchoolPaths:
	if key == "courtyard":
		return SchoolPaths.new()
	var template: PackedScene = load("res://game/scenes/" + key + ".tscn")
	var place: Node3D = template.instantiate() as Node3D
	var paths: SchoolPaths = SchoolPaths.new(null, null, place, SchoolPaths.STEP)
	place.free()
	return paths


func _compare(key: String) -> void:
	var fresh: SchoolPaths = _paths(key)
	# Exercise the F5 path deliberately in an exported build.
	fresh._source = ""
	var before: int = Time.get_ticks_usec()
	fresh.prepare()
	var baseline: int = Time.get_ticks_usec() - before
	var restored: SchoolPaths = _paths(key)
	var data: PackedByteArray
	if OS.has_feature("editor"):
		data = fresh.bake_routes()
		before = Time.get_ticks_usec()
		restored._create_network()
		_expect(restored.layout.restore(restored._network, restored._step, data), "restore " + key)
	else:
		var file: String = RouteGrid.path_for(restored._source)
		_expect(FileAccess.file_exists(file), "export contains " + file)
		if not FileAccess.file_exists(file):
			return
		data = FileAccess.get_file_as_bytes(file)
		before = Time.get_ticks_usec()
		restored.prepare()
	var duration: int = Time.get_ticks_usec() - before
	_expect(restored.layout.compiled != null, "compiled grid active " + key)
	if not restored.layout.compiled:
		return
	print("GRID ", key, " raw ", baseline, " us, restored ", duration, " us, bytes ", data.size())
	_complete(key, fresh, restored)
	if not fresh.layout._lock_cells.is_empty():
		_masks(key, fresh, restored)
		_complete(key, fresh, restored)
	var wall: SceneLayout.Shape = restored.layout._shapes[0]
	wall.elevation += 1.0
	_expect(
		not restored.layout.restore(restored._network, restored._step, data),
		"reject a stale grid " + key
	)


func _complete(key: String, fresh: SchoolPaths, restored: SchoolPaths) -> void:
	var domain: Rect2i = fresh._region
	for y: int in range(domain.position.y, domain.end.y):
		for x: int in range(domain.position.x, domain.end.x):
			var cell: Vector2i = Vector2i(x, y)
			comparisons += 1
			if fresh._network.is_point_solid(cell) != restored._network.is_point_solid(cell):
				_expect(false, "cell %s at %s" % [key, cell])
				return
	_expect(true, "all cells " + key)


func _masks(key: String, fresh: SchoolPaths, restored: SchoolPaths) -> void:
	var size: int = 256 if key == "courtyard" else 8
	for index: int in range(1, size + 1):
		# An odd multiplier visits each bit pattern and makes large jumps.
		var mask: int = (index * 173) % size
		for paths: SchoolPaths in [fresh, restored]:
			paths.layout.set_access(
				paths._network, paths._step, mask, paths._base_flags, paths._base_height
			)
		for cell: Vector2i in fresh.layout._lock_cells:
			comparisons += 1
			if fresh._network.is_point_solid(cell) != restored._network.is_point_solid(cell):
				_expect(false, "access %d in %s at %s" % [mask, key, cell])
				return
	_expect(true, "all access combinations " + key)
