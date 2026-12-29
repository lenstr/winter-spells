extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() == 2:
		await _pair(player, pupil(1))
		return
	simulate(player, 0.82)
	player.command("journal")
	_expect(player.menu.has_action("chime-guide"), "quest in diary")
	player.command("chime-guide")
	_expect(player.world.talking == 14, "find Felix from diary")
	simulate(player, 0.94)
	await _capture("felix")
	player.press(&"use", true)
	simulate(player, 0.77)
	await _capture("felix_sad")
	_expect(player.world.people[14].sad, "confession")
	_expect(journey(player, "chime-accept"), "follow to bell tower")
	_expect(player.save.chime == "bells", "accepted")
	player.press(&"use", true)
	var game_now: BellQuest = player.menu.activity as BellQuest
	if not game_now:
		_expect(false, "open riddles")
		return
	simulate(player, 0.51)
	await _capture("riddles")
	player.command("regular")
	_expect(
		player.world.clock.current != null and player.save.chime == "bells",
		"regular trial still available"
	)
	player.command("stop_trial")
	player.command("journal")
	player.command("chime-guide")
	game_now = player.menu.activity as BellQuest
	if not game_now:
		_expect(false, "reopen riddles")
		return
	player.press(&"1", true)
	_expect(game_now.mistake and game_now.question == 0, "riddle hint")
	simulate(player, 0.31)
	await _capture("riddle_hint")
	var bell: EnchantedProp = player.world.clock.room.targets[2]
	var point: Vector2 = player.world.project(bell.aim(), player.size)
	player.pointer_down(1, point, true)
	player.pointer_up(1, point)
	_expect(game_now.question == 1, "pick physical bell")
	player.press(&"1", true)
	_expect(game_now.question == 2, "keyboard answer")
	player.command("tone/1")
	_expect(player.save.chime == "stones", "decoded message")
	simulate(player, 0.45)
	await _capture("read_note")
	if not journey(player, "toward"):
		_expect(false, "walk to circle")
		return
	simulate(player, 0.55)
	_expect(player.world.chime.magician.is_visible_in_tree(), "Baron appears")
	await _capture("circle")
	player.press(&"use", true)
	var fight: BellQuest = player.menu.activity as BellQuest
	if not fight or not fight.duel:
		_expect(false, "open duel")
		return
	simulate(player, 0.76)
	await _capture("baron")
	player.press(&"use", true)
	for i: int in range(3):
		simulate(player, 0.97)
		player.command("tone/%d" % ((fight.duel.symbol + 1) % 3))
		if i == 0:
			simulate(player, 0.14)
			await _capture("echo_hurt")
		simulate(player, 1.43)
	_expect(fight.duel.phase == EchoDuel.Phase.LOST, "three wrong signs")
	await _capture("echo_retry")
	player.press(&"use", true)
	await _replies(player, fight)
	simulate(player, 1.07)
	_expect(fight.duel.phase == EchoDuel.Phase.VANISH, "clock breaks")
	simulate(player, 0.55)
	await _capture("echo_vanish")
	simulate(player, 0.91)
	_expect(fight.duel.phase == EchoDuel.Phase.WON and fight.reward.visible, "laughing bell")
	await _capture("echo_bell")
	_expect(journey(player, "toward"), "return from stone circle")
	await _ending(player, "friends")
	player.command("person/14")
	_expect(player.menu.has_action("chime-duet"), "duet repeatable")
	player.command("chime-duet")
	simulate(player, 0.6)
	player.world.traveller.place(Vector2(0, 27))
	simulate(player, 0.44)
	_expect(player.world.chime.duet_index == 8, "end duet when walking away")


func _replies(player: PlayerScreen, fight: BellQuest) -> void:
	var duel: EchoDuel = fight.duel
	var last: int = -1
	for i: int in range(5):
		simulate(player, EchoDuel.CHARGE_TIME + duel.flight() * 0.43)
		_expect(
			duel.phase == EchoDuel.Phase.ATTACK and duel.symbol != last, "new flying symbol %d" % i
		)
		var key: String = "tone/%d" % duel.symbol
		last = duel.symbol
		if i == 0:
			await _capture("echo_attack" + ("_pair" if game.players.size() == 2 else ""))
			if player.menu.hits.has(key):
				var at: Vector2 = player.menu.hits[key].get_center()
				player.pointer_down(1, at, true)
				player.pointer_up(1, at)
		elif i == 2:
			player.menu.focus_action(key)
			player.press(&"use", true)
		else:
			player.press(StringName(str(duel.symbol + 1)), true)
		_expect(duel.phase == EchoDuel.Phase.COUNTER and duel.hits == i + 1, "reflect %d" % i)
		if i == 0:
			simulate(player, 0.18)
			await _capture("echo_counter" + ("_pair" if game.players.size() == 2 else ""))
		if i < 4:
			simulate(player, 1.01)
	_expect(player.save.chime == "return", "save before last flash")


func _ending(player: PlayerScreen, branch: String) -> void:
	simulate(player, 0.74)
	player.command("journal")
	player.command("chime-guide")
	_expect(player.menu.has_action("chime-" + branch), "choose " + branch)
	player.command("chime-" + branch)
	_expect(
		player.save.chime == branch and player.menu.has_action("chime-duet"), "ending " + branch
	)
	simulate(player, 0.74)
	await _capture("felix_" + branch)
	player.command("chime-duet")
	simulate(player, 0.89)
	_expect(player.world.chime.duet_index == 3, "pause after three duet notes")
	await _capture("duet_start" + ("_pair" if game.players.size() == 2 else ""))
	simulate(player, 2.4)
	_expect(player.world.chime.duet_index == 8, "complete duet")


func _pair(left: PlayerScreen, right: PlayerScreen) -> void:
	left.save.chime = "stones"
	right.save.chime = "bells"
	for student: PlayerScreen in [left, right]:
		var site: Dictionary = game.session.paths.site(student.save.chime)
		student.world.traveller.place(
			SchoolPaths.flat(School.point(site)), School.number(site.angle)
		)
		simulate(student, 1.1)
		student.press(&"use", true)
	var first: BellQuest = left.menu.activity as BellQuest
	var second: BellQuest = right.menu.activity as BellQuest
	if not first or not second:
		_expect(false, "two quest pages")
		return
	left.command("fight")
	simulate(left, 2.1)
	right.press(&"3", true)
	simulate(right, 0.17)
	_expect(first.duel.symbol >= 0 and second.question == 1, "different chapters")
	await _capture("echo_pair")
	left.command("close")
	_expect(not left.is_menu() and right.is_menu(), "close just one")
	right.press(&"1", true)
	right.press(&"2", true)
	_expect(right.save.chime == "stones", "second player decoded")
	right.command("close")
	simulate(left, 0.18)
	left.press(&"use", true)
	first = left.menu.activity as BellQuest
	left.command("fight")
	if first:
		await _replies(left, first)
	left.press(&"pause", true)
	_expect(left.save.chime == "return" and right.save.chime == "stones", "leave on last hit")
	_expect(journey(left, "to/yard"), "return from early exit")
	await _ending(left, "truth")
