extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	player.command("map")
	player.command("atlas/castle")
	player.command("atlas/wings")
	player.command("atlas/north0")
	for i: int in range(4):
		if i:
			player.command("atlas/north%d" % i)
		await _capture("north_map%d" % i)
		var chart: WorldAtlas = player.menu.activity as WorldAtlas
		_expect(chart and chart.stops.size() == 10, "ten rooms on sheet %d" % i)
		for entry: SchoolMenu.Option in player.menu.entries:
			var area: Rect2 = player.menu.hits.get(entry.key, Rect2())
			_expect(area.has_area() and player.menu.action_at(area.get_center()) == entry.key, entry.key)
	player.command("atlas/north1")
	player.command("north-go/3")
	if not follow(player, 90):
		_expect(false, "reach the locked door from the courtyard")
		return
	player.command("use")
	_expect(player.menu.page == "north-key", "an unlit key leaves the door closed")
	_expect(player.menu.has_action("north-go/5"), "the door points to the first riddle")
	player.command("north-go/5")
	if not follow(player, 80):
		_expect(false, "reach the spinning wheel through the clock workshop")
		return
	await _capture("north_spindle")
	_expect(not stage.valley.visible, "mountains stay outside the hall")
	stage.flight.active = true
	stage.north.advance()
	_expect(stage.valley.visible, "the valley is visible when flying over the wing")
	stage.flight.active = false
	simulate(player, 0.6)
	_ignite(player, 5)
	# A previous trip down the river leaves the intercity map loaded.
	stage.skyway.prepare()
	for slot: int in range(NorthPlan.LOCKS.size()):
		var id: int = NorthPlan.LOCKS[slot]
		var hall: NorthPlan.Room = NorthPlan.room(id)
		for visit: int in range(2):
			stage.north.guide(player, id)
			_expect(follow(player, 110), "reach door %d" % id)
			_expect(not walker.paths.can_step(hall.entrance(), walker.secret_mask), "locked %d" % id)
			await _capture("north_lock%d" % id)
			player.press(&"use", true)
			player.press(&"use", false)
			_expect(follow(player), "enter %d" % id)
			_expect(walker.paths.zone(walker.point) == hall.zone(), "inside %d" % id)
			_expect(not stage.skyway.landscape.visible, "the fields stay outside the gallery")
			if not visit:
				await _capture("north_room%d" % id)
				_ignite(player, id)
			var distance: float = 2 if not visit else 0.65
			var outside: Vector2 = hall.entrance() - Vector2(signf(hall.at.x) * distance, 0)
			_expect(walker.guide("outside", "Выход", outside, 0), "turn around")
			_expect(follow(player), "walk outside")
			if visit:
				var wall: Vector2 = outside + Vector2(0, 7)
				_expect(walker.guide("wall", "Вдоль стены", wall, 0), "walk along the wall")
				_expect(follow(player), "clear the doorway sideways")
			_expect(not walker.paths.can_step(hall.entrance(), walker.secret_mask), "closed on exit")
	var restored: Progress = Progress.decode(player.save.encode(), 0)
	_expect(restored.north_lights == [3, 5, 23, 39], "remember the light, not the door")
	_expect(stage.skyway.river_route(), "a country walk can start in the eastern galleries")
	simulate(player, 0.2)
	_expect(not stage.valley.visible, "keep the hall while following the intercity map")
	player.command("cancel_route")
	simulate(player, 0.25)
	_expect(journey(player, "to/yard", 100), "walk back to the courtyard")
	_expect(stage.valley.visible, "valley returns outside")


func _ignite(player: PlayerScreen, id: int) -> void:
	if id == 5:
		var stage: Stage = player.world
		var where: Vector3 = stage.north._figures[id].global_position
		var screen: Vector2 = stage.camera.unproject_position(where)
		var at: Vector2 = screen * player.size / Vector2(player.viewport.size)
		player.pointer_down(45, at, false)
		player.pointer_up(45, at)
	else:
		player.press(&"use", true)
		player.press(&"use", false)
	_expect(player.menu.page == "north-riddle", "question %d" % id)
	player.command("north-answer/1")
	_expect(id not in player.save.north_lights, "wrong answer")
	player.command("north-answer/0")
	_expect(id in player.save.north_lights, "earn light %d" % id)
	player.command("close")
