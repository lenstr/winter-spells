extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = with_fox()
	if game.players.size() == 2:
		await _pair(player, with_fox(1))
		return
	var world: Stage = player.world
	var flight: Pilot = world.flight
	simulate(player, 0.2)
	_expect(flight.field.goals.size() == 6, "six hoops")
	_expect(flight.race.gates.size() == 9, "nine race gates")
	player.press(&"griffin", true)
	simulate(player, 0.475)
	await _capture("summon")
	if not flight.active:
		_expect(false, "courtyard lift")
		return
	_expect(flight.mount.griffin.visible and not world.traveller.pet.visible, "mounted griffin")
	simulate(player, 1.21)
	await _capture("flight_castle")
	_hold(player, &"jump", 1.58)
	_expect(flight.altitude() > 30, "climb")
	_hold(player, &"cast", 1.36)
	_expect(flight.altitude() < 29, "descend")
	player.press(&"use", true)
	_expect(flight.race.active, "start race")
	player.command("pause")
	var frozen: float = flight.race.elapsed
	simulate(player, 0.6)
	_expect(flight.race.elapsed == frozen, "race pauses")
	player.command("close")
	flight.race.advance(flight, 95)
	_expect(not flight.race.active and flight.race.count == 0, "timeout")
	player.press(&"use", true)
	await _race(player)
	player.press(&"griffin", true)
	_expect(flight.landing.is_finite(), "request touchdown")
	_wait_land(player)
	_expect(world.traveller.pet.visible and world.traveller.hero.riding == 0, "return to walking")
	_expect(world.traveller.paths.can_step(world.traveller.point), "landing on dry ground")
	_expect(flight.hint().contains("Инее"), "ready to remount")
	await _capture("landed")
	player.press(&"use", true)
	_expect(flight.active, "mount nearby steed")
	if flight.active:
		simulate(player, 1.92)
		player.command("to/pitch")
		player.controls.keys[&"guide"] = true
		simulate(player, 0.09)
		_expect(flight.landing.is_finite(), "map approach")
		_wait_land(player, 28)
		if world.traveller.destination:
			follow(player)
	_expect(world.traveller.location == "Квиддич", "enter stadium")
	await _capture("pitch")
	await _pitch(player)
	_expect(journey(player, "to/hall", 47), "return to school on foot")
	player.press(&"broom", true)
	_expect(not flight.active, "no broom indoors")
	player.press(&"griffin", true)
	_expect(not flight.active, "no griffin indoors")
	var result: Progress = Progress.decode(player.save.encode(), 0)
	_expect(result.race_best > 0 and "race" in result.medals, "race persistence")


func _hold(player: PlayerScreen, key: StringName, seconds: float) -> void:
	player.controls.keys[key] = true
	simulate(player, seconds)
	player.controls.keys.erase(key)


func _wait_land(player: PlayerScreen, limit: float = 10) -> void:
	var pilot: Pilot = player.world.flight
	for i: int in range(ceili(limit * 60)):
		if not pilot.active:
			break
		player.tick(1.0 / 60)
	_expect(not pilot.active, "safe dismount")
	if pilot.active:
		print("Stuck ", pilot.at, " landing ", pilot.landing, " aim ", pilot.target_height)
	simulate(player, 0.78)
	_expect(
		absf(pilot.walker.hero.rotation.z) < 0.001 and absf(pilot.walker.hero.rotation.x) < 0.001,
		"upright after dismount"
	)


func _race(player: PlayerScreen) -> void:
	var flight: Pilot = player.world.flight
	var race: AirRace = flight.race
	var last: int = -1
	var slow: int = 0
	var view: Vector3 = player.world.camera.position
	var worst: float = 0
	for i: int in range(95 * 60):
		if not race.active:
			break
		if last != race.count:
			last = race.count
			print("GATE ", last, " at ", flight.at, " elapsed ", race.elapsed)
			if last in [1, 3, 6, 8]:
				await _capture("race_%d" % last)
		var heading: float = race.bearing(flight)
		var straight: bool = absf(heading) < 0.31
		player.controls.keys[&"up"] = straight
		player.controls.keys[&"left"] = not straight and heading > 0
		player.controls.keys[&"right"] = not straight and heading < 0
		player.tick(1.0 / 60)
		var shift: float = view.distance_to(player.world.camera.position)
		worst = maxf(worst, shift)
		view = player.world.camera.position
		if shift > 2.6:
			slow += 1
		if i % 600 == 599:
			print(
				"Pilot ",
				flight.at,
				" goal ",
				race.target(),
				" bank ",
				flight.bank,
				" delta ",
				heading
			)
	player.controls.clear()
	print("Largest camera step ", worst)
	_expect(slow == 0, "smooth flight camera")
	_expect(
		race.count == 9 and player.save.race_best > 0 and player.save.race_best < 95,
		"fly all nine rings"
	)


func _pitch(player: PlayerScreen) -> void:
	var flight: Pilot = player.world.flight
	var walker: Traveller = player.world.traveller
	var site: Dictionary = game.session.paths.site("pitch")
	walker.place(SchoolPaths.flat(School.point(site)), School.number(site.angle))
	simulate(player, 0.5)
	player.press(&"use", true)
	_expect(
		flight.active and flight.broom and flight.mount.broom_id == "school",
		"launch training broom"
	)
	if not flight.broom or not flight.active:
		return
	simulate(player, 1.39)
	await _capture("practice")
	var passed: bool = false
	player.controls.keys[&"up"] = true
	for i: int in range(52):
		player.tick(1.0 / 60)
		passed = passed or flight.field.crossed != null
	player.controls.keys.clear()
	_expect(passed, "first automatic hoop alignment")
	await _capture("through")
	var previous: float = flight.altitude()
	_hold(player, &"jump", 0.79)
	_expect(flight.altitude() > previous + 1, "broom rises")
	var raised: float = flight.altitude()
	_hold(player, &"cast", 0.79)
	_expect(flight.altitude() < raised - 1, "broom descends")
	player.press(&"broom", true)
	_wait_land(player)
	_expect(
		walker.paths.can_step(walker.point) and walker.area & SchoolPaths.FLOOR != 0,
		"clear goal post"
	)
	player.save.broom = true
	player.save.house = "wing"
	walker.dress()
	player.press(&"broom", true)
	simulate(player, 1.3)
	_expect(flight.mount.broom_id == "wing", "own broom")
	var eye: Transform3D = player.world.camera.transform
	var subject: Node3D = flight.mount.broom
	player.world.camera.position = subject.to_global(Vector3(1.98, 0.84, -1.32))
	player.world.camera.look_at(subject.to_global(Vector3(0, 0.34, -0.36)))
	await _capture("grip")
	player.world.camera.transform = eye
	for i: int in range(2):
		var at: Vector3 = subject.to_local(walker.hero.joint("arm_%d_wrist" % i))
		print("GRIP ", i, " ", at)
		var point: Vector3 = Vector3(0, 0.09 - (at.z + 0.55) * 0.19, clampf(at.z, -0.84, -0.49))
		_expect(at.distance_to(point) < 0.081, "palm touches grip")
	player.controls.keys[&"sprint"] = true
	_hold(player, &"up", 3.04)
	player.controls.clear()
	simulate(player, 0.40)
	_expect(not walker.paths.on_field(walker.point) and flight.altitude() > 14, "clear stands")
	await _capture("beyond_pitch")
	player.press(&"broom", true)
	_wait_land(player)
	_expect(walker.location == "За виадуком", "out of the arena")
	player.press(&"broom", true)
	simulate(player, 1.14)
	_expect(flight.active, "leave last landing")
	player.press(&"broom", true)
	_wait_land(player)


func _pair(left: PlayerScreen, right: PlayerScreen) -> void:
	var a: Pilot = left.world.flight
	var b: Pilot = right.world.flight
	left.press(&"griffin", true)
	right.press(&"griffin", true)
	for i: int in range(125):
		left.tick(1.0 / 60)
		right.tick(1.0 / 60)
		left.world.refresh_partner(right.world)
		right.world.refresh_partner(left.world)
	_expect(a.at.distance_to(b.at) > 7.1, "wings have space to unfold")
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	_expect(
		a.active and b.active and a.mount.griffin.model_key != b.mount.griffin.model_key,
		"Frost and Twilight"
	)
	_expect(
		left.world.partner_mount.visible and right.world.partner_mount.visible, "partner mounts"
	)
	await _capture("two_griffins")
	left.press(&"use", true)
	right.press(&"griffin", true)
	_wait_land(right)
	_expect(a.race.active and not b.active, "different air states")
	right.save.broom = true
	right.press(&"broom", true)
	simulate(right, 1.57)
	simulate(left, 1.03)
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	await _capture("two_mounts")
	_expect(
		left.world.partner_mount.broom != null and left.world.partner_mount.broom.visible,
		"partner broom"
	)
	var more: float = b.target_height
	var up: Vector2 = right.ui.hits.jump.get_center()
	right.pointer_down(4, up, true)
	simulate(right, 0.77)
	right.pointer_up(4, up)
	_expect(
		b.target_height > more and not right.controls.held(&"jump"), "independent touch altitude"
	)
	var origin: Vector2 = Vector2(90, right.size.y - 105)
	right.pointer_down(3, origin, true)
	right.pointer_move(3, origin + Vector2.RIGHT * 48)
	simulate(right, 0.43)
	right.pointer_up(3, origin + Vector2.RIGHT * 48)
	_expect(absf(angle_difference(a.yaw, b.yaw)) > 0.42, "independent turns")
