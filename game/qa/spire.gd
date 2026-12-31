extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	simulate(player, 0.95)
	await _capture("new_towers")
	if "--towers" in OS.get_cmdline_user_args():
		await _towers(player)
		return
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
	await _towers(player)


func _towers(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var towers: CrownTowers = stage.spire.towers
	var walker: Traveller = stage.traveller
	player.command("map")
	player.command("atlas/castle")
	player.command("atlas/upper")
	await _capture("crown_chart_entrance")
	player.command("spire-go/40")
	_expect(follow(player, 35), "walk to east arch")
	simulate(player, 0.4)
	await _capture("crown_door")
	_expect(player.hint() == "Войти в Десять башен", "tower threshold")
	player.command("use")
	simulate(player, 1)
	_expect(towers.active and towers.level == 0, "enter ground floor")
	if not towers.active:
		return
	await _capture("crown_foyer")
	player.command("map")
	await _capture("crown_chart")
	for entry: SchoolMenu.Option in player.menu.entries:
		var hit: Rect2 = player.menu.hits.get(entry.key, Rect2())
		_expect(hit.has_area() and player.menu.action_at(hit.get_center()) == entry.key, entry.key)
	player.command("crown-room/15")
	player.command("crown-route")
	_expect(follow(player), "walk to an exhibit")
	player.command("use")
	_expect(15 in player.save.crown_lights, "light a constellation")
	simulate(player, 0.4)
	await _capture("crown_exhibit")
	player.command("map")
	player.command("crown-ride")
	_expect(follow(player), "find the firefly lift")
	player.command("use")
	simulate(player, 0.46)
	_expect(towers.fireflies.active, "the five fireflies take off")
	await _capture("crown_moths")
	var moth: Node3D = towers.fireflies.get_child(2) as Node3D
	var cursor: Vector2 = stage.camera.unproject_position(moth.global_position)
	_expect(towers.tap(player, cursor) and not moth.visible, "tap a flying light")
	var garden: Vector2 = CrownPlan.centre(CrownPlan.lantern(0))
	_expect(walker.guide("garden", "Светлячки", garden + Vector2.UP * 4.37, 0), "to their orbit")
	_expect(follow(player), "wait in a firefly trail")
	simulate(player, 26)
	_expect(towers.lift_open(0), "the unlocked lift stays on the map")
	player.command("map")
	player.command("crown-ride")
	_expect(walker.point.distance_to(garden) < 0.1, "ride back to the lantern")
	var captured_steps: bool = false
	for level: int in [1, 5, 11, 19, 0]:
		var id: int = level * CrownPlan.COUNT + (9 if level > 0 else CrownPlan.school_door(0))
		towers.guide(id)
		var frames: int = 0
		player.controls.keys[&"guide"] = true
		while walker.destination and frames < 45000:
			player.tick(1.0 / 60)
			if not captured_steps and level == 1 and walker.floor_y > 10.5:
				captured_steps = true
				await _capture("crown_steps")
			frames += 1
		player.controls.keys.clear()
		_expect(towers.level == level and not walker.destination, "climb to storey %d" % (level + 1))
		_expect(is_equal_approx(walker.floor_y, CrownPlan.height(level)), "height %d" % (level + 1))
		if towers.level != level or walker.destination:
			print("Stalled ", walker.point, " level ", towers.level, " towards ", walker.goal, " at ", walker.location)
			return
		if level == 19:
			var view: Vector2 = CrownPlan.balcony(9)
			_expect(walker.guide("vista", "Балкон", view, -PI / 2), "open the eastern balcony")
			_expect(follow(player), "walk out on the balcony")
			simulate(player, 0.5)
			await _capture("crown_balcony")
			towers.guide(level * CrownPlan.COUNT + CrownPlan.note_door(level, 1))
			_expect(follow(player, 48), "from balcony to the musical arch")
			player.command("use")
			simulate(player, 0.5)
			_expect(not towers.active and walker.location == SpirePlan.NAMES[39], "enter the spire")
			_expect(not stage.valley.visible, "the summit stays enclosed")
			var arch: Vector2 = SpirePlan.centre(39) + Vector2.RIGHT * 5.5
			_expect(walker.guide("arch", "Башни", arch, -PI / 2), "through the summit door")
			_expect(follow(player, 8), "reach the return arch")
			player.command("use")
			simulate(player, 0.5)
			_expect(towers.active and towers.level == level, "return to the top floor")
			if not towers.active:
				return
	var save: Progress = Progress.decode(player.save.encode(), 0)
	_expect(15 in save.crown_lights, "save the constellation")
	_expect(CrownPlan.lantern(0) in save.crown_lights, "save the lift")
	_expect(player.hint() == "Пекарня", "door to the bakery")
	player.command("use")
	simulate(player, 0.72)
	_expect(not towers.active and walker.location == "Пекарня", "enter the bakery")
	await _capture("crown_bakery")
