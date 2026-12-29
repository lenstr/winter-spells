extends SchoolProbe


func exercise() -> void:
	var left: PlayerScreen = pupil()
	var right: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var calendar: SchoolMenu = left.menu
	left.save.lessons.append(2)
	left.save.caught.append(5)
	await _invitation(left)
	left.press(&"pause", true)
	_expect(calendar.has_action("calendar"), "almanac in pause")
	left.command("calendar")
	if right:
		right.press(&"calendar", true)
		right.command("month/3")
		right.command("day/24")
	await _capture("almanac")
	_check_controls(calendar)
	_expect(not calendar.has_action("travel_day/0"), "today is not a jump")
	_expect(calendar.description.contains("4 сентября утром"), "first tournament")
	var save: Dictionary = left.save.encode()
	var book: SchoolAlmanac = calendar.activity as SchoolAlmanac
	_expect(book != null, "one-page calendar")
	if not book:
		return
	var before: float = game.session.clock
	for month: int in range(12):
		left.command("month/%d" % month)
		for index: int in range(7):
			var value: int = month * 7 + index
			left.command("day/%d" % value)
			if book.draft != value or not book.fixture in School.MATCH_DAYS or left.save.day != 0:
				_expect(false, "previewing day " + str(value))
				return
	_expect(
		book.draft == 83 and left.save.encode() == save, "all 84 dates previewed without saving"
	)
	left.command("month/12")
	left.command("day/84")
	left.command("travel_day/42")
	_expect(book.draft == 83 and left.save.day == 0, "reject stale calendar actions")
	await _capture("august")
	_check_controls(calendar)
	game._process(0.35)
	_expect(game.session.clock == before, "no time elapses while both screens are in menus")
	left.press(&"calendar", true)
	_expect(left.is_playing() and left.save.encode() == save, "cancel with K")
	if right:
		_expect(right.menu.page == "calendar" and right.save.day == 0, "other draft untouched")
		game._process(0.35)
		_expect(is_equal_approx(game.session.clock, before + 0.35), "only one shared interval")
		right.press(&"use", true)
		_expect(
			right.save.day == 24 and right.world.traveller.season == "winter", "independent winter"
		)
		left.command("calendar")
		left.press(&"pause", true)
		_expect(not left.menu.visible, "escape closes the calendar")
	await _jump(left, 1)
	left.command("calendar")
	left.command("month/3")
	_expect(left.menu.has_action("travel_day/22"), "keep day number on month change")
	left.command("day/24")
	left.press(&"pause", true)
	_expect(
		left.save.day == 1 and left.save.lessons.is_empty(),
		"cancel and clear lessons only on travel"
	)
	for day: int in [24, 29, 49, 83, 0]:
		await _jump(left, day)
		simulate(left, 0.42)
		await _capture("day_%d" % day)
	_expect(left.save.caught == [5], "collected stars survive travel")
	if right:
		_expect(right.save.day == 24, "second player stays in December")
	await _lake(left)
	await _night(left, right)


func _invitation(player: PlayerScreen) -> void:
	var record: Dictionary = player.save.encode()
	player.command("journal")
	var page: SchoolMenu = player.menu
	_expect(page.has_action("calendar/emma"), "the December story is discoverable in September")
	await _capture("emma_note")
	player.command("calendar/emma")
	var invitation: SchoolAlmanac = page.activity as SchoolAlmanac
	_expect(
		(
			invitation
			and invitation.draft == FriendshipStory.DECEMBER
			and page.description.contains("Эмма")
		),
		"preview Emma's day"
	)
	await _capture("emma_invitation")
	_expect(page.focused == "travel_day/21", "December still needs a confirmation")
	player.press(&"pause", true)
	_expect(
		player.save.encode() == record and player.is_playing(), "declining keeps today's lessons"
	)


func _check_controls(page: SchoolMenu) -> void:
	var ok: bool = true
	for entry: SchoolMenu.Option in page.entries:
		if (
			not page.hits.has(entry.key)
			or page.action_at(page.hits[entry.key].get_center()) != entry.key
		):
			ok = false
			print("Not clickable ", entry.key)
	_expect(ok and page.entries.size() >= 19, "all months, dates and active action can be tapped")


func _jump(player: PlayerScreen, day: int) -> void:
	player.command("calendar")
	player.command("month/%d" % floori(day / 7.0))
	await _frames(1)
	var page: SchoolMenu = player.menu
	var key: String = "day/%d" % day
	if not page.hits.has(key):
		_expect(false, "date drawn " + key)
		return
	var at: Vector2 = page.hits[key].get_center()
	player.pointer_down(1, at, true)
	player.pointer_up(1, at)
	await _frames(1)
	_expect(page.focused == "travel_day/%d" % day, "confirm with keyboard " + str(day))
	player.press(&"use", true)
	_expect(
		player.save.day == day and player.world.traveller.season == School.season(day),
		"time travel " + School.date(day)
	)


func _lake(player: PlayerScreen) -> void:
	_expect(journey(player, "to/lake"), "pier in September")
	simulate(player, 0.6)
	player.press(&"use", true)
	player.command("ice")
	var trial: LakeGame = player.world.errands.lake
	simulate(player, 0.95)
	_expect(trial.active, "Tim's challenge started")
	var elapsed: float = trial.elapsed
	player.press(&"calendar", true)
	player.command("month/3")
	simulate(player, 1.8)
	player.press(&"pause", true)
	_expect(
		trial.active and trial.elapsed == elapsed and player.save.day == 0,
		"calendar preserves the challenge"
	)
	trial.cancel()
	_expect(journey(player, "to/yard"), "leave the pier")


func _night(player: PlayerScreen, other: PlayerScreen) -> void:
	var session: SchoolSession = game.session
	session.clock = 539.0
	session.tick(1.0)
	_expect(session.dark() == 0, "twilight starts at nine minutes")
	session.tick(30.0)
	_expect(is_equal_approx(session.dark(), 0.5), "twilight midpoint")
	simulate(player, 0.7)
	await _capture("dusk")
	player.command("calendar")
	if other:
		game._process(31.0)
	else:
		session.tick(31.0)
	player.tick(0.01)
	_expect(
		session.night() and session.dark() == 1.0 and session.clock == 600,
		"night after ten minutes"
	)
	simulate(player, 1.55)
	_expect(
		player.ui.bedtime == 7 and not player.ui._show_notice,
		"night prompt waits for the book to close"
	)
	player.command("close")
	simulate(player, 2.1)
	await _capture("bedtime")
	_expect(player.ui._show_notice and player.ui.bedtime > 4.8, "sleep prompt on the HUD")
	player.command("journal")
	simulate(player, 0.1)
	var frozen: float = player.ui.bedtime
	simulate(player, 9)
	_expect(
		is_equal_approx(frozen, player.ui.bedtime), "hidden prompt does not use up visible seconds"
	)
	player.command("close")
	simulate(player, 4.7)
	_expect(player.ui._show_notice, "seven visible seconds, almost over")
	simulate(player, 0.4)
	_expect(not player.ui._show_notice, "sleep prompt dismissed")
	session.tick(3600)
	_expect(session.clock == 600 and player.save.day == 0, "night never changes the date by itself")
	await _jump(player, 24)
	_expect(session.night(), "calendar does not reset twilight")
	player.save.change_day(83)
	session.sleep(0)
	if other:
		session.sleep(1)
	session.tick(1.61)
	_expect(player.save.day == 0 and session.clock == 0, "the year rolls over at dawn")
