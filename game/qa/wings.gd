extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	if "--workshop-tour" in OS.get_cmdline_user_args():
		await _tour(player)
		return
	for id: int in [5, 11, 6, 13, 7, 10, 14, 9, 8, 12]:
		var place: String = "class%d" % id
		var reached: bool = journey(player, "school/%d" % id)
		_expect(reached, "reach " + place)
		if not reached:
			return
		simulate(player, 1.92)
		var location: String = walker.paths.zone(walker.point)
		print("Zone ", place, " ", location, " ", walker.location)
		await _capture(place)
		if id < 11:
			await _activate(player, id - 5)
		elif id < 13:
			await _play(player, 12 - id)
		else:
			await _secret(player, id - 11)
	_expect(player.save.souvenirs.size() == 4, "four gifts")
	for key: String in ["star", "grove", "tide", "wing"]:
		player.save.house = key
		_expect(journey(player, "residence"), "arrive at " + key)
		simulate(player, 1.95)
		await _capture("gate_" + key)


func _tour(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	for id: int in range(8):
		var sector: SchoolSector = stage.wings.sector("workshop%d" % id)
		var arrival: WorldAnchor = sector.get_node("Arrival")
		walker.place(SchoolPaths.flat(arrival.global_position), arrival.global_rotation.y)
		walker.tilt = -0.035
		simulate(player, 0.75)
		_expect(sector.is_visible_in_tree(), "enter " + arrival.caption)
		await _capture("studio_%d" % id)
		walker.yaw = 0 if id != 3 else 0.42
		walker.tilt = -0.24
		simulate(player, 0.52)
		await _capture("studio_%d_north" % id)
	for key: String in ["west4", "east2"]:
		var hall: SchoolSector = stage.wings.sector(key)
		walker.place(SchoolPaths.flat(hall.to_global(Vector3.FORWARD)), hall.global_rotation.y)
		walker.tilt = -0.33 if key == "east2" else -0.14
		simulate(player, 0.75)
		await _capture("studio_" + key)


func _activate(player: PlayerScreen, index: int) -> void:
	var studios: Workshops = player.world.studios
	_expect(studios.exhibit and studios.exhibit.focus.index == index, "correct workshop")
	if not studios.exhibit:
		return
	player.press(&"cast" if index % 2 else &"use", true)
	if player.world.traveller.destination:
		_expect(follow(player), "approach exhibit")
		player.press(&"use", true)
	if index == 2:
		await _concert(player, false)
		var harp: WorldPiece = player.world.wings.get_node("East/Music/Interior/Harp")
		var marker: WorldAnchor = harp.get_node("HarpStrings")
		_expect(studios.approach(player, marker) and follow(player), "walk to the harp")
		player.press(&"use", true)
		await _concert(player, true)
		return
	simulate(player, 1.46)
	_expect(studios.exhibit and studios.exhibit.elapsed < 2, "trigger exhibit " + str(index))
	if studios.exhibit:
		var top: WorldPiece = studios.exhibit.focus.get_parent() as WorldPiece
		_expect(top.motion and top.magic > 0.95, "animated display " + str(index))
	await _capture("action" + str(index))


func _secret(player: PlayerScreen, id: int) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var point: Dictionary = walker.paths.waypoints["relic%d" % id]
	var goal: Vector2 = SchoolPaths.flat(School.point(point))
	var start: Vector2 = walker.point
	_expect(walker.paths.route(start, goal, walker.secret_mask).is_empty(), "lock blocks route")
	var latch: String = "West/WestSecret" if id == 2 else "East/EastSecret"
	var riddle: SecretRiddle = stage.wings.get_node(latch + "/Secret/Latch/Riddle")
	player.press(&"use", true)
	_expect(not RiddleSolver.new(player).skipped(riddle), "one press is not enough " + str(id))
	_expect(RiddleSolver.new(player).open(riddle), "solve the lock " + str(id))
	await _capture("lock" + str(id))
	simulate(player, 1.4)
	player.go_to("relic", str(point.title), point)
	_expect(follow(player), "through the open lock")
	_expect(walker.paths.route(start, goal, 0).is_empty(), "closed on other screen")
	_expect(
		not walker.paths.route(start, goal, walker.secret_mask).is_empty(),
		"still open on first screen"
	)
	await _capture("hidden" + str(id))
	await _play(player, id)


func _play(player: PlayerScreen, id: int) -> void:
	player.press(&"use", true)
	var game_view: Pastime = player.menu.activity as Pastime
	_expect(game_view and game_view.id == id, "start pastime " + str(id))
	if not game_view:
		return
	var checking: bool = player.menu.check_labels
	player.menu.check_labels = true
	await _capture("pastime" + str(id))
	_expect(player.menu.short_labels.is_empty(), "workshop text fits " + str(id))
	for key: String in player.menu.hits:
		var rect: Rect2 = player.menu.hits[key]
		_expect(
			Rect2(Vector2.ZERO, player.menu.size).encloses(rect)
			and player.menu.action_at(rect.get_center()) == key,
			"workshop button " + key
		)
	player.menu.check_labels = checking
	match id:
		0:
			player.command("turn/%d" % game_view.request.x)
			player.command("turn/%d" % (game_view.request.y + 3))
			await _capture("pastime_order")
			_expect(player.menu.hits.has("turn/6"), "can put order into oven")
			player.command("turn/6")
			player.command("turn/6")
			_expect(player.menu.activity == game_view and game_view.baking, "too early")
			simulate(player, 1.03)
			await _capture("kiln")
			player.command("turn/6")
		1:
			var first: int = 0
			var other: int = 1
			if game_view.cards[first] == game_view.cards[other]:
				other = 2
			player.command("turn/0")
			player.command("turn/%d" % other)
			_expect(game_view.matched.is_empty(), "wrong stamps")
			player.command("turn/0")
			_expect(game_view.shown == [0], "retry the same stamp after a miss")
			player.command("turn/%d" % other)
			for key: String in ["wing", "forest", "stars", "shell"]:
				player.command("turn/%d" % game_view.cards.find(key))
				player.command("turn/%d" % game_view.cards.rfind(key))
				if key == "forest":
					await _capture("pairs")
		2:
			for i: int in range(5):
				if game_view.pattern & (1 << i):
					player.command("turn/%d" % i)
					if game_view.twigs == 1 << i:
						await _capture("pastime_crystal")
		3:
			for i: int in range(3):
				player.command("turn/%d" % i)
				if i == 1:
					await _capture("pastime_reflection")
	_expect(id in player.save.souvenirs and player.menu.page == "gift", "earn souvenir " + str(id))
	await _capture("gift" + str(id))
	player.command("close")


func _concert(player: PlayerScreen, harp: bool) -> void:
	var instrument: Recital = player.menu.activity as Recital
	_expect(instrument and instrument.harp == harp, "open instrument harp=" + str(harp))
	if not instrument:
		return
	player.press(&"1", true)
	player.press(&"3", true)
	player.press(&"5", true)
	_expect(instrument.held.size() == 3, "keyboard chord")
	await _capture("harp" if harp else "organ")
	for note: StringName in [&"1", &"3", &"5"]:
		player.press(note, false)
	for pitch: int in [0, 4]:
		player.pointer_down(pitch, player.menu.hits["pitch/%d" % pitch].get_center(), true)
	_expect(instrument.held.size() == 2, "touch chord")
	player.pointer_move(4, player.menu.hits["pitch/7"].get_center())
	_expect(instrument.held.has("pointer4") and instrument.held.pointer4 == 7, "slide to next note")
	for pitch: int in [0, 4]:
		player.pointer_up(pitch, Vector2.ZERO)
	_expect(instrument.held.is_empty(), "release chord")
	for tune: int in range(3):
		player.press(&"replay", true)
		var heard: Array[int] = []
		var previous: int = -1
		for i: int in range(300):
			if instrument.phase != Recital.Phase.LISTEN:
				break
			player.tick(1.0 / 60)
			if instrument._lit != -1 and instrument._lit != previous:
				heard.append(Recital.PITCHES.find(instrument._lit) + 1)
			previous = instrument._lit
		_expect(heard.size() == 4 + tune, "hear tune " + str(tune))
		if heard.is_empty():
			return
		player.press(StringName(str(1 + heard[0] % 8)), true)
		player.press(StringName(str(1 + heard[0] % 8)), false)
		_expect(instrument.correct == 0, "wrong pitch")
		for digit: int in heard:
			player.press(StringName(str(digit)), true)
			player.press(StringName(str(digit)), false)
		_expect(instrument.phase == Recital.Phase.WON, "replay tune " + str(tune))
	await _capture("harp_result" if harp else "organ_result")
	player.command("close")
