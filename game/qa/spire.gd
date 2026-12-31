extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	simulate(player, 0.95)
	await _capture("new_towers")
	_expect(walker.guide("gate", "Шпиль", SpirePlan.GATE + Vector2.RIGHT * 1.9, PI / 2.0), "to the portal")
	_expect(follow(player, 25), "approach the portal")
	simulate(player, 0.45)
	await _capture("spire_gate")
	_expect(player.hint() == "К лестницам Шпиля", "courtyard passage")
	player.command("use")
	simulate(player, 0.5)
	_expect(walker.location == "Подножие Шпиля", "arrive at the four stairs")
	await _capture("spire_foyer")
	player.command("map")
	for section: int in [1, 2, 3, 0]:
		player.command("atlas/spire%d" % section)
		await _capture("spire_map%d" % section)
		for entry: SchoolMenu.Option in player.menu.entries:
			var hit: Rect2 = player.menu.hits.get(entry.key, Rect2())
			_expect(hit.has_area() and player.menu.action_at(hit.get_center()) == entry.key, entry.key)
	player.command("spire-go/1")
	_expect(follow(player, 35), "walk up to the library")
	simulate(player, 0.5)
	await _capture("spire_books")
	stage.skyway.prepare()
	for id: int in [1, 2, 3, 0, 17, 39]:
		if id != 1:
			stage.spire.guide(player, id)
			_expect(follow(player, 120), "climb to " + SpirePlan.NAMES[id])
			simulate(player, 0.35)
		_expect(walker.location == SpirePlan.NAMES[id], "arrive in " + SpirePlan.NAMES[id])
		player.command("use")
		_expect(id in player.save.spire_chimes, "strike the note %d" % id)
	await _capture("spire_top")
	_expect(is_equal_approx(walker.floor_y, 89), "summit height")
	_expect(walker.guide("summit", "Балкон", SpirePlan.SUMMIT, 0), "to the balcony")
	_expect(follow(player, 45), "over the clouds")
	simulate(player, 0.36)
	await _capture("spire_vista")
	var restored: Progress = Progress.decode(player.save.encode(), 0)
	var sounded: Array[int] = player.save.spire_chimes.duplicate()
	sounded.sort()
	_expect(restored.spire_chimes == sounded, "notes survive reload")
	_expect(walker.guide("gate", "Двор", HighSpire.RETURN, 0), "route down")
	_expect(follow(player, 200), "descend through the maze")
	player.command("use")
	simulate(player, 0.42)
	_expect(walker.point.distance_to(SpirePlan.GATE) < 4 and stage.valley.visible, "return to yard")
