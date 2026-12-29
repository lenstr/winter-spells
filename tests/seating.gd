extends SceneTree

var failures: int = 0
var count: int = 0


func _initialize() -> void:
	_check_layout.call_deferred()


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _check_layout() -> void:
	var scene: SortingStage = preload("res://game/places/sorting.tscn").instantiate()
	root.add_child(scene)
	var used: Array[int] = []
	for child: Node in scene.queue.get_children() + scene.tutors.get_children():
		var marker: WorldAnchor = child as WorldAnchor
		var id: int = marker.index if marker.kind == WorldAnchor.Kind.RESIDENT else -1
		_expect(id not in used, "only one model per position")
		used.append(id)
	used.sort()
	_expect(used == range(-1, 14), "the hero, all nine pupils and five teachers")
	for slot: int in range(4):
		var table: SortingTable = scene.tables[slot]
		_expect(table.dishes.model == "table" + str(slot), "tablecloth follows house")
		_expect(table.sign.model == "sign" + str(slot), "placard")
		_expect(scene.flags[slot].model == "flag" + str(slot), "flag")
		_paths(scene, table)
	var chosen: SortingTable = scene.tables[0]
	var before: Vector3 = chosen.place(0).global_position
	chosen.position += Vector3(-1.1, 0, 0.12)
	chosen.rotation.y += 0.19
	var after: Vector3 = chosen.place(0).global_position
	_expect(before.distance_to(after) > 0.88, "seat moves with table")
	var route: Curve3D = chosen.path(scene.stand.global_position, 0)
	_expect(
		route.sample_baked(route.get_baked_length()).distance_to(after) < 0.001,
		"path to moved table"
	)
	var old: Vector3 = scene.waiting(2.5)
	var change: Vector3 = Vector3(8.76, 1.18, -6.47)
	scene.global_position += change
	_expect((scene.waiting(2.5) - old).is_equal_approx(change), "queue follows courtyard marker")
	var next: Curve3D = chosen.path(scene.stand.global_position, 0)
	for i: int in range(21):
		var distance: float = route.get_baked_length() * i / 20
		_expect(
			(
				(next.sample_baked(distance) - route.sample_baked(distance)).distance_to(change)
				< 0.005
			),
			"path travels with layout"
		)
	scene.free()
	print("Seating samples ", count, ", failures ", failures)
	quit(1 if failures else 0)


func _paths(scene: SortingStage, table: SortingTable) -> void:
	var seats: Array[Vector3] = []
	for index: int in range(4):
		var node: Marker3D = table.place(index)
		var spot: Vector3 = node.global_position
		var route: Curve3D = table.path(scene.stand.global_position, index)
		var end: Vector3 = route.sample_baked(route.get_baked_length())
		_expect(end.distance_to(spot) < 0.001, "ends at bench")
		for other: Vector3 in seats:
			_expect(other.distance_to(spot) > 0.89, "own seat")
		seats.append(spot)
		var gap: float = INF
		for i: int in range(241):
			var at: Vector3 = route.sample_baked(route.get_baked_length() * i / 240.0, true)
			for furniture: SortingTable in scene.tables:
				var p: Vector3 = furniture.to_local(at)
				var edge: Vector2 = Vector2(maxf(0, absf(p.x) - 0.58), maxf(0, absf(p.z) - 2.15))
				gap = minf(gap, edge.length())
			count += 1
		_expect(gap >= 0.26, "clear route %d seat %d, gap %.3f" % [table.house, index, gap])
