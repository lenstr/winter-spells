extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() == 2:
		await _pair(player, pupil(1))
		return
	await _letter(player)
	await _beacons(player)
	if "--glass" in OS.get_cmdline_user_args():
		return
	await _lake(player)
	var restored: Progress = Progress.decode(player.save.encode(), 0)
	_expect(
		restored.letter and restored.beacons.size() == 3 and restored.lake_best > 0,
		"save valley progress"
	)
	for medal: String in ["letter", "skater", "keeper"]:
		_expect(medal in restored.medals, "persist medal " + medal)


func _letter(player: PlayerScreen) -> void:
	await _post(player, "owls")
	await _post(player, "garden")
	_expect("letter" in player.save.medals, "moon rose")


func _post(player: PlayerScreen, key: String) -> void:
	_expect(journey(player, "to/" + key), "arrive " + key)
	var stage: Stage = player.world
	var point: SchoolTrigger = stage.errands.nearby
	_expect(point and point.key == key, "post trigger " + key)
	await _capture("post_" + key)
	if key == "owls":
		player.press(&"use", true)
		_expect(player.menu.has_action("to/garden"), "a letter with a route")
		await _capture("post_letter")
		player.command("close")
	else:
		await _flowers(player)
	simulate(player, 0.64)
	_expect(player.save.letter, "carry letter")
	_expect(not stage.errands.nearby, "one time trigger")
	await _capture("after_" + key)


func _tap_glass(player: PlayerScreen, key: String) -> void:
	await _frames(2)
	_expect(player.menu.hits.has(key), "touch target " + key)
	if not player.menu.hits.has(key):
		return
	var point: Vector2 = player.menu.hits[key].get_center()
	_expect(player.menu.action_at(point) == key, "no glass overlap " + key)
	player.pointer_down(82, point, true)
	player.pointer_up(82, point)
	simulate(player, 0.34)


func _flowers(player: PlayerScreen) -> void:
	player.press(&"cast", true)
	simulate(player, 0.5)
	var activity: ValleySpell = player.menu.activity as ValleySpell
	_expect(activity and "letter" not in player.save.medals, "one tap cannot wake the rose")
	if not activity:
		return
	_expect(activity.dial.trail.route == [0], "the butterfly starts on its seal")
	await _capture("moon_first")
	await _tap_glass(player, "glass/5")
	_expect(activity.dial.trail.route == [0], "cannot jump across the glass")
	player.press(&"pause", true)
	_expect(player.ui.visible and not player.menu.visible, "return to the garden")
	_expect("letter" not in player.save.medals and player.save.letter, "keep undelivered letter")
	player.press(&"use", true)
	activity = player.menu.activity as ValleySpell
	_expect(activity != null, "reopen the garden")
	if not activity:
		return
	for bud: int in [1, 4, 6]:
		await _tap_glass(player, "glass/" + str(bud))
	await _tap_glass(player, "glass/8")
	_expect("letter" not in player.save.medals, "early visit gives no medal")
	await _capture("moon_early")
	await _tap_glass(player, "glass-back")
	_expect(activity.dial.trail.route == [0, 1, 4], "undo just one bud")
	await _tap_glass(player, "glass-guide")
	await _capture("moon_hint")
	for bud: int in [6, 3, 2, 5, 7, 8]:
		await _tap_glass(player, "glass/" + str(bud))
	_expect("letter" in player.save.medals, "only a complete trail opens the rose")
	await _capture("moon_bloom")
	player.command("close")


func _mirrors(player: PlayerScreen, i: int, place: String) -> void:
	player.press(&"cast", true)
	simulate(player, 0.3)
	var activity: ValleySpell = player.menu.activity as ValleySpell
	_expect(activity and player.save.beacons.size() == i, "no automatic light " + place)
	if not activity:
		return
	var puzzle: BeaconOptics = activity.dial.optics
	await _capture("mirrors_" + place)
	var start: int = puzzle.tilt
	await _tap_glass(player, "glass/0")
	_expect(start != puzzle.tilt, "turn the first mirror")
	await _tap_glass(player, "glass/0")
	_expect(start == puzzle.tilt and i not in player.save.beacons, "rotate back without a reward")
	for move: int in range(7):
		if puzzle.complete():
			break
		await _tap_glass(player, "glass-guide")
		var before: int = puzzle.tilt
		player.press(&"use", true)
		simulate(player, 0.46)
		_expect(puzzle.tilt != before, "the selected wheel moves")
		if move == 1:
			await _capture("mirror_path_" + place)
	_expect(puzzle.complete(), "light every target " + place)
	await _capture("mirror_lit_" + place)
	player.command("back")
	_expect(player.ui.visible, "restore HUD")


func _beacons(player: PlayerScreen, first: int = 0, until: int = 3) -> void:
	var stage: Stage = player.world
	if first == 0:
		_expect(journey(player, "to/hut"), "reach keeper")
		_expect(stage.target == 1, "keeper available")
		player.press(&"use", true)
		_expect(player.menu.has_action("errand"), "new errand")
		simulate(player, 0.74)
		await _capture("rune")
		player.command("errand")
		simulate(player, 0.14)
		_expect(player.save.errands and stage.errands.beacons.size() == 3, "three beacons")
	for i: int in range(first, until):
		var place: String = stage.errands.destination()
		player.command("journal")
		_expect(player.menu.has_action("to/" + place), "next journal marker")
		_expect(journey(player, "to/" + place), "arrive " + place)
		var trigger: SchoolTrigger = stage.errands.nearby
		_expect(
			trigger and trigger.key == "beacon" and trigger.index == i, "beacon volume " + place
		)
		simulate(player, 0.6)
		await _capture("beacon_" + place)
		await _mirrors(player, i, place)
		simulate(player, 0.62)
		_expect(player.save.beacons.size() == i + 1, "light " + place)
		if trigger:
			var gem: WorldPiece = trigger.get_node("Star")
			_expect(gem.model == "lit", "golden light " + place)
		await _capture("lit_" + place)
	if until < 3:
		return
	_expect(journey(player, "to/hut"), "back to keeper")
	player.press(&"use", true)
	_expect(player.menu.has_action("keeper"), "claim keeper sign")
	player.command("keeper")
	_expect("keeper" in player.save.medals, "keeper sign")


func _lake(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var round_now: LakeGame = stage.errands.lake
	_expect(journey(player, "to/lake"), "walk to pier")
	simulate(player, 0.68)
	_expect(stage.target == 5, "Tim visible")
	_expect(walker.swimming < 0.01 and walker.area & SchoolPaths.PIER != 0, "dry pier")
	await _capture("pier")
	player.press(&"use", true)
	_expect(player.menu.has_action("ice"), "offer challenge")
	player.command("ice")
	simulate(player, 0.91)
	await _capture("fairies")
	_expect(round_now.active and round_now.bugs.size() == 7, "seven lake fireflies")
	round_now.advance(29.3)
	_expect(not round_now.active and player.save.lake_best == 0, "time out")
	player.press(&"use", true)
	player.command("ice")
	simulate(player, 0.18)
	round_now.cast(Vector2(-400, -500), false)
	_expect(round_now.count == 0, "miss")
	for i: int in range(round_now.bugs.size()):
		var point: Vector2 = stage.project(round_now.bugs[i].global_position, player.size)
		if i < 2 and Rect2(Vector2.ZERO, player.size).has_point(point):
			player.pointer_down(3, point, true)
			player.pointer_up(3, point)
		else:
			player.press(&"cast", true)
		simulate(player, 0.33)
		if i == 2:
			await _capture("lake_capture")
	for retry: int in range(7):
		if not round_now.active:
			break
		for insect: Node3D in round_now.bugs:
			if insect.visible:
				round_now.cast(stage.camera.unproject_position(insect.global_position), false)
				simulate(player, 0.26)
				break
	_expect(round_now.count == 7 and player.save.lake_best > 0, "complete lake challenge")
	simulate(player, 0.56)
	await _capture("caught")
	_expect("skater" not in player.save.medals, "return to Tim for reward")
	player.press(&"use", true)
	_expect(player.menu.has_action("skater"), "claim lake star")
	player.command("skater")
	_expect("skater" in player.save.medals, "lake star")
	player.press(&"use", true)
	player.command("ice")
	_expect(journey(player, "to/yard"), "walk away during repeat")
	_expect(not round_now.active, "leave lake")
	_expect(journey(player, "to/lake"), "back to pier")
	var middle: Vector2 = SchoolPaths.flat(stage.lake.water.global_position)
	walker.guide("swim", "Вода", middle, 0.95)
	_expect(follow(player), "enter water")
	simulate(player, 0.42)
	_expect(walker.swimming > 0.9 and stage.lake.wake_count > 0, "swim with ripples")
	var mirror: SubViewport = stage.reflections.view
	if PhoneGraphics.enabled and player.save.economy:
		_expect(
			not mirror or mirror.render_target_update_mode == SubViewport.UPDATE_DISABLED,
			"mobile lake uses a single view"
		)
	else:
		_expect(
			mirror and mirror.render_target_update_mode == SubViewport.UPDATE_ALWAYS,
			"lake reflection"
		)
	await _capture("swim")
	player.command("travel_day/22")
	walker.yaw = 0.4
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	walker.tilt = -0.293
	simulate(player, 0.98)
	_expect(walker.skating > 0.8 and walker.swimming < 0.01, "skate in winter")
	_expect(stage.lake.blades.multimesh.visible_instance_count >= 6, "two blade trails")
	await _capture("skate")
	player.controls.keys.clear()
	simulate(player, 3.8)
	_expect(not stage.lake.blades.visible, "trails fade")
	player.command("travel_day/45")
	simulate(player, 0.82)
	_expect(walker.swimming > 0.65, "thaw")
	await _capture("spring_lake")


func _pair(first: PlayerScreen, second: PlayerScreen) -> void:
	await _pair_glass(first, second)
	_expect(journey(first, "to/lake"), "first reaches the lake")
	second.command("travel_day/21")
	_expect(journey(second, "to/lake"), "winter lake")
	first.world.traveller.yaw = -1.59
	second.world.traveller.yaw = -2.13
	first.press(&"use", true)
	first.command("ice")
	second.press(&"use", true)
	second.command("ice")
	simulate(first, 0.72)
	simulate(second, 0.87)
	first.press(&"cast", true)
	first.press(&"cast", true)
	second.press(&"cast", true)
	simulate(first, 0.25)
	simulate(second, 0.25)
	_expect(
		first.world.errands.lake.count == 2 and second.world.errands.lake.count == 1,
		"independent totals"
	)
	_expect(first.world.reflections.view != second.world.reflections.view, "two reflections")
	_expect(
		first.world.lake.lilies.art != null and not second.world.lake.lilies.art, "water and ice"
	)
	await _capture("pair_lake")


## Used only by the four-launch campaign. Every transition goes through
## the normal quest or journal command and requires a real Ledger reopen.
func checkpoint(player: PlayerScreen, chapter: String) -> void:
	var record: Progress = player.save
	match chapter:
		"valley_start":
			await _beacons(player, 0, 1)
			_expect(record.beacons == [0], "store first beacon")
		"valley_continue":
			_expect(record.beacons == [0] and record.errands, "beacon state after restart")
			player.command("journal")
			_expect(player.menu.has_action("to/crystals"), "next beacon after restart")
			await _capture("restored_beacon")
			player.command("close")
			await _beacons(player, 1, 3)
			await _lake(player)
			await _post(player, "owls")
			_expect(record.letter and not "letter" in record.medals, "store a letter in transit")
		"valley_delivery":
			_expect(record.letter and not "letter" in record.medals, "letter after restart")
			player.command("journal")
			_expect(player.menu.has_action("to/garden"), "journal leads directly to garden")
			await _capture("restored_letter")
			await _post(player, "garden")
			await _journal_after_rewards(player, chapter)
		"valley_journal":
			await _journal_after_rewards(player, chapter)
	if record.lake_best > 0:
		print("VALLEY_RECORD ", AirRace.clock(record.lake_best))


func _journal_after_rewards(player: PlayerScreen, chapter: String) -> void:
	player.command("journal")
	var expected: Array[String] = ["Огни долины", "Озёрные светлячки", "Совиная почта"]
	var completed: Array[String] = []
	var record: String = AirRace.clock(player.save.lake_best)
	var readable: bool = false
	for item: SchoolMenu.Option in player.menu.entries:
		if item.completed:
			completed.append(item.title)
			if item.title == "Озёрные светлячки":
				readable = item.note.contains(record)
	_expect(
		player.menu.subtitle == "Награды · 3 / 7" and completed == expected,
		"same completed entries after three quests"
	)
	_expect(
		player.save.lake_best > 0 and readable and record.contains(","),
		"lake record and decimal comma"
	)
	await _capture(chapter)
	player.command("close")


func _pair_glass(first: PlayerScreen, second: PlayerScreen) -> void:
	first.save.letter = true
	second.save.errands = true
	_expect(journey(first, "to/garden"), "garden for player one")
	_expect(journey(second, "to/stones"), "stone circle for player two")
	first.press(&"use", true)
	second.press(&"use", true)
	var left: ValleySpell = first.menu.activity as ValleySpell
	var right: ValleySpell = second.menu.activity as ValleySpell
	_expect(left and right, "two different glass puzzles")
	if left and right:
		var original: int = right.dial.optics.tilt
		await _tap_glass(first, "glass/1")
		_expect(
			left.dial.trail.route.size() == 2 and right.dial.optics.tilt == original,
			"independent flowers and mirrors"
		)
		await _tap_glass(second, "glass/2")
		_expect(right.dial.optics.tilt != original, "second mirror moves")
		await _capture("pair_glass")
	first.command("close")
	second.command("close")
