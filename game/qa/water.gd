extends SchoolProbe

## Separate the reflected view from the finished material. A silhouette
## can disappear in the capture camera or in the final lighting pass.
var player: PlayerScreen
var other: PlayerScreen
var stage: Stage
var pond: MoonLake
var camera: Camera3D
var mirror: PlanarReflection


func exercise() -> void:
	player = pupil()
	stage = player.world
	pond = stage.lake
	camera = stage.camera
	mirror = stage.reflections
	if "--reel" in OS.get_cmdline_user_args() and not Engine.get_write_movie_path().is_empty():
		await _winter_to_spring()
		return
	if game.players.size() == 2:
		other = pupil(1)
		_place(other, 2)
	_place(player, 1)
	stage.weather.wind.apply(0.57)
	await _portrait("ice")
	_place(player, 2)
	await _portrait("pool")
	await _roll()
	await _clip()
	await _bottom()
	await _jump()
	await _arm_cycle()
	if other:
		await _together()
	stage.weather.wind.apply()


func _place(person: PlayerScreen, season: int) -> void:
	var land: Stage = person.world
	var walker: Traveller = land.traveller
	person.ui.hide()
	person.save.change_day(season * 21)
	land.sync_season()
	var centre: Vector2 = SchoolPaths.flat(land.lake.water.global_position)
	walker.place(centre + Vector2(-3, -1.55), 0)
	simulate(person, 1.21)
	land.weather.hide()
	var motes: DancingMotes = land.lake.water.get_node("Огоньки")
	motes.paint.set_shader_parameter("time_override", 1.24)
	var view: Camera3D = land.camera
	var base: Vector3 = land.lake.water.global_position
	view.fov = 56
	view.position = base + Vector3(0.44, 1.258, 1.89)
	view.look_at(base + Vector3(-3.25, 0.91, -1.69))
	land.lake.update(land, 0)


func _save(image: Image, label: String) -> void:
	var folder: String = OS.get_environment("WINTER_RESULTS")
	if not folder.is_empty() and not OS.has_feature("web"):
		image.save_png(folder.path_join(label + ".png"))


func _portrait(label: String) -> void:
	await _capture(label)
	var reflected: Image = mirror.view.get_texture().get_image()
	var visible: Image = player.viewport.get_texture().get_image()
	_save(reflected, label + "_capture")
	var hero: SchoolActor = stage.traveller.hero
	var waist: Vector3 = hero.global_position + Vector3.UP * 0.91
	var target: Vector3 = waist
	target.y = 2 * pond.water.global_position.y - target.y
	var fraction: Vector2 = camera.unproject_position(target) / Vector2(visible.get_size())
	var echo: Vector2 = mirror.lens.unproject_position(waist) / Vector2(reflected.get_size())
	echo.y = 1 - echo.y
	print("WATER ", label, " echo ", echo, " expected ", fraction)
	hero.hide()
	await _capture(label + "_clear")
	var without: Image = mirror.view.get_texture().get_image()
	var bare: Image = player.viewport.get_texture().get_image()
	_save(without, label + "_empty")
	var first: Vector2 = _change(reflected, without, Vector2(fraction.x, 1 - fraction.y))
	var second: Vector2 = _change(visible, bare, fraction)
	print("WATER ", label, " inside ", first, " outside ", second)
	_expect((echo - fraction).length() < 0.006, "correct location of the reflected figure " + label)
	var required: float = 0.31 if label == "ice" else 0.12
	_expect(first.x > required and second.x > required, "silhouette survives the material " + label)
	hero.show()


func _change(a: Image, b: Image, fraction: Vector2, width: float = 0.075) -> Vector2:
	var span: Vector2i = a.get_size()
	var middle: Vector2i = Vector2i(fraction * Vector2(span))
	var radius: int = maxi(1, roundi(width * span.y))
	var total: float = 0
	var count: int = 0
	var peak: float = 0
	for y: int in range(maxi(0, middle.y - radius), mini(span.y, middle.y + radius)):
		for x: int in range(maxi(0, middle.x - radius), mini(span.x, middle.x + radius)):
			var diff: Color = a.get_pixel(x, y) - b.get_pixel(x, y)
			var contrast: float = absf(diff.r) + absf(diff.g) + absf(diff.b)
			total += contrast
			peak = maxf(peak, contrast)
			count += 1
	return Vector2(total / maxi(1, count), peak)


func _roll() -> void:
	var pose: Transform3D = camera.global_transform
	var source: Vector2 = player.viewport.get_visible_rect().size
	var target: Vector2 = mirror.view.get_visible_rect().size
	var worst: float = 0
	var probes: int = 0
	for angle: float in [-0.46, 0.26, 0.97, -1.29]:
		camera.global_transform = pose
		camera.rotate_object_local(Vector3.FORWARD, angle)
		pond.update(stage, 0)
		for index: int in range(7):
			var point: Vector3 = pond.water.global_position + Vector3(index * 0.49 - 4.12, 0, -1.69)
			var original: Vector2 = camera.unproject_position(point) / source
			var reflected: Vector2 = mirror.lens.unproject_position(point) / target
			reflected.y = 1.0 - reflected.y
			worst = maxf(worst, (source * (original - reflected)).length())
			probes += 1
	print("WATER roll ", probes, " max ", worst, " pixels")
	_expect(worst < 2.1, "horizon and roll agree across the plane")
	camera.global_transform = pose
	pond.update(stage, 0)


func _marker(land: Stage, height: float) -> MeshInstance3D:
	# Two displaced basins use the same material program in the same frame.
	# Half of the magenta test card is underwater. It must not be visible
	# from below, even though its upper half must stay in the reflection.
	var water: LakeSurface = land.lake.water
	var point: Vector3 = Vector3(481.0, height, -985.0)
	water.global_position = point
	land.camera.global_position = point + Vector3(0, 1.31, 4.0)
	land.camera.look_at(point)
	land._light()
	var probe: MeshInstance3D = MeshInstance3D.new()
	var card: QuadMesh = QuadMesh.new()
	card.size = Vector2(1.0, 1.2)
	probe.mesh = card
	probe.layers = PlanarReflection.OUTDOOR
	probe.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var flag: ShaderMaterial = ShaderMaterial.new()
	flag.shader = ArtPack._shader("add", false)
	var pigment: Image = Image.create_empty(1, 1, false, Image.FORMAT_RGBA8)
	pigment.fill(Color(1.0, 0.0, 1.0))
	flag.set_shader_parameter("paint", ImageTexture.create_from_image(pigment))
	probe.material_override = flag
	land.add_child(probe)
	probe.global_position = point
	land.lake.update(land, 1)
	return probe


func _clip() -> void:
	var centres: Array[Vector3] = []
	var targets: Array[MeshInstance3D] = []
	var seen: Array[Image] = []
	for i: int in range(game.players.size()):
		var land: Stage = game.players[i].world
		centres.append(land.lake.water.global_position)
		targets.append(_marker(land, 1.83 if i == 0 else -2.14))
	await _frames(4)
	for person: PlayerScreen in game.players:
		var frame: Image = person.world.reflections.view.get_texture().get_image()
		seen.append(frame)
		_save(frame, "test_card_%d" % person.save.player)
	for marker: MeshInstance3D in targets:
		marker.hide()
	await _frames(4)
	for i: int in range(targets.size()):
		var land: Stage = game.players[i].world
		var reflected: PlanarReflection = land.reflections
		var without: Image = reflected.view.get_texture().get_image()
		var a: Vector3 = targets[i].global_position + Vector3.UP * 0.33
		var b: Vector3 = targets[i].global_position - Vector3.UP * 0.33
		var up: Vector2 = reflected.lens.unproject_position(a) / Vector2(without.get_size())
		var down: Vector2 = reflected.lens.unproject_position(b) / Vector2(without.get_size())
		# Each patch stays wholly on one side of the waterline.
		var above: Vector2 = _change(seen[i], without, up, 0.038)
		var below: Vector2 = _change(seen[i], without, down, 0.038)
		print("WATER test card ", i, " above ", above, " below ", below)
		_expect(
			above.x > 0.15 and below.y < 0.001, "clip only the submerged side of card " + str(i)
		)
		targets[i].queue_free()
		land.lake.water.global_position = centres[i]
		_place(game.players[i], 2)


func _colour(point: Vector3, image: Image) -> Color:
	var pixel: Vector2i = Vector2i(camera.unproject_position(point))
	var sum: Color = Color(0, 0, 0, 0)
	var n: int = 0
	for y: int in range(pixel.y - 8, pixel.y + 8):
		for x: int in range(pixel.x - 8, pixel.x + 8):
			if x < 0 or y < 0 or x >= image.get_width() or y >= image.get_height():
				continue
			sum += image.get_pixel(x, y)
			n += 1
	return sum / maxi(n, 1)


func _bottom() -> void:
	var water: LakeSurface = pond.water
	var centre: Vector3 = water.global_position
	camera.global_position = centre + Vector3.UP * 19.8
	camera.fov = 65
	camera.look_at(centre, Vector3.FORWARD)
	stage._light()
	pond.lilies.hide()
	(pond.water.get_node("Огоньки") as Node3D).hide()
	stage.traveller.hero.hide()
	stage.traveller.pet.hide()
	stage.effects.hide()
	water.reflection = 0
	pond.update(stage, 0.2)
	await _capture("clear_shallows")
	var frame: Image = player.viewport.get_texture().get_image()
	var beach: Vector3 = centre + Vector3.BACK * 10.79
	var edges: Color = _colour(beach, frame)
	var deep: Color = _colour(centre, frame)
	print("WATER shallows ", edges, " middle ", deep)
	_expect(edges.g > deep.g + 0.072 and deep.b > deep.g + 0.07, "depth follows the shoreline")
	water.optical_depth = 0.11
	await _capture("transparent")
	var clear: Color = _colour(centre, player.viewport.get_texture().get_image())
	print("WATER transparent ", clear)
	_expect(clear.g > deep.g + 0.052, "optical depth changes the water")
	water.optical_depth = 1.0
	water.reflection = 1.0
	pond.lilies.show()
	(pond.water.get_node("Огоньки") as Node3D).show()
	stage.traveller.hero.show()
	stage.traveller.pet.show()
	stage.effects.show()
	pond.update(stage, 0.2)
	_expect(
		mirror.lens.global_transform.is_finite() and mirror._focus == water,
		"vertical mirror projection"
	)
	camera.global_position = centre + Vector3.UP * (water.reflection_height + 0.12)
	pond.update(stage, 0.2)
	_expect(
		mirror.view.render_target_update_mode == SubViewport.UPDATE_DISABLED,
		"use the sky high above the lake"
	)
	camera.global_position = centre + Vector3(0, 2.1, 25)
	camera.look_at(centre)
	pond.update(stage, 0.2)
	_expect(mirror._focus == water, "near bank in the frustum")
	camera.rotate_object_local(Vector3.UP, PI)
	pond.update(stage, 0.2)
	_expect(mirror._focus == null, "skip lake behind the camera")


func _jump() -> void:
	var walker: Traveller = stage.traveller
	var pier: Node3D = pond.water.get_node("Pier")
	var edge: Vector3 = pier.to_global(Vector3(4.44, 0, 1.14))
	walker.place(SchoolPaths.flat(edge), -PI / 2)
	simulate(player, 0.57)
	_expect(walker.area & SchoolPaths.PIER != 0 and walker.swimming < 0.01, "dry at the pier")
	var old: int = pond.spray.splashes
	var circles: int = pond.wake_count
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	player.press(&"jump", true)
	simulate(player, 0.393)
	_expect(walker.air_time > 0 and pond.wake_count == circles, "no wakes while airborne")
	await _capture("leap")
	simulate(player, 0.44)
	player.controls.clear()
	print(
		"WATER leap ",
		walker.point,
		" splashes ",
		pond.spray.splashes - old,
		" drops ",
		pond.spray.emitted,
		" depth ",
		walker.swimming
	)
	_expect(walker.swimming > 0.72 and pond.spray.splashes == old + 1, "one splash on entry")
	_expect(pond.wake_count > circles and pond.spray.visible, "drops and spreading ring")
	camera.position = walker.hero.position + Vector3(1.68, 1.68, 2.38)
	camera.look_at(walker.hero.position + Vector3.UP * 0.94)
	pond.update(stage, 0)
	await _capture("splash")
	var wet: Image = player.viewport.get_texture().get_image()
	pond.spray.hide()
	await _frames(4)
	var bare: Image = player.viewport.get_texture().get_image()
	var drop: Vector2 = _change(wet, bare, Vector2(0.5, 0.51))
	print("WATER spray ", drop)
	_expect(drop.y > 0.18, "a real drop crosses the image")


func _arm_cycle() -> void:
	var walker: Traveller = stage.traveller
	var hero: SchoolActor = walker.hero
	var spray: WaterSpray = pond.spray
	var previous: int = spray.strokes
	var splashes: int = spray.splashes
	var worst: float = 0
	var touches: int = 0
	player.controls.keys[&"up"] = true
	for i: int in range(151):
		player.tick(1.0 / 60)
		if spray.strokes != previous:
			var gap: float = INF
			for name_id: StringName in WaterSpray.HANDS:
				var hand: Vector3 = hero.joint(name_id)
				gap = minf(gap, hand.distance_to(spray.last_hand))
			worst = maxf(worst, gap)
			touches += spray.strokes - previous
			previous = spray.strokes
		if i == 71:
			await _capture("swim")
	player.controls.clear()
	print("WATER touches ", touches, " max ", worst, " m")
	_expect(touches >= 2 and worst < 0.054, "spray follows the animated wrists")
	_expect(spray.splashes == splashes, "steady swimming without a second landing")
	simulate(player, 0.61)
	_expect(pond.wake_count > 6, "wake history rotates")


func _together() -> void:
	var second: Stage = other.world
	_place(player, 2)
	_place(other, 2)
	_expect(pond.water.surface != second.lake.water.surface, "two materials for the two lakes")
	var centre: Vector2 = SchoolPaths.flat(pond.water.global_position)
	second.traveller.place(centre + Vector2(-1.65, 0.35), 0.18)
	other.controls.keys[&"up"] = true
	simulate(other, 0.72)
	other.controls.clear()
	stage.refresh_partner(second)
	second.refresh_partner(stage)
	_expect(
		pond._guest_wet and second.lake._guest_wet, "independent wake histories in the same lake"
	)
	var clock: float = pond.water.surface.get_shader_parameter("guest_seconds")
	_expect(
		absf(clock - second.time) < 0.001 and absf(stage.time - clock) > 0.25, "visitor's own clock"
	)
	var origin: Vector3 = second.traveller.hero.global_position
	camera.position = origin + Vector3(2.38, 1.97, 3.8)
	camera.look_at(origin + Vector3.UP * 0.9)
	pond.update(stage, 0)
	await _capture("pair_ripples")
	var combined: Image = player.viewport.get_texture().get_image()
	pond.detach_guest()
	await _frames(4)
	var bare: Image = player.viewport.get_texture().get_image()
	var altered: Vector2 = _change(combined, bare, Vector2(0.5, 0.56))
	print("WATER ripples in the neighbouring view ", altered)
	_expect(altered.y > 0.17, "other swimmer's ripples reach this image")
	_place(player, 1)
	stage.refresh_partner(second)
	second.refresh_partner(stage)
	_expect(not pond._guest_wet and not second.lake._guest_wet, "ice separates the seasons")
	_place(other, 1)
	second.traveller.place(centre + Vector2(-1.18, 1.25), 0)
	other.controls.keys[&"sprint"] = true
	other.controls.keys[&"up"] = true
	simulate(other, 0.89)
	other.controls.clear()
	stage.refresh_partner(second)
	await _capture("pair_blades")
	_expect(
		(
			pond.guest_skates
			and pond.guest_skates.visible
			and pond.guest_skates.multimesh == second.lake.blades.multimesh
		),
		"one trail seen from two angles"
	)
	_expect(
		(
			pond.guest_spray
			and pond.guest_spray.visible
			and pond.guest_spray.multimesh == second.lake.spray.multimesh
		),
		"ice shavings in two cameras"
	)
	stage.refresh_partner(null)
	_expect(
		not pond.guest_skates or not pond.guest_skates.visible, "departing skater clears the trail"
	)
	_expect(not pond.guest_spray or not pond.guest_spray.visible, "departing skater clears spray")


## Three shots using ordinary player input. Reset only between edits.
## Each frame goes through both the game camera and the planar capture.
func _winter_to_spring() -> void:
	player.ui.hide()
	player.save.change_day(21)
	stage.sync_season()
	var centre: Vector2 = SchoolPaths.flat(pond.water.global_position)
	var walker: Traveller = stage.traveller
	walker.place(centre + Vector2(-3, 10.15), 0)
	simulate(player, 0.83)
	player.sound.stop_all()
	await _frames(8)
	player.sound.unlock()
	var first: int = Engine.get_frames_drawn()
	print("REEL_START ", first)
	for i: int in range(900):
		if i < 312:
			_ice_run(i, centre)
		elif i < 671:
			_into_the_water(i - 312)
		else:
			_from_the_bank(i - 671, centre)
		stage._light()
		pond.update(stage, 0)
		await _frames(1)
	print("REEL_FRAMES ", Engine.get_frames_drawn() - first)
	_expect(Engine.get_frames_drawn() == first + 900, "one draw per 60 Hz step")
	_expect(
		pond.spray.splashes >= 1 and pond.spray.strokes >= 4,
		"real jump and swimming across the lake"
	)


func _look(from: Vector3, towards: Vector3, field: float) -> void:
	camera.position = from
	camera.look_at(towards)
	camera.fov = field


func _ice_run(i: int, centre: Vector2) -> void:
	var walker: Traveller = stage.traveller
	player.controls.keys[&"up"] = i >= 9 and i < 150
	player.controls.keys[&"sprint"] = true
	if i == 185:
		player.save.aurora = true
	player.tick(1.0 / 60)
	var feet: Vector3 = walker.hero.position
	if i < 185:
		var ratio: float = smoothstep(-0.15, 1.08, float(i) / 185)
		var arc: float = 0.16 + 1.01 * ratio
		var distance: float = 4.95 - ratio * 0.39
		var offset: Vector3 = Vector3(sin(arc) * distance, 1.03 + ratio * 0.64, cos(arc) * distance)
		_look(feet + offset, feet + Vector3.UP * 0.87, 52.7)
	else:
		var sweep: float = smoothstep(-0.33, 1.41, float(i - 185) / 127.0)
		var eye: Vector3 = feet + Vector3(-1.6 - sweep * 1.52, 0.72 + sweep * 0.48, -4.53)
		var focus: Vector3 = Vector3(centre.x, 1.6 + sweep * 0.84, centre.y)
		_look(eye, focus, 56)


func _into_the_water(i: int) -> void:
	var walker: Traveller = stage.traveller
	if i == 0:
		player.controls.clear()
		player.save.aurora = false
		player.save.change_day(42)
		stage.sync_season()
		var pier: Node3D = pond.water.get_node("Pier")
		var at: Vector3 = pier.to_global(Vector3(1.24, 0, 1.02))
		walker.place(SchoolPaths.flat(at), -PI / 2)
		simulate(player, 0.67)
	if i == 74:
		player.press(&"jump", true)
	player.controls.keys[&"up"] = i >= 43 and i < 296
	player.controls.keys[&"sprint"] = i >= 43 and i < 115
	player.tick(1.0 / 60)
	var foot: Vector3 = walker.hero.position
	var head: Vector3 = Vector3(foot.x, 0.97, foot.z)
	if i < 137:
		var movement: float = smoothstep(-0.09, 1.09, i / 137.0)
		var travel: Vector3 = Vector3(2.72 - 3.85 * movement, 1.55, 3.8 + 1.26 * movement)
		var lift: float = walker.jump_height * 0.25
		head.y += lift - 0.65 * walker.swimming
		head.x += 0.54 * movement
		_look(Vector3(foot.x, 0, foot.z) + travel, head, 50.4)
	else:
		var pan: float = smoothstep(-0.21, 1.18, float(i - 137) / 222.0)
		var angle: float = -0.69 + 2.35 * pan
		var shift: Vector3 = Vector3(sin(angle) * 3.15, 0.72 + pan * 0.58, cos(angle) * 3.15)
		head.y = 0.42
		_look(Vector3(foot.x, 0, foot.z) + shift, head, 46.6)


func _from_the_bank(i: int, centre: Vector2) -> void:
	var walker: Traveller = stage.traveller
	if i == 0:
		player.controls.clear()
		walker.place(centre + Vector2(-4, 8), 0.35)
		simulate(player, 1.37)
	player.tick(1.0 / 60)
	var drift: float = smoothstep(-0.21, 1.27, float(i) / 229.0)
	var hero: Vector3 = walker.hero.position
	var offset: Vector3 = Vector3(2.68 - 1.42 * drift, 0.53 + 0.97 * drift, 4.35 - 0.77 * drift)
	_look(Vector3(hero.x, 0, hero.z) + offset, Vector3(hero.x + 0.72, 0.65, hero.z), 52.0)
	if i == 66 or i == 141:
		var at: Vector2 = camera.get_viewport().get_visible_rect().size
		stage.cast(at * Vector2(0.61, 0.46), false)
