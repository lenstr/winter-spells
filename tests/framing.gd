extends SceneTree

var failures: int = 0
var checks: int = 0


func _initialize() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	for side: int in [-1, 1]:
		var threshold: Vector3 = Vector3(11.7 * side, 0, 1.5)
		var behind: float = -PI * 0.5 * side
		var desired: Vector3 = threshold + Vector3(1.42, 1.38, 4.71).rotated(Vector3.UP, behind)
		var normal: Vector3 = paths.align_eye(desired, threshold, behind)
		paths._passages.reverse()
		var reverse: Vector3 = paths.align_eye(desired, threshold, behind)
		_check(reverse.is_equal_approx(normal), "independent of child order")
		_check(
			absf(normal.z - (1.193 if side < 0 else 0.894)) < 0.03, "tree stays out of tower door"
		)
		_check(is_equal_approx(desired.y, normal.y), "keep camera elevation")
		_check(
			paths.align_eye(desired, threshold + Vector3.UP * 7, behind) == desired,
			"passage on a different floor"
		)
	_region()
	_move()
	_galleries()
	print("Camera thresholds and indoor framing ", checks, " checks, failures ", failures)
	quit(1 if failures else 0)


func _check(condition: bool, reason: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		if failures <= 9:
			print("FAIL ", reason)


func _region() -> void:
	var room: Node3D = preload("res://game/places/cottage.tscn").instantiate() as Node3D
	room.position = Vector3(-19, 12, 43)
	room.rotation.y = 1.19
	var layout: SceneLayout = SceneLayout.new()
	layout.add_scene(room)
	var centre: Vector2 = SchoolPaths.flat(room.position)
	var opening: SceneLayout.Shape = layout.approaching(centre, 12, 0)
	_check(opening != null and opening.zone == "cottage", "moved room receives the rig")
	_check(layout.approaching(centre, 0, 0) == null, "no downstairs influence")
	if opening:
		var outer: Vector3 = room.transform * Vector3(0, 2.38, 5.68)
		var held: Vector3 = opening.keep_inside(outer, centre)
		var local: Vector3 = room.transform.affine_inverse() * held
		_check(absf(local.z - 2.56) < 0.002, "view stays inside the door")
		_check(is_equal_approx(local.y, 2.38), "no change of height")
		var last: float = 1
		for i: int in range(551):
			var spot: Vector3 = room.transform * Vector3(0, 0, i * 0.01)
			var point: Vector2 = SchoolPaths.flat(spot)
			var part: SceneLayout.Shape = layout.approaching(point, 12, 0)
			var fraction: float = part.focus_at(point) if part else 0
			_check(
				fraction <= last + 0.0001 and last - fraction < 0.006,
				"smooth crossing at " + str(i)
			)
			last = fraction
		_check(last == 0, "no influence in meadow")
	room.position.x += 24
	layout = SceneLayout.new()
	layout.add_scene(room)
	_check(layout.approaching(centre, 12, 0) == null, "former room no longer shortens the boom")
	room.free()


func _move() -> void:
	var gate: Node3D = preload("res://game/props/portal.tscn").instantiate() as Node3D
	var centre: WorldAnchor = gate.get_node("Threshold")
	centre.camera_side = 0.82
	centre.camera_alignment = Vector2(3.9, 6.42)
	for i: int in range(18):
		gate.rotation.y = i * TAU / 18
		gate.position = Vector3(i * 5, 7 + i, -59)
		var frame: Transform3D = gate.transform * centre.transform
		var paths: SchoolPaths = SchoolPaths.new(null, null, gate)
		var hero: Vector3 = frame * Vector3(0, 0, 3.8)
		var eye: Vector3 = frame * Vector3(-1.3, 1.74, 7.8)
		var aligned: Vector3 = paths.align_eye(eye, hero, gate.rotation.y)
		var expected: Vector3 = frame * Vector3(0.82, 1.74, 7.8)
		_check(aligned.distance_to(expected) < 0.001, "local shoulder offset after rotation")
		var across: Vector3 = paths.align_eye(eye, hero, gate.rotation.y + PI / 2)
		_check(across.is_equal_approx(eye), "free side view")
	gate.free()


func _galleries() -> void:
	var bridge: Node3D = preload("res://game/rooms/bridge_star.tscn").instantiate() as Node3D
	var floor_piece: FloorRegion = bridge.get_node("Bridge")
	for i: int in range(18):
		bridge.rotation.y = i * TAU / 18
		bridge.position = Vector3(i * 19, 3 + i, -7)
		var layout: SceneLayout = SceneLayout.new()
		layout.add_scene(bridge)
		var centre: Vector2 = SchoolPaths.flat(bridge.transform * Vector3(0, 0, -6))
		var roof: SceneLayout.Shape = layout.floor_at(centre, 0)
		if not roof:
			_check(false, "moved gallery floor")
			break
		_check(roof.side_view(centre, bridge.rotation.y) < 0.001, "along the carpet")
		for side: int in [-1, 1]:
			var across: float = bridge.rotation.y + side * PI / 2
			_check(roof.side_view(centre, across) > 0.999, "keep the horizon")
			var last: float = 0
			for step: int in range(32):
				var point: Vector2 = SchoolPaths.flat(
					bridge.transform * Vector3(0, 0, -step * 0.05)
				)
				var factor: float = roof.side_view(point, across)
				_check(factor >= last and factor - last < 0.056, "view eases from the door")
				last = factor
			_check(is_equal_approx(last, 1), "side window at full weight")
		floor_piece.open_sides = false
		layout = SceneLayout.new()
		layout.add_scene(bridge)
		_check(
			layout.floor_at(centre, 0).side_view(centre, bridge.rotation.y + PI / 2) == 0,
			"closed walls"
		)
		floor_piece.open_sides = true
	bridge.free()
