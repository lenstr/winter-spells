extends SceneTree

var _failures: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _check(condition: bool, message: String) -> void:
	if not condition:
		print("FAIL ", message)
		_failures += 1


func _run() -> void:
	var school: Campus = Campus.new()
	var hall: SchoolSector = preload("res://game/rooms/gallery.tscn").instantiate()
	school.add_child(hall)
	root.add_child(school)
	var near: Vector3 = Vector3.BACK * (hall.visible_distance + 0.5 * hall.warm_distance)
	var far: Vector3 = near + Vector3.BACK * 55
	var now: int = Time.get_ticks_usec()
	_check(hall.pieces.size() > 15 and not hall.visible, "gallery starts asleep")
	_check(
		is_equal_approx(hall.entry_distance(near, Vector3.FORWARD), hall.warm_distance * 0.5),
		"prioritize the room ahead at the boundary, not the room centre"
	)
	_check(is_inf(hall.entry_distance(near, Vector3.BACK)), "ignore the room behind")
	_check(
		is_inf(hall.entry_distance(near, Vector3(1, 0, -0.1).normalized())),
		"skip a side room that the current path misses"
	)
	_check(is_inf(hall.entry_distance(far, Vector3.FORWARD)), "stay inside preload range")
	_check(is_inf(hall.entry_distance(Vector3.BACK, Vector3.FORWARD)), "enter immediately")
	school.stream(near, 3, now)
	_check(hall.cursor == 0 and not hall.visible, "defer every hidden upload without a budget")
	var signs: WorldPiece
	for piece: WorldPiece in hall.pieces:
		if piece.model == "inscriptionII":
			signs = piece
	if not signs:
		_check(false, "gallery signs")
	else:
		var job: PieceUpload = PieceUpload.new(signs)
		_check(not job.advance(now) and not signs.art, "expired time slice leaves the sign hidden")
		var surfaces: Array = job.library.objects["inscriptionII"].surfaces
		_check(surfaces.size() >= 2, "multiple maps in the same model")
		var first: int = job.library.prepare("inscriptionII", 0, now)
		_check(first == 1, "pause after the first surface")
		_check(job.library.prepare("inscriptionII", first, now + 60000000) == 0, "resume from that surface")
		_check(
			job.advance(now + 60000000) and not signs.art, "ready to show while remaining hidden"
		)
	school.stream(near, 1, now + 60000000)
	_check(hall.cursor == hall.pieces.size() and not hall.visible, "complete but still outside")
	_check(is_inf(hall.entry_distance(near, Vector3.FORWARD)), "pass the budget to the next room")
	_check(school.stream(Vector3.ZERO, 0, now) and hall.visible, "display at the threshold")
	_check(school.stream(far) and hall.cursor == 0 and not hall.visible, "release the whole sector")
	_check(hall._upload == null, "do not pin the archive")
	school.stream(near, 1)
	_check(hall.cursor == 1 and not hall.visible, "legacy per-step limit")
	school.set_season(1)
	school.stream(Vector3.ZERO, 0, now)
	_check(hall.visible and hall.cursor == hall.pieces.size(), "never miss a room on teleport")
	_check(signs and signs.art and signs.preview_season == 1, "winter signs ready")
	school.free()
	print("Gallery prefetch, failures ", _failures)
	quit(1 if _failures else 0)
