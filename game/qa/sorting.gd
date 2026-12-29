extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = game.players[0]
	var other: PlayerScreen = game.players[1] if game.players.size() > 1 else null
	for hero: PlayerScreen in game.players:
		hero.command("submit")
		hero.sound.unlock()
	await _wait_for_assembly()
	await _capture("invitation")
	_expect(player.world.assembly.state == &"opening", "opening")
	_check_clock(player)
	if other:
		await _split(player, other)
	else:
		await _return(player)
	await _ceremony(player, other)
	_expect(not player.world.assembly and player.save.attended, "welcome completed")
	_expect(player.world.traveller.destination == "residence", "route to the entrance")
	_expect(
		not player.world.lens.visible and player.world.effects.show_wand, "release lens and wand"
	)
	var gate: WallPassage = player.world.court.get_node("Architecture/SouthWall/Arch")
	_expect(gate.visible, "restore the arch after the ceremony")
	_expect(not player.sound._voice.playing, "announcer released")
	_expect(player.save.house == "star", "final house")
	player.press(&"pause", true)
	_expect(
		"Звездочёт" in player.menu.subtitle and not player.menu.has_action("sort"),
		"pause shows house"
	)
	await _capture("first_day")
	player.press(&"pause", true)
	player.command("sort")
	_expect(not player.world.assembly, "no second assignment after house chosen")


func _return(player: PlayerScreen) -> void:
	player.command("skip")
	_expect(
		player.is_playing() and player.save.attended and not player.save.house, "skip without house"
	)
	player.command("travel_day/1")
	player.command("pause")
	_expect(not player.menu.has_action("sort"), "unavailable after first day")
	player.command("sort")
	_expect(not player.world.assembly, "no out-of-date shortcut")
	player.command("travel_day/0")
	_expect(journey(player, "to/mill"), "mill before invitation")
	player.command("pause")
	_expect(player.menu.has_action("sort"), "choose a house on September 1")
	player.command("sort")
	_expect(
		player.world.attending and player.world.traveller.destination == "yard", "return by foot"
	)
	player.command("cancel_route")
	simulate(player, 0.2)
	_expect(not player.world.assembly and not player.world.attending, "cancel the invitation")
	player.command("pause")
	player.command("sort")
	player.controls.keys[&"guide"] = true
	for i: int in range(60 * 30):
		player.tick(1.0 / 60)
		if player.world.assembly:
			break
	player.controls.keys.clear()
	_expect(player.world.assembly != null, "welcome after return to yard")
	await _capture("welcome_back")


func _split(player: PlayerScreen, other: PlayerScreen) -> void:
	other.press(&"pause", true)
	simulate(other, 2.52)
	_expect(
		not player.save.house and other.world.assembly.state == &"choice",
		"invite second player first"
	)
	var ceremony: Procession = other.world.assembly
	other.press(&"right", true)
	simulate(other, 0.1)
	_expect(ceremony.preview == 1 and ceremony.magic._last == 1, "independent crest preview")
	_expect(player.world.assembly.magic._last == -1, "first player's arrangement unchanged")
	await _capture("other_chooses")
	_expect(not other.ui.hits.has("skip"), "choice required for second player")
	other.press(&"pause", true)
	_expect(other.world.assembly.state == &"choice", "no bypass by gamepad")
	other.press(&"use", true)
	simulate(other, 0.38)
	_expect(other.save.house == "grove", "second player chose grove")
	await _capture("other_chosen")
	other.command("skip")
	other.command("cancel_route")
	_expect(other.is_playing() and player.world.assembly.state == &"opening", "yard and ceremony")


func _ceremony(player: PlayerScreen, other: PlayerScreen) -> void:
	var order: Procession = player.world.assembly
	if not order:
		failures += 1
		return
	var scene: SortingStage = order.hall
	var gate: WallPassage = player.world.court.get_node("Architecture/SouthWall/Arch")
	_expect(not gate.visible, "arch cannot block the high camera")
	_expect(
		scene.queue.get_child_count() == 10 and order.hero_turn == 2, "nine classmates and the hero"
	)
	_expect(order._tutors.size() == 5, "teachers")
	var strangers: int = 0
	for child: Node in scene.queue.get_children():
		var person: Pupil = player.world.pupils.find((child as WorldAnchor).index)
		if person and child.get_index() != order.hero_turn:
			strangers += int(order.order[child.get_index()] != person.entry.house)
	_expect(strangers == 0, "everybody joins the house from the school register")
	_expect(
		order._pet.global_position.is_equal_approx(scene.companion.global_position),
		"companion spot"
	)
	player.press(&"use", true)
	var seconds: float = 0
	var decisions: int = 0
	var seats: int = 0
	var old: StringName = &""
	var invited: bool = false
	var chosen: bool = false
	var last: Vector3 = player.world.camera.global_position
	var speed: float = 0.0
	var dt: float = 1.0 / 30
	var filming: bool = true
	while player.world.assembly and seconds < 110:
		var step: StringName = order.state
		var turn: int = order.turn
		var camera: Camera3D = player.world.camera
		speed = maxf(speed, camera.global_position.distance_to(last) / dt)
		last = camera.global_position
		if old != step:
			old = step
			match step:
				&"decision":
					decisions += 1
					var house: String = School.HOUSES[order.order[turn]]
					var call: AudioStream = player.sound._voice.stream
					filming = (
						filming and call != null and call.resource_path.get_file() == house + ".mp3"
					)
					if turn == 0:
						await _capture("first_pupil")
				&"settle":
					seats += 1
					var point: Vector3 = order._pupils[turn].global_position
					_expect(
						point.distance_to(order._table[turn]) < 0.035, "reached place %d" % turn
					)
					if turn == 2:
						await _capture("place")
				&"waiting":
					invited = true
					simulate(player, 1.58)
					last = camera.global_position
					await _capture("waiting")
					_expect(not player.ui.hits.has("house/0"), "waiting for the invitation")
					player.press(&"use", true)
				&"choice":
					chosen = true
					_expect(player.world.lens.visible, "focus on hat")
					await _capture("houses")
					_choice(player)
					simulate(player, 0.1)
					_expect(
						order.magic._last == 2 and player.save.house.is_empty(),
						"preview before choosing"
					)
					player.press(&"use", true)
					_expect(
						player.save.house == "star" and player.save.attended,
						"persist before banquet"
					)
					if other:
						_expect(
							other.is_playing() and other.save.house == "grove",
							"partner continues playing"
						)
				&"farewell":
					await _capture("farewell")
		elif turn == 2 and step == &"decision" and absf(order.elapsed - 0.5) < 0.012:
			await _capture("decision")
		elif turn == 2 and step == &"walk" and absf(order.elapsed - 1.42) < 0.018:
			await _capture("walk")
		player.tick(dt)
		seconds += dt
	_expect(invited and chosen and decisions == 10 and seats == 10, "all ten decisions and seats")
	_expect(filming, "matching announcement for every house")
	_expect(speed < 80.0, "continuous lens travel")
	print("CEREMONY duration=", seconds, " camera_m_s=", speed, " decisions=", decisions)


func _choice(player: PlayerScreen) -> void:
	var bounds: Rect2 = Rect2(Vector2.ZERO, player.size)
	var clear: bool = true
	for i: int in range(4):
		var id: String = "house/" + str(i)
		var rect: Rect2 = player.ui.hits[id]
		clear = clear and bounds.encloses(rect) and player.ui.action_at(rect.get_center()) == id
		for other: String in player.ui.hits:
			if id != other:
				clear = clear and not rect.intersects(player.ui.hits[other])
	_expect(clear, "all four choices visible and unobstructed")
	player.press(&"down", true)
	if not game.session.ledger.duo or not SortingPanel.grid(player.size):
		player.press(&"down", true)
	_expect(player.ui.focused == "house/2", "keyboard selects the star")
