extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() > 1:
		await _paired(player, pupil(1))
		return
	for i: int in range(4):
		var id: String = School.HOUSES[i]
		var hero: int = i % 2
		if not await _arrive(player, id, hero):
			continue
		var stage: Stage = player.world
		var home: HouseLife = stage.lodging
		_expect(_walk(player, 0, -1.45), "cross " + id)
		stage.traveller.tilt = -0.07
		simulate(player, 0.71)
		_expect(home.room == "lounge", "lounge " + id)
		await _capture("hearth_" + id)
		var target: WorldAnchor = home.suite.get_node("Enchantments/Focus")
		var spell_at: Vector3 = target.position
		var z: float = spell_at.z + 1.39
		var x: float = clampf(spell_at.x, -0.23, 0.23)
		_expect(_walk(player, x, z), "reach magic " + id)
		_expect(home.spot and home.spot.key == "magic", "magic prompt " + id)
		player.press(&"cast" if i % 2 else &"use", true)
		simulate(player, 1.67)
		_expect(home.spell > 4.0, "spell " + id)
		await _capture("spell_" + id)
		_expect(
			_walk(player, 0.3, -4.74, -0.88 if id in ["grove", "tide"] else 0.88), "panorama " + id
		)
		walker_pan(player, id)
		await _capture("lounge_" + id)
		if not await _choose(player, id, hero):
			continue
		if i == 0:
			await _dream(player)
		_expect(_walk(player, -2.61, -12.49, PI / 2), "broom cupboard " + id)
		_expect(home.spot and home.spot.key == "brooms", "broom prompt " + id)
		await _capture("brooms_" + id)
		player.press(&"use", true)
		_expect(
			player.save.broom and stage.traveller.destination == "pitch",
			"get broom, route to pitch " + id
		)
		_expect(journey(player, "residence"), "return through door " + id)
		_expect(journey(player, "to/yard"), "leave " + id)
		simulate(player, 1.42)
		_expect(
			not home.gate and not stage.traveller.secret_mask & SchoolPaths.FAMILY,
			"close gate " + id
		)
		if home.gate:
			home.reset()
			stage.traveller.home()


func walker_pan(player: PlayerScreen, id: String) -> void:
	var walker: Traveller = player.world.traveller
	walker.tilt = 0.19
	walker.yaw = (
		player.world.lodging.suite.global_rotation.y + (-0.82 if id in ["grove", "tide"] else 0.82)
	)
	player.ui.toast("", 0)
	simulate(player, 0.84)


func _arrive(player: PlayerScreen, id: String, hero: int) -> bool:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var home: HouseLife = stage.lodging
	player.save.hero = hero
	player.save.house = id
	# This route checks the familiar door. The riddles have their own case.
	if id != "wing":
		player.save.passages[id] = 1
	walker.dress()
	player.command("map")
	_expect(player.menu.has_action("residence"), "residence on the map")
	_expect(journey(player, "residence"), "reach gate " + id)
	simulate(player, 0.81)
	_expect(home.nearby and home.nearby.house == id, "find " + id)
	if not home.nearby:
		return false
	var approach: Vector2 = walker.point
	var door: FacultyPortal = home.nearby
	var inner: Vector2 = SchoolPaths.flat(School.point(walker.paths.waypoints[id + "_inside"]))
	_expect(walker.paths.route(approach, inner, walker.secret_mask).is_empty(), "locked " + id)
	player.save.house = "tide" if id == "wing" else "wing"
	player.press(&"use", true)
	_expect(not home.gate, "wrong house " + id)
	player.save.house = id
	if id == "star":
		var side: Vector2 = SchoolPaths.flat(door.to_global(Vector3(1.38, 0, 5.43)))
		walker.place(side, door.global_rotation.y)
		simulate(player, 0.28)
		player.press(&"use", true)
		_expect(not home.gate and "ковра" in player.ui.message, "align stars")
		_expect(journey(player, "residence"), "centre dial")
	if id == "tide":
		player.press(&"use", true)
		simulate(player, 0.77)
		_expect(not home.gate and home.pearl == 1, "first touch reveals pearl")
		await _capture("reveal")
	var projection: Vector2 = stage.camera.unproject_position(door.aim())
	_expect(home.use(player, projection), "target lock " + id)
	simulate(player, 0.57)
	_expect(home.gate and home.amount < 0.7, "opening " + id)
	await _capture("open_" + id)
	simulate(player, 0.85)
	_expect(home.suite and walker.secret_mask & door.access() != 0, "access " + id)
	_expect(walker.paths.route(approach, inner, 0).is_empty(), "other camera blocked " + id)
	return home.suite != null


func _walk(player: PlayerScreen, x: float, z: float, angle: float = 0) -> bool:
	var walker: Traveller = player.world.traveller
	var suite: Campus = player.world.lodging.suite
	var goal: Vector2 = SchoolPaths.flat(suite.to_global(Vector3(x, 0, z)))
	if not walker.guide("walk", "В гостиной", goal, suite.global_rotation.y + angle):
		print(
			"No route ",
			walker.point,
			" to ",
			goal,
			" mask ",
			walker.secret_mask,
			" at ",
			walker.location
		)
		return false
	return follow(player, 8)


func _choose(player: PlayerScreen, id: String, hero: int) -> bool:
	var home: HouseLife = player.world.lodging
	var reached: bool = _walk(player, 0, -13.82)
	_expect(reached, "reach bedroom " + id)
	if not reached:
		return false
	simulate(player, 0.68)
	var expected: String = "boys" if hero == 1 else "girls"
	_expect(home.room == expected, "correct floor " + id)
	var level: float = 4.2 if hero == 1 else 0
	_expect(
		absf(player.world.traveller.floor_y - home.suite.global_position.y - level) < 0.1,
		"height " + id
	)
	player.command("hero")
	_expect(player.save.hero == hero, "cannot switch on wrong landing")
	if home.chosen_bed() < 0:
		var frame: Camera3D = player.world.camera
		var place: String = "Boys" if hero == 1 else "Girls"
		var board: WorldAnchor = home.suite.get_node(place + "/Dormitory/Bed2/Footboard")
		var trigger: Vector2 = frame.unproject_position(board.global_position)
		var cursor: Vector2 = trigger * player.size / Vector2(player.viewport.size)
		player.pointer_down(36, cursor, false)
		player.pointer_up(36, cursor)
		simulate(player, 0.86)
	_expect(home.chosen_bed() == 1 and home.at_bed(), "claimed bed " + id)
	await _capture("sleep_" + id)
	if id == "wing":
		_expect(_walk(player, 3, -13.79), "another bed")
		player.press(&"use", true)
		_expect(
			home.chosen_bed() == 1 and not home.at_bed() and player.context.slumber() == 0,
			"permanent bed choice"
		)
		_expect(_walk(player, 0, -13.82), "return to bed")
	return true


func _dream(player: PlayerScreen) -> void:
	var session: SchoolSession = game.session
	player.save.lessons.append(1)
	player.save.day = 20
	session.clock = School.DAY
	player.press(&"use", true)
	_expect(session.slumber() > 0, "sleep")
	session.tick(0.94)
	player.tick(0.02)
	await _capture("moon")
	_expect(session.night() and player.save.day == 20, "before dawn")
	session.tick(1.5)
	player.tick(0.02)
	_expect(player.save.day == 21 and player.save.lessons.is_empty(), "new day and new season")
	_expect(
		session.clock == 0 and player.world.traveller.season == "winter", "reset clock and dress"
	)
	await _capture("sun")
	session.tick(1.36)
	simulate(player, 0.1)
	_expect(session.slumber() == 0 and player.world.lodging.at_bed(), "wake up in bedroom")


func _paired(first: PlayerScreen, second: PlayerScreen) -> void:
	if not await _arrive(first, "grove", 0) or not await _choose(first, "grove", 0):
		return
	if not await _arrive(second, "star", 1) or not await _choose(second, "star", 1):
		return
	var session: SchoolSession = game.session
	first.world.refresh_partner(second.world)
	second.world.refresh_partner(first.world)
	_expect(not PartnerView.together(first.world, second.world), "separate residence zones")
	_expect(
		not first.world.partner.visible and not second.world.partner.visible,
		"bedrooms behind different doors"
	)
	first.press(&"use", true)
	_expect(session.ready_for_bed[0] and session.slumber() == 0, "wait for partner")
	_expect(_walk(first, 0, -11.72), "step away")
	_expect(not session.ready_for_bed[0], "cancel when moving")
	second.press(&"use", true)
	_expect(session.ready_for_bed[1] and session.slumber() == 0, "other player waits")
	second.press(&"use", true)
	_expect(not session.ready_for_bed[1], "cancel by button")
	_expect(_walk(first, 0, -13.79), "first returns to bed")
	first.press(&"use", true)
	first.command("pause")
	_expect(not session.ready_for_bed[0], "cancel when pausing")
	first.command("close")
	first.press(&"use", true)
	simulate(first, 0.1)
	simulate(second, 0.1)
	await _capture("waiting")
	second.press(&"use", true)
	_expect(session.slumber() > 0, "shared dream")
	session.tick(2.5)
	first.tick(0.02)
	second.tick(0.02)
	await _capture("together")
	_expect(first.save.day == 1 and second.save.day == 1, "both days increased")
	session.tick(1.2)
	_expect(session.slumber() == 0 and session.clock == 0, "both awake")
