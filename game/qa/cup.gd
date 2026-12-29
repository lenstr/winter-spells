extends SchoolProbe


func exercise() -> void:
	var left: PlayerScreen = pupil()
	var right: PlayerScreen = pupil(1) if game.players.size() == 2 else null
	_reach(left)
	if right:
		_reach(right)
	_steps(6)
	var cup: HouseCup = left.world.cup
	_expect(cup.art != null and cup.shown != null, "tournament visible before signup")
	_expect(game.session.fixtures.is_empty(), "preview does not start clock")
	if not cup.art:
		return
	_expect(cup.art.players.size() == 14 and cup.art.balls.size() == 4, "team and ball models")
	var crowd: int = 0
	for bank: SpectatorBank in cup.art.banks:
		crowd += bank.capacity
		_expect(bank.seats.get_child_count() == 5, "three spectator groups plus hands and flags")
	print("SUPPORTERS ", crowd)
	_expect(cup.art.banks.size() == 4 and crowd > 150, "all four terraces")
	if "--stands" in OS.get_cmdline_user_args():
		if right:
			await _two_seats(left, right)
		else:
			await _seats(left)
		return
	if right:
		await _together(left, right)
	else:
		await _solo(left)


func _steps(frames: int) -> void:
	for i: int in range(frames):
		game._process(1.0 / 60)


func _reach(player: PlayerScreen) -> void:
	player.command("calendar")
	player.command("month/1")
	player.command("day/7")
	_expect(player.menu.description.contains("1 октября утром"), "calendar match")
	player.command("travel_day/7")
	_expect(player.save.day == 7, "October")
	player.command("schedule")
	_expect(player.menu.has_action("to/pitch"), "pitch on timetable")
	_expect(journey(player, "to/pitch", 61), "walk to arena")
	_expect(player.hint().contains("квиддич"), "invitation")
	_expect(not player.world.cup.playing and not player.world.flight.active, "on foot")


func _solo(player: PlayerScreen) -> void:
	var cup: HouseCup = player.world.cup
	var pilot: Pilot = player.world.flight
	await _capture("pitch_morning")
	await _spectators(player)
	player.press(&"use", true)
	_expect(player.menu.page == "cup" and player.menu.has_action("cup-chaser"), "choose a role")
	await _capture("cup_roles")
	player.press(&"use", true)
	_expect(cup.playing and cup.rider == 0 and pilot.field.confined, "player as seeker")
	if not cup.playing:
		return
	var fixture: CupMatch = cup.playing
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	_steps(82)
	await _capture("cup_seeker")
	for i: int in range(178):
		_steps(1)
		if fixture.finished():
			break
	player.controls.clear()
	print("SNITCH ", fixture.elapsed, " ", fixture.riders[0].position, " ", fixture.balls[3])
	_expect(fixture.caught_by == 0 and fixture.score == [150, 0], "opening crossing")
	_expect(player.menu.page == "cup-result" and player.menu.title == "Победа!", "personal victory")
	_expect(player.save.cup_wins == [7], "one victory")
	if not fixture.finished():
		await _capture("cup_failed")
		return
	await _capture("cup_victory")
	player.command("close")
	_steps(130)
	_expect(not pilot.active and cup.available(), "return to pitch")
	player.press(&"use", true)
	player.command("cup-chaser")
	_steps(86)
	_expect(cup.playing and cup.rider == 1 and not pilot.field.penalty, "replay as chaser")
	if not cup.playing:
		return
	_expect(player.world.traveller.hero.carrying_ball, "carried ball")
	var hand: Vector3 = player.world.traveller.hero.joint(&"arm_1_wrist")
	var ball: Vector3 = cup.art.balls[0].global_position
	print("PALM ", hand.distance_to(ball), " dh ", ball.y - hand.y)
	_expect(hand.distance_to(ball) < 0.36 and hand.y < ball.y, "support the ball with one hand")
	var camera: Camera3D = player.world.camera
	var saved: Transform3D = camera.transform
	camera.global_position = pilot.mount.broom.to_global(Vector3(2.2, 0.87, -1.34))
	camera.look_at(ball.lerp(player.world.traveller.hero.global_position, 0.23))
	await _capture("cup_grip")
	camera.transform = saved
	player.command("map")
	_expect(
		not player.menu.visible and not player.world.traveller.destination,
		"no navigation during match"
	)
	await _capture("cup_chaser")
	player.press(&"broom", true)
	_steps(134)
	_expect(
		not pilot.active and not cup.playing and game.session.fixtures.is_empty(),
		"leave and clear fixture"
	)
	player.press(&"use", true)
	player.command("cup-practice")
	_steps(77)
	_expect(pilot.active and not pilot.field.confined and not cup.playing, "free flight")
	player.press(&"broom", true)
	_steps(150)
	_expect(not pilot.active, "practice landing")
	var restored: Progress = Progress.decode(player.save.encode(), 0)
	_expect(restored.cup_wins == [7], "victory survives save")
	game.session.clock = 301
	_steps(2)
	_expect(
		not cup.available() and not cup.art.visible and not cup.art.banks[0].visible,
		"end of morning"
	)


func _spectators(player: PlayerScreen) -> void:
	var world: Stage = player.world
	var bank: SpectatorBank = world.cup.art.banks[0]
	var lens: Camera3D = world.camera
	var saved: Transform3D = lens.transform
	var goal: Vector3 = bank.to_global(Vector3(0, 3.8, 0.2))
	lens.global_position = bank.to_global(Vector3(1.1, 4.7, 9.3))
	lens.look_at(goal)
	await _capture("cup_supporters")
	var avatar: Skeleton3D = world.cup.art.players[4].rig
	lens.global_position = avatar.to_global(Vector3(-2.2, 1.9, -2.4))
	lens.look_at(avatar.to_global(Vector3(0, 0.8, 0)))
	await _capture("cup_beater")
	lens.transform = saved


func _together(left: PlayerScreen, right: PlayerScreen) -> void:
	var first: HouseCup = left.world.cup
	var second: HouseCup = right.world.cup
	var spacing: float = left.world.traveller.point.distance_to(right.world.traveller.point)
	_expect(spacing >= 2.0 and spacing < 2.8, "separate arrival lanes")
	left.press(&"use", true)
	_steps(5)
	_expect(game.session.fixtures.is_empty(), "open invitation")
	left.command("cup-chaser")
	_steps(9)
	_expect(first.playing and first.playing.players == [1, -1], "only one chaser")
	right.press(&"use", true)
	_steps(3)
	_expect(right.menu.subtitle.contains("уже идёт"), "join an existing match")
	right.command("cup-seeker")
	_steps(52)
	var fixture: CupMatch = first.playing
	if not fixture or not second.playing:
		_expect(false, "join two riders")
		return
	_expect(fixture == second.playing and fixture.players == [1, 7], "two humans in one match")
	_expect(fixture.houses == [left.save.house, right.save.house], "team colours")
	_expect(absf(fixture.elapsed - 64.0 / 60) < 0.0001, "only one simulation tick")
	_expect(
		not second.art.players[1].rig.visible and not first.art.players[7].rig.visible,
		"vacate seats"
	)
	await _capture("cup_two")
	var start: Vector3 = fixture.riders[1].position
	var guest: Vector3 = fixture.riders[7].position
	left.press(&"use", true)
	_expect(fixture.carrier == -1, "pass to teammate")
	right.controls.keys[&"up"] = true
	_steps(41)
	right.controls.clear()
	_expect(
		fixture.riders[1].position.x == start.x and fixture.riders[7].position.x > guest.x + 3,
		"two pilots"
	)
	for i: int in range(175):
		_steps(6)
		if fixture.score[0] + fixture.score[1] > 0:
			break
		if fixture.carrier == first.rider:
			left.press(&"use", true)
	_expect(fixture.score.has(10), "shared goal")
	_expect(
		first.shown == second.shown and first.shown.score == second.shown.score,
		"synchronised score"
	)
	await _capture("cup_goal")
	left.press(&"pause", true)
	var then: float = fixture.elapsed
	_steps(45)
	_expect(left.menu.visible and fixture.elapsed > then + 0.65, "other player keeps playing")
	right.press(&"pause", true)
	then = fixture.elapsed
	_steps(30)
	_expect(fixture.elapsed == then, "both paused")
	right.press(&"pause", true)
	left.press(&"pause", true)
	left.press(&"broom", true)
	_steps(102)
	_expect(
		fixture.players == [-1, 7] and fixture.owner() == 1 and fixture.elapsed > then + 1.4,
		"transfer"
	)
	_expect(not first.playing and first.shown == fixture, "spectator still sees match")
	await _capture("cup_handover")
	right.press(&"broom", true)
	_steps(127)
	_expect(game.session.fixtures.is_empty() and not second.playing, "last rider leaves")
	_expect(first.available() and second.available(), "play again")
	await _same_house(left, right)


func _same_house(left: PlayerScreen, right: PlayerScreen) -> void:
	right.save.house = left.save.house
	right.world.traveller.dress()
	left.press(&"use", true)
	left.command("cup-seeker")
	game.session.clock = 301
	_steps(3)
	_expect(right.world.cup.available(), "join the current game after noon")
	right.press(&"use", true)
	right.command("cup-seeker")
	_steps(15)
	var current: CupMatch = left.world.cup.playing
	if not current or not right.world.cup.playing:
		_expect(false, "join same house game")
		return
	_expect(
		current.players == [0, 7] and current.houses[0] != current.houses[1], "one seeker per side"
	)
	_expect(right.world.flight.mount.broom_id == current.houses[1], "borrow opponent colours")
	_steps(70)
	var pilot: Pilot = right.world.flight
	pilot.at = right.world.cup.stadium.to_global(current.balls[3] - Vector3.UP)
	_steps(2)
	_expect(current.caught_by == 7 and current.score[1] == 150, "second player wins")
	_expect(left.save.cup_wins.is_empty() and right.save.cup_wins == [7], "one award recipient")
	_expect(left.menu.title == "Матч окончен" and right.menu.title == "Победа!", "separate outcome")
	await _capture("cup_results")
	for player: PlayerScreen in [left, right]:
		player.command("close")
	_steps(152)
	_expect(
		game.session.fixtures.is_empty() and not left.world.cup.available(), "no replay after noon"
	)


func _seats(player: PlayerScreen) -> void:
	var cup: HouseCup = player.world.cup
	var stand: Grandstand = cup.stands
	player.save.house = "wing"
	player.world.traveller.dress()
	var walker: Traveller = player.world.traveller
	player.press(&"use", true)
	_expect(player.menu.has_action("cup-watch"), "offer a spectator route at the pitch")
	player.command("cup-watch")
	_expect(follow(player, 30), "follow compass to own stand")
	for id: String in School.HOUSES:
		player.save.house = id
		walker.dress()
		var home: SpectatorBank = stand.home()
		var other: SpectatorBank = cup.art.banks[(cup.art.banks.find(home) + 1) % 4]
		walker.place(SchoolPaths.flat(other.to_global(other.approach)), other.global_rotation.y)
		_steps(3)
		_expect(stand.nearby() == other, "approach another crest " + id)
		player.press(&"use", true)
		_expect(
			not stand.seated and walker.destination == "grandstand", "foreign seat denied " + id
		)
		if not follow(player, 36):
			_expect(false, "walk to crest " + id)
			return
		_steps(6)
		_expect(stand.nearby() == home and player.hint().begins_with("Сесть"), "at own crest " + id)
		var foot: Vector2 = walker.point
		if id == "wing":
			await _capture("crest")
		player.press(&"use", true)
		_steps(82)
		if not stand.seated or not stand.fixture:
			_expect(false, "sit in the stands " + id)
			return
		_expect(stand.bank == home and walker.hero.seated == 1, "own seat " + id)
		var seat: Vector3 = home.to_global(home.seat(player.save.player))
		_expect(walker.hero.global_position.distance_to(seat) < 0.54, "sit on cushion " + id)
		_expect(
			walker.camera.is_position_in_frustum(cup.stadium.global_position), "view of pitch " + id
		)
		_expect(stand.fixture.elapsed > 1 and stand.fixture.owner() < 0, "AI match for a spectator")
		_expect(not cup.playing and not player.world.flight.active, "spectating on foot")
		await _capture("stand_" + id)
		var heading: float = walker.yaw
		player.controls.keys[&"right"] = true
		player.command("cast")
		_steps(18)
		player.controls.clear()
		_expect(absf(angle_difference(heading, walker.yaw)) > 0.2, "look around " + id)
		_expect(walker.hero.greet > 0.1, "cheer for the team")
		player.command("pause")
		var before: float = stand.fixture.elapsed
		_steps(3)
		_expect(stand.fixture.elapsed == before, "pause unattended match")
		player.command("close")
		_steps(6)
		if id == "wing":
			await _frames(3)
			_expect(player.ui.hits.has("use"), "touch exit visible")
			if player.ui.hits.has("use"):
				var button: Vector2 = player.ui.hits["use"].get_center()
				player.pointer_down(3, button, true)
				player.pointer_up(3, button)
		else:
			player.press(&"use", true)
		_steps(3)
		_expect(not stand.seated and walker.point.distance_to(foot) < 0.12, "back on safe ground")
		_expect(
			game.session.fixtures.is_empty() and player.save.cup_wins.is_empty(), "no free wins"
		)
	player.command("travel_day/8")
	_steps(12)
	player.press(&"use", true)
	_steps(77)
	_expect(stand.seated and not stand.fixture, "quiet practice day")
	await _capture("quiet_stand")
	player.command("jump")
	_expect(not stand.seated and walker.hero.seated == 0, "leave with jump")
	player.command("schedule")
	_expect(player.menu.has_action("cup-watch"), "stands are on the timetable on a quiet day")
	player.command("close")
	player.save.house = ""
	player.command("use")
	_expect(not stand.seated, "seat requires admission")


func _two_seats(left: PlayerScreen, right: PlayerScreen) -> void:
	right.save.house = left.save.house
	right.world.traveller.dress()
	for player: PlayerScreen in [left, right]:
		var home: SpectatorBank = player.world.cup.stands.home()
		player.world.traveller.place(SchoolPaths.flat(home.to_global(home.approach)))
		player.press(&"use", true)
	_steps(112)
	var fixture: CupMatch = left.world.cup.stands.fixture
	if not fixture:
		_expect(false, "two seats in the same bank")
		return
	_expect(
		fixture == right.world.cup.stands.fixture and fixture.viewers == [true, true],
		"shared match"
	)
	_expect(absf(fixture.elapsed - 112.0 / 60) < 0.001, "only one spectator clock")
	var a: Vector3 = left.world.traveller.hero.position
	var b: Vector3 = right.world.traveller.hero.position
	_expect(a.distance_to(b) > 1.8 and left.world.partner.visible, "separate seats")
	await _capture("two_seats")
	right.command("use")
	_expect(
		left.world.cup.stands.seated and not right.world.cup.stands.seated, "stand independently"
	)
	right.world.traveller.place(SchoolPaths.flat(right.world.cup.stadium.global_position))
	right.command("use")
	right.command("cup-chaser")
	_steps(33)
	_expect(right.world.cup.playing == fixture and fixture.players == [-1, 1], "pilot joins viewer")
	await _capture("spectate_friend")
	left.command("use")
	_expect(
		right.world.cup.playing == fixture and game.session.fixtures.has(7), "keep pilot in game"
	)
