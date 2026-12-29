extends SchoolProbe

const Kingdom = preload("res://game/qa/kingdom.gd")


func exercise() -> void:
	var hero: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var world: Stage = hero.world
	simulate(hero, 0.65)
	var now: float = world.time
	var pose: Transform3D = world.camera.transform
	var field: float = world.camera.fov
	hero.press(&"photo", true)
	simulate(hero, 0.67)
	var studio: PhotoStudio = hero.menu.activity as PhotoStudio
	if not studio:
		_expect(false, "open studio")
		return
	_expect(
		not hero.is_playing() and not hero.ui.visible and now == world.time, "freeze local clock"
	)
	await _capture("studio_start")
	var camera: StudioCamera = studio.camera
	_expect(hero.menu.hits.has("capture") and hero.menu.hits.has("zoom"), "compose tools")
	await _shoot(hero, 0)
	_tap(hero, "grid")
	_tap(hero, "focus")
	_expect(camera.portrait and camera.grid and world.lens.visible, "depth and thirds")
	var centre: Vector2 = hero.size * 0.5
	hero.pointer_down(-1, centre, false)
	for step: int in range(1, 11):
		hero.pointer_move(-1, centre + Vector2(40, 2) * step)
	hero.pointer_up(-1, centre + Vector2(400, 20))
	hero.wheel(-2.87)
	_expect(
		not world.camera.transform.is_equal_approx(pose) and camera.zoom > 1.3,
		"mouse orbit and wheel"
	)
	_tap(hero, "ratio")
	simulate(hero, 0.41)
	await _capture("studio_cinema")
	await _shoot(hero, 1)
	var before: float = camera.zoom
	hero.pointer_down(1, centre - Vector2(30, 0), true)
	hero.pointer_down(2, centre + Vector2(30, 0), true)
	hero.pointer_move(2, centre + Vector2(74, 0))
	hero.pointer_up(2, centre + Vector2(74, 0))
	hero.pointer_up(1, centre - Vector2(30, 0))
	_expect(camera.zoom > before * 1.6, "pinch")
	_tap(hero, "ratio")
	var slider: Rect2 = hero.menu.hits.zoom
	hero.pointer_down(1, slider.get_center(), true)
	hero.pointer_move(1, slider.position + Vector2(5, 20))
	hero.pointer_up(1, slider.position)
	_expect(is_equal_approx(camera.zoom, StudioCamera.MIN_ZOOM), "touch slider")
	_tap(hero, "reset")
	_expect(camera.zoom == 1 and camera.grid and camera.ratio == 2, "reset keeps composition tools")
	_expect(
		world.camera.transform.is_equal_approx(pose) and is_equal_approx(field, world.camera.fov),
		"reset original lens"
	)
	if other:
		await _other(hero, other)
		return
	hero.controls.keys[&"right"] = true
	simulate(hero, 0.42)
	hero.controls.keys.clear()
	simulate(hero, 0.5)
	await _capture("studio_square")
	await _shoot(hero, 2)
	hero.press(&"pause", true)
	_expect(hero.is_playing() and hero.ui.visible and not world.lens.visible, "unfreeze")
	_expect(
		world.camera.transform.is_equal_approx(pose) and is_equal_approx(field, world.camera.fov),
		"exit camera restored"
	)
	hero.press(&"griffin", true)
	simulate(hero, 2.4)
	hero.press(&"use", true)
	_expect(world.flight.race.active, "launch race")
	simulate(hero, 0.32)
	var elapsed: float = world.flight.race.elapsed
	hero.press(&"pause", true)
	_expect(hero.menu.has_action("photo"), "from pause")
	hero.command("photo")
	await _frames(3)
	_tap(hero, "ratio")
	simulate(hero, 1.37)
	_expect(world.flight.race.active and elapsed == world.flight.race.elapsed, "race timer stopped")
	await _capture("studio_air")
	await _shoot(hero, 3)
	hero.press(&"photo", true)
	simulate(hero, 0.37)
	_expect(world.flight.race.elapsed > elapsed, "race continued")
	hero.press(&"griffin", true)
	for step: int in range(680):
		if not world.flight.active:
			break
		hero.tick(1.0 / 60)
	_expect(not world.flight.active, "leave race")
	await _barriers(hero)
	await _depth(hero)


func _barriers(hero: PlayerScreen) -> void:
	_expect(journey(hero, "to/hall", 47), "door for studio")
	simulate(hero, 0.53)
	hero.command("photo")
	var photo: PhotoStudio = hero.menu.activity as PhotoStudio
	if not photo:
		_expect(false, "interior photo")
		return
	var camera: StudioCamera = photo.camera
	var hits: int = 0
	var clear: bool = true
	for i: int in range(60):
		camera.orbit(Vector2(17.453, 0))
		var lens: Vector3 = hero.world.camera.global_position
		if lens.distance_to(camera.target) < camera.radius - 0.1:
			hits += 1
		for j: int in range(1, 17):
			if camera.blocked(camera.target.lerp(lens, j / 16.0)):
				clear = false
				break
	_expect(clear, "no wall between avatar and lens")
	print("Camera arm shortened ", hits, " / 60")
	hero.command("close")


func _depth(hero: PlayerScreen) -> void:
	var test: Kingdom = Kingdom.new()
	test.game = game
	test._enter(hero, true)
	failures += test.failures
	test.free()
	simulate(hero, 1.91)
	hero.press(&"photo", true)
	var camera: PhotoStudio = hero.menu.activity as PhotoStudio
	if not camera:
		_expect(false, "underwater studio")
		return
	camera.camera.orbit(Vector2(117, 0))
	hero.command("focus")
	await _capture("studio_reef")
	_expect(hero.world.camera.position.y < -1.5, "stay below ice")
	hero.command("close")
	_expect(hero.world.depths.below and hero.ui.visible, "back to reef")


func _tap(player: PlayerScreen, key: String) -> void:
	if not player.menu.hits.has(key):
		_expect(false, "available " + key)
		return
	var point: Vector2 = player.menu.hits[key].get_center()
	player.pointer_down(3, point, true)
	player.pointer_up(3, point)


func _shoot(player: PlayerScreen, ratio: int) -> void:
	_expect(player.photo_format == ratio, "format %d" % ratio)
	var dimensions: Vector2i = StudioCamera.crop(player.viewport.size, ratio).size
	var before: int = player.album.serial
	if ratio == 2:
		player.press(&"jump", true)
	else:
		_tap(player, "capture")
	_tap(player, "capture")
	await _frames(4)
	_expect(
		player.album.serial == before + 1 and player.album.dimensions == dimensions,
		"one PNG on shutter"
	)
	if not OS.has_feature("web"):
		var bytes: PackedByteArray = FileAccess.get_file_as_bytes(player.album.path)
		var loaded: Image = Image.new()
		_expect(
			loaded.load_png_from_buffer(bytes) == OK and loaded.get_size() == dimensions,
			"decode PNG"
		)
		_expect(bytes.size() > dimensions.x * dimensions.y * 0.24, "nonempty image")
	print("SNAPSHOT ", dimensions.x, " ", dimensions.y)
	simulate(player, 0.35)


func _other(left: PlayerScreen, right: PlayerScreen) -> void:
	var before: float = left.world.time
	var initial: Vector2 = right.world.traveller.point
	right.controls.keys[&"up"] = true
	simulate(right, 0.74)
	right.controls.keys.clear()
	_expect(
		right.world.traveller.point.distance_to(initial) > 1 and left.world.time == before,
		"walk during partner photo"
	)
	right.press(&"photo", true)
	await _capture("studio_two")
	_expect(right.photo_format == 0 and left.photo_format == 2, "independent framing")
	right.command("close")
	_expect(right.is_playing() and not left.is_playing(), "exit one studio")
