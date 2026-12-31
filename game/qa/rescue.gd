extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	print("BATTLE_VIEW ", player.size, " viewport ", player.viewport.size)
	if "--portrait" in OS.get_cmdline_user_args():
		_expect(player.size.x <= 400, "portrait width")
		player.ui.touch_mode = true
	_enter(player, "")
	var dive: LakeDive = player.world.depths
	var hero: Traveller = player.world.traveller
	dive.trial.lights = 3
	hero.secret_mask = dive.trial.access()
	var audience: Vector2 = SchoolPaths.flat(School.point(dive.paths.waypoints.king))
	_expect(
		hero.guide("test", "Аудиенция", audience, 0) and follow(player, 36),
		"walk through the released seal"
	)
	simulate(player, 0.64)
	player.press(&"use", true)
	simulate(player, 0.6)
	await king_to_arrest(player, other)
	if other or not dive.staged:
		return
	player.command("reef-skip")
	simulate(player, 2.1)
	player.command("reef-skip")
	_expect(player.save.rescue == "prison" and dive.captive, "arrested without a reward")
	player.command("reef-postpone")
	simulate(player, 1.5)
	_expect(not dive.active, "return to jetty")
	await _legacy(player)


func king_to_arrest(player: PlayerScreen, other: PlayerScreen = null) -> void:
	var dive: LakeDive = player.world.depths
	var hero: Traveller = player.world.traveller
	var quest: MoonRescue = dive.mission
	player.command("reef-bracelet")
	_expect(player.menu.has_action("reef-accept"), "offer to help")
	await _capture("grotto_offer")
	player.command("reef-accept")
	_expect(player.save.rescue == "crabs" and hero.destination == "reef_crabs", "accept and track")
	player.command("cancel_route")
	player.command("journal")
	_expect(player.menu.has_action("reef-track"), "restore from journal")
	player.command("reef-track")
	if not await _arrive(player, "crabs", true):
		return
	if other:
		await _split(player, other)
		return
	var crabs: ReefFight = quest.battle
	player.press(&"use", true)
	player.press(&"cast", true)
	_tap(player, Vector2(12, player.size.y * 0.5))
	_expect(
		crabs.energy == PackedInt32Array([2, 2, 2]) and crabs.shield == 4,
		"miss and no unsolicited hits"
	)
	player.press(&"right", true)
	player.press(&"use", true)
	_expect(crabs.energy[1] == 1, "select with keyboard")
	simulate(player, 0.26)
	player.controls.analog = Vector2.RIGHT
	simulate(player, 0.08)
	player.controls.analog = Vector2.ZERO
	player.press(&"cast", true)
	_expect(crabs.energy[2] == 1, "stick selects independent target")
	player.press(&"pause", true)
	_expect(player.menu.has_action("reef-retreat"), "pause in the cave")
	player.command("reef-retreat")
	_expect(not dive.battling and player.save.rescue == "crabs", "retreat without losing task")
	if not await _arrive(player, "crabs", false):
		return
	await _defend(player)
	if player.save.rescue != "shark":
		return
	simulate(player, 2.1)
	_expect(quest.scene.grille.open and hero.destination == "reef_shark", "animated gate")
	await _capture("grille")
	player.press(&"use", true)
	simulate(player, 1.3)
	_expect(not dive.active and player.hint() == "Нырнуть", "back to lake after crabs")
	var restored: Progress = Progress.decode(player.save.encode(), player.save.player)
	_expect(restored.rescue == "shark", "shark save checkpoint")
	player.press(&"use", true)
	simulate(player, 1.5)
	_expect(
		dive.trial.lights == 3 and quest.scene.grille.open and hero.destination == "reef_shark",
		"open after re-entry"
	)
	if not await _arrive(player, "shark", true):
		return
	var shark: ReefFight = quest.battle
	_expect(shark.hidden and not quest.arena.fire_at(), "hidden")
	simulate(player, 1.78)
	await _capture("shark_out")
	simulate(player, 1.07)
	_expect(shark.warning, "incoming strike")
	await _capture("shark_warning")
	simulate(player, 0.98)
	await _capture("shark_lunge")
	simulate(player, 0.21)
	_expect(shark.shield == 3, "lose one heart")
	simulate(player, 22)
	_expect(shark.shield == 0 and player.menu.page == "reef-retry", "loss")
	await _capture("shark_retry")
	player.command("reef-retry")
	_expect(quest.battle.shield == 4 and quest.scene.grille.open, "retry after defeat")
	await _shark(player)
	if player.save.rescue != "return":
		return
	simulate(player, 1.59)
	_expect(not dive.battling and hero.destination == "reef_king", "shark gone")
	player.controls.keys[&"guide"] = true
	for i: int in range(2100):
		player.tick(1.0 / 60)
		if dive.staged:
			break
	player.controls.keys.clear()
	_expect(dive.staged and player.save.rescue == "return", "the secret of the king")


## Saves made before the arrest was added keep the bracelet and the pearl.
func _legacy(player: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	player.save.rescue = "pearl"
	player.press(&"use", true)
	_expect(dive.active and not player.menu.visible, "dive without a question")
	simulate(player, 1.5)
	var throne: Vector2 = SchoolPaths.flat(School.point(dive.paths.waypoints.king))
	player.world.traveller.place(throne, 0)
	simulate(player, 0.64)
	_expect(not dive.staged and dive.nearest == dive.king, "old saves are not arrested")
	player.press(&"use", true)
	simulate(player, 0.58)
	_expect(player.menu.visible and not player.menu.has_action("reef-story"), "old audience")
	player.command("reef-exit")
	simulate(player, 1.5)
	player.command("inventory")
	await _capture("friend_treasure")
	player.command("close")
	_expect(journey(player, "friend-guide"), "reach Emma")
	simulate(player, 0.55)
	player.press(&"use", true)
	_expect(player.menu.has_action("friend-show"), "show bracelet")
	player.command("friend-show")
	simulate(player, 0.65)
	await _capture("friends_reunited")
	_expect(player.menu.has_action("friend-sky"), "Emma has a secret")
	player.command("friend-sky")
	_expect("720" in player.menu.description, "Emma reveals the castle altitude")
	await _capture("emma_sky")
	_expect(player.save.reunited and not player.world.people[10].sad, "friends again")
	var final: Progress = Progress.decode(player.save.encode(), 0)
	_expect(final.reunited and final.rescue == "pearl", "reunion restored")


func _enter(player: PlayerScreen, stage: String) -> void:
	player.command("travel_day/21")
	player.save.friendship = "dive"
	player.save.rescue = stage
	player.world.friends.refresh()
	var point: Vector2 = SchoolPaths.flat(player.world.friends.pool.global_position)
	player.world.traveller.place(point, -1.86)
	simulate(player, 0.54)
	player.press(&"use", true)
	simulate(player, 1.42)
	_expect(player.world.depths.below, "dive from opening")


func _arrive(player: PlayerScreen, key: String, pictures: bool) -> bool:
	var hero: Traveller = player.world.traveller
	var dive: LakeDive = player.world.depths
	player.controls.keys[&"guide"] = true
	var first: bool = false
	var second: bool = false
	for i: int in range(2200):
		player.tick(1.0 / 60)
		if dive.battling:
			break
		if pictures and not first and hero.point.y < -17.9:
			first = true
			await _capture("rear_" + key)
			var map_button: Rect2 = player.ui.hits.get("guide", Rect2())
			_expect(
				map_button.has_area() and map_button.end.x <= player.size.x,
				"swim compass on screen"
			)
		if pictures and not second and hero.point.y < -32.9:
			second = true
			await _capture("cavern_" + key)
	player.controls.keys.clear()
	if not dive.battling:
		print("Stuck ", hero.point, " ", hero.destination, " via ", hero.route.slice(0, 4))
		_expect(false, "reach " + key)
		return false
	simulate(player, 0.67)
	_expect(dive.mission.battle.shark == (key == "shark"), "enter battle " + key)
	await _capture("battle_" + key + str(game.players.size()))
	return true


func _tap(player: PlayerScreen, point: Vector2) -> void:
	player.pointer_down(0, point, true)
	player.pointer_up(0, point)


func _aim(player: PlayerScreen, index: int) -> void:
	var arena: ReefArena = player.world.depths.mission.arena
	var creature: ReefFoe = arena.zone.actors[index]
	var at: Vector2 = player.world.project(creature.aim(), player.size)
	var before: int = arena.fight.energy[index]
	_expect(
		at.is_finite() and Rect2(Vector2.ZERO, player.size).has_point(at), "in frame %d" % index
	)
	var begin: int = Time.get_ticks_usec()
	_tap(player, at)
	print("SHOT ", index, " at ", at, " in ", (Time.get_ticks_usec() - begin) * 0.001)
	_expect(arena.fight.energy[index] == before - 1, "touch animated mesh")
	if arena.fight.energy[index] > 0:
		_tap(player, at)
		_expect(arena.fight.energy[index] == before - 1, "recover before next hit")


func _defend(player: PlayerScreen) -> void:
	var fight: ReefFight = player.world.depths.mission.battle
	simulate(player, 1.63)
	_expect(fight.warning, "red crab warning")
	await _capture("crab_glow" + str(game.players.size()))
	for index: int in range(3):
		for step: int in range(2):
			_aim(player, index)
			if index == 0 and step == 0:
				_expect(fight.blocked, "parry a crab")
			simulate(player, 0.22)
			if index == 0 and step == 0:
				await _capture("crab_spell")
	_expect(fight.won and fight.shield == 4, "three crabs down")


func _shark(player: PlayerScreen) -> void:
	var fight: ReefFight = player.world.depths.mission.battle
	for turn: int in range(3):
		for i: int in range(455):
			if fight.warning:
				break
			player.tick(1.0 / 60)
		_expect(fight.warning and fight.cycle == turn, "alternating attack %d" % turn)
		simulate(player, 0.54)
		await _capture("deflect%d" % turn)
		_aim(player, 0)
		_expect(fight.blocked, "close the shield")
		simulate(player, 0.37)
		await _capture("shark_block%d" % turn)
		_aim(player, 0)
		simulate(player, 0.38)
		if turn < 2:
			simulate(player, 2.4)
			_expect(fight.shield == 4, "shield intact")
	_expect(fight.won and fight.shield == 4, "rescue complete")
	await _capture("shark_victory")


func _split(player: PlayerScreen, other: PlayerScreen) -> void:
	_enter(other, "shark")
	if not await _arrive(other, "shark", false):
		return
	simulate(other, 2.64)
	player.world.refresh_partner(other.world)
	other.world.refresh_partner(player.world)
	await _capture("cave_pair")
	_aim(other, 0)
	_expect(other.world.depths.mission.battle.blocked, "right hero parries")
	await _defend(player)
	_expect(
		player.save.rescue == "shark" and other.world.depths.mission.battle.energy[0] == 5,
		"independent encounters"
	)
	other.command("reef-retreat")
	_expect(
		not other.world.depths.battling and other.world.depths.mission.scene.grille.open,
		"retreat keeps gate"
	)
