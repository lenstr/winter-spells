extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	player.ui.touch_mode = "--touch" in OS.get_cmdline_user_args()
	var walker: Traveller = player.world.traveller
	walker.home()
	simulate(player, 0.3)
	_expect(not MoleBurrow.available(player.world), "no digging with human hands")
	for id: String in HeroForm.IDS:
		player.save.learn(id)
	player.command("spell/form")
	await _capture("burrow_fan")
	var choice: Rect2 = player.ui.hits.get("form/mole", Rect2())
	_expect(choice.size.x >= 38, "seventh shape in the spell fan")
	player.press(&"7", true)
	simulate(player, 1.1)
	_expect(walker.form == "mole" and walker.hero.guise.shown == "mole", "become a mole")
	var start: Vector2 = walker.point
	player.controls.keys[&"up"] = true
	simulate(player, 0.35)
	player.controls.keys.clear()
	simulate(player, 0.5)
	_expect(start.distance_to(walker.point) > 0.9, "run on the ground")
	walker.jump()
	_expect(not MoleBurrow.available(player.world), "no digging while airborne")
	simulate(player, 1.0)
	_expect(player.hint() == "Зарыться в землю", "surface action")
	await _capture("burrow_outdoor")
	var entry: Vector2 = walker.point
	player.command("use")
	simulate(player, 0.25)
	var den: MoleBurrow = player.menu.activity as MoleBurrow
	_expect(den != null, "enter the tunnels")
	if not den:
		return
	await _capture("burrow_start")
	var map: BurrowMap = den.map
	_expect(map.open_at(map.START) and map.open_at(Vector2(490, 571)), "open old galleries")
	var seed_at: Vector2 = map.SEEDS[0]
	var midway: Vector2 = map.point.lerp(seed_at, 0.65)
	_expect(not map.open_at(midway), "solid soil between passages")
	var tap: Vector2 = (seed_at - den.view.position) * den.zoom
	player.pointer_down(24, tap, false)
	player.pointer_up(24, tap)
	simulate(player, 0.83)
	await _capture("burrow_dig")
	simulate(player, 1.1)
	_expect(map.open_at(midway), "leave an open passage in the soil")
	_expect(seed_at in map.bloomed, "discover a moon flower")
	player.controls.keys[&"down"] = true
	player.press(&"down", true)
	simulate(player, 0.69)
	player.controls.keys.clear()
	player.press(&"down", false)
	_expect(map.point.y - seed_at.y > 78, "dig down by keyboard")
	var before: Vector2 = map.point
	var finger: Vector2 = (map.point - den.view.position) * den.zoom + Vector2(114, 0)
	player.pointer_down(6, finger, true)
	simulate(player, 0.77)
	player.pointer_up(6, finger)
	_expect(map.point.x - before.x > 91, "steer by touch")
	await _capture("burrow_flower")
	var leave: Vector2 = player.menu.hits["back"].get_center()
	player.pointer_down(6, leave, true)
	player.pointer_up(6, leave)
	simulate(player, 0.1)
	_expect(player.is_playing() and walker.form == "mole", "surface without losing the shape")
	_expect(walker.point.distance_to(entry) < 0.01, "surface where the mole entered")
	player.command("use")
	simulate(player, 0.2)
	den = player.menu.activity as MoleBurrow
	_expect(den and den.map == map and map.open_at(midway), "revisit the same network")
	# Work round both sides of the lower boulders and up to the far bed.
	for turn: Vector2 in [
		map.SEEDS[5], Vector2(1701, 648), Vector2(1698, 967), map.SEEDS[6],
		Vector2(1318, 1146), Vector2(993, 1146), map.SEEDS[4],
		Vector2(585, 1049), Vector2(345, 998), map.SEEDS[2],
		Vector2(364, 558), Vector2(355, 294), map.SEEDS[1],
		Vector2(658, 165), Vector2(697, 396), map.SEEDS[3]
	]:
		for i: int in range(120):
			if map.point.distance_to(turn) < 9:
				break
			player.controls.analog = map.point.direction_to(turn)
			player.tick(1.0 / 30)
		_expect(map.point.distance_to(turn) < 9, "tunnel reaches %s" % turn)
	player.controls.analog = Vector2.ZERO
	_expect(map.bloomed.size() == map.SEEDS.size(), "all moon flowers open")
	await _capture("burrow_garden")
	player.press(&"pause", true)
	_expect(player.is_playing() and player.ui.visible, "return by keyboard")
