extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	if "--ornaments" in OS.get_cmdline_user_args():
		await _ornaments(player)
		return
	for place: String in School.TRIALS:
		var ok: bool = journey(player, "to/" + place)
		_expect(ok, "arrive " + place)
		if not ok:
			return
		_expect(stage.traveller.room == place, "walkable floor " + place)
		var room: TrialRoom = stage.court.sector(place) as TrialRoom
		_expect(room and room.visible, "stream " + place)
		simulate(player, 1.8)
		if PhoneGraphics.enabled and stage.save.economy:
			_expect(stage.camera.cull_mask & PhoneGraphics.VALLEY == 0, "indoor view " + place)
			_expect(stage.camera.far >= 40 and stage.camera.far < 60, "open arches " + place)
		_parquet(stage, room)
		await _capture(place)
		player.press(&"use", true)
		var trial: ClockTrial = stage.clock.current
		_expect(trial != null, "start " + place)
		if not trial:
			return
		match place:
			"hall":
				await _library(player, trial)
			"stars":
				await _observatory(player, trial)
			"bells":
				await _chimes(player, trial)
		simulate(player, 1.63)
		_expect(place in player.save.seals, "received " + place)
		_expect(player.menu.visible and player.menu.page == "result", "trial results")
		await _capture("won_" + place)
		player.press(&"pause", true)
	if PhoneGraphics.enabled:
		_check_mobile_quality(player)
	_expect(journey(player, "to/yard"), "return to the midnight clock")
	simulate(player, 1.96)
	await _capture("fireworks")
	_expect(player.save.seals.size() == 3, "all seals")
	player.command("person/0")
	simulate(player, 0.65)
	await _capture("mentor")
	player.command("mentor")
	_expect("mentor" in player.save.medals, "mentor reward")
	var read_back: Progress = Progress.decode(player.save.encode(), 0)
	_expect(read_back.seals == player.save.seals and "mentor" in read_back.medals, "persist seals")


func _check_mobile_quality(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var saved: bool = player.save.economy
	player.save.economy = false
	player.resize_game()
	_expect(
		stage.camera.cull_mask & PhoneGraphics.VALLEY == PhoneGraphics.VALLEY,
		"restore outdoor layers"
	)
	_expect(stage.camera.far >= 380, "restore full view distance")
	player.save.economy = saved
	player.resize_game()
	_expect(player.viewport.msaa_3d == Viewport.MSAA_2X, "keep edge smoothing")


func _parquet(stage: Stage, room: TrialRoom) -> void:
	var panel: VarnishedSurface = room.get_node("Паркет")
	var surface: GeometryInstance3D = panel.art.get_child(0) as GeometryInstance3D
	var mat: ShaderMaterial = surface.material_override as ShaderMaterial
	var mirror: PlanarReflection = stage.reflections
	var texture: Texture2D = mat.get_shader_parameter("reflected")
	var finish: float = mat.get_shader_parameter("varnish_roughness")
	_expect(is_equal_approx(finish, panel.roughness), "local varnish " + room.key)
	if PhoneGraphics.enabled and stage.save.economy and not PhoneGraphics.detailed:
		_expect(not texture, "no second render pass on mobile " + room.key)
	else:
		_expect(
			texture != null and texture == mirror.view.get_texture(), "live reflection " + room.key
		)
	if room.key == "hall":
		var centre: VarnishedSurface = panel.get_node("Роза ветров")
		var star: GeometryInstance3D = centre.art.get_child(0) as GeometryInstance3D
		_expect(star.material_override != mat, "inlay has its own polish")
	else:
		var dust: DancingMotes = room.find_child("Золот*", true, false) as DancingMotes
		_expect(
			(
				dust
				and dust.stars.multimesh.instance_count == 248
				and dust.stars.layers == PlanarReflection.INTERIOR
			),
			"reflected golden dust " + room.key
		)


func _library(player: PlayerScreen, trial: ClockTrial) -> void:
	# A book can leave a narrow split-screen view during its orbit.
	var frame: Rect2 = Rect2(Vector2.ZERO, player.size)
	var point: Vector2 = Vector2.INF
	for book: EnchantedProp in player.world.clock.room.targets:
		var at: Vector2 = player.world.project(book.aim(), player.size)
		if frame.has_point(at) and player.ui.action_at(at).is_empty():
			point = at
			break
	if not point.is_finite():
		_expect(false, "visible book")
		return
	player.pointer_down(-1, point, false)
	player.pointer_up(-1, point)
	_expect(trial.count == 1, "pointer catches a moving book")
	simulate(player, 0.2)
	await _capture("book")
	for i: int in range(90):
		if trial.finished:
			break
		player.press(&"cast", true)
		player.press(&"cast", false)
		simulate(player, 0.17)
	_expect(trial.won and trial.books.size() == 5 and player.save.record > 0, "catch five books")


func _observatory(player: PlayerScreen, trial: ClockTrial) -> void:
	player.press(&"cast", true)
	simulate(player, 0.18)
	player.press(&"cast", false)
	_expect(trial.level == 0 and not trial.lifted, "miss the ring")
	simulate(player, 1.6)
	for i: int in range(3):
		if i == 2:
			player.pointer_down(9, player.size * 0.52, true)
		else:
			player.press(&"cast", true)
		simulate(player, ClockTrial.HEIGHTS[i] / 0.49)
		_expect(trial.aligned(), "aligned moon " + str(i))
		if i == 0:
			await _capture("lift")
		if i == 2:
			player.pointer_up(9, player.size * 0.52)
		else:
			player.press(&"cast", false)
		_expect(trial.level == i + 1, "release " + str(i))
		simulate(player, 1.6)
	_expect(trial.won, "moon complete")


func _chimes(player: PlayerScreen, trial: ClockTrial) -> void:
	simulate(player, 1.03)
	await _capture("listen")
	simulate(player, 3.0)
	player.command("note/" + str((trial.notes[0] + 1) % 3))
	_expect(trial.demonstration > 0 and trial.count == 0, "repeat on error")
	for level: int in range(3):
		var melody: Array[int] = []
		for step: int in range(360):
			if trial.demonstration <= 0:
				break
			player.tick(1.0 / 60)
			if trial.highlight >= 0 and (melody.is_empty() or trial.highlight != melody[-1]):
				melody.append(trial.highlight)
		_expect(melody.size() == 3 + level, "listen to melody " + str(level + 1))
		for note: int in melody:
			player.press(StringName(str(note + 1)), true)
			simulate(player, 0.16)
		_expect(trial.level == level + 1, "play melody " + str(level + 1))
	_expect(trial.won, "chimes complete")


## Use the real entrances, mechanism and greenhouse. Fixed camera poses
## make changes to the mobile index buffers visible at the same scale.
func _ornaments(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	player.ui.hide()
	stage.weather.hide()
	var view: Camera3D = stage.camera
	for side: String in ["West", "East"]:
		var portal: WorldPiece = stage.court.get_node("Architecture/" + side + "Arcade/Passage")
		_contour(portal, Vector3(0, 4.82, -0.299), 0.813, 40)
		_front(view, portal, Vector3(0, 4.82, -0.3), 2.82)
		await _capture("portal_" + side)
	var tower: WorldPiece = stage.court.get_node("Architecture/ClockTower")
	_front(view, tower, Vector3(0, 7.75, 0.6), 8.3)
	await _capture("dial")
	await _frames(3)
	_expect(journey(player, "to/stars"), "walk to the orrery")
	simulate(player, 0.55)
	var chamber: SchoolSector = stage.court.sector("stars")
	var ring: WorldPiece = chamber.get_node("LunarOrbit/Ring")
	_front(view, ring, Vector3.ZERO, 2.6)
	await _capture("orbit")
	await _frames(3)
	_expect(journey(player, "school/4"), "walk to the greenhouse")
	simulate(player, 0.6)
	for i: int in range(stage.garden.flowers.size()):
		player.press(&"use", true)
		simulate(player, 0.24)
	simulate(player, 1.56)
	_expect(stage.garden.rainbow.visible, "bloom before inspecting the arc")
	for band: int in range(5):
		_contour(stage.garden.rainbow, Vector3.ZERO, 4.85 - band * 0.286, 128, true)
	_front(view, stage.garden.rainbow, Vector3(0, 2.35, 0), 6.5)
	await _capture("rainbow")


## Check vertices referenced by the rendered triangles. Phone meshes share
## the original vertex buffer, so counting all its points would pass even
## when the index stream had collapsed the raised trim to two triangles.
func _contour(
	piece: WorldPiece, centre: Vector3, radius: float, segments: int, half: bool = false
) -> void:
	var seen: Dictionary[int, bool] = {}
	for item: Node in piece.art.get_children():
		if not item is MeshInstance3D:
			continue
		var part: MeshInstance3D = item
		for vertex: Vector3 in part.mesh.get_faces():
			var offset: Vector3 = part.transform * vertex - centre
			var point: Vector2 = Vector2(offset.x, offset.y)
			if absf(point.length() - radius) > 0.032 or absf(offset.z) > 0.16:
				continue
			var angle: int = posmod(roundi(point.angle() * segments / TAU), segments)
			seen[angle] = true
	var expected: int = (segments >> 1) + 1 if half else segments
	for index: int in range(expected):
		if not seen.has(index):
			_expect(false, "missing contour point %s at %s/%s" % [piece.model, index, segments])
			return
	_expect(true, "complete contour %s at radius %.3f" % [piece.model, radius])


func _front(view: Camera3D, model: WorldPiece, focus: Vector3, span: float) -> void:
	var aspect: float = view.get_viewport().get_visible_rect().size.aspect()
	var at: Vector3 = model.to_global(focus)
	view.fov = 52
	var distance: float = span / (2 * tan(deg_to_rad(view.fov * 0.5)) * minf(aspect, 1.0))
	view.global_position = at + model.global_basis.z.normalized() * distance
	view.look_at(at)
