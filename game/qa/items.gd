extends SchoolProbe


func exercise() -> void:
	var hero: PlayerScreen = pupil()
	var friend: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var count: String = str(game.players.size())
	var ui: GameOverlay = hero.ui
	var tray: InventoryTray = ui.pockets
	if "--fingers" in OS.get_cmdline_user_args():
		ui.touch_mode = true
	simulate(hero, 0.42)
	_expect(hero.save.tray.x < 0, "start hidden")
	hero.press(&"inventory", true)
	await _capture("inventory_empty" + count)
	var actual: SatchelPage = hero.menu.activity as SatchelPage
	if not actual:
		_expect(false, "satchel")
		return
	_expect(actual.bag.items.size() == 1 and actual.bag.items[0].icon == "wand", "first item")
	var pin: Vector2 = hero.menu.hits["pin"].get_center()
	hero.pointer_down(-1, pin, false)
	hero.pointer_up(-1, pin)
	_expect(hero.save.tray == Vector2(1, 0), "pin first inventory")
	hero.press(&"pause", true)
	simulate(hero, 0.18)
	await _capture("inventory_top" + count)
	_expect(tray.rect.position.y < hero.size.y / 3 and tray.rect.end.x <= hero.size.x, "top corner")
	if ui.hits.has("journal_card"):
		_expect(not tray.rect.intersects(ui.hits.journal_card), "quest unobstructed")
	if friend:
		_expect(friend.save.tray.x < 0, "hidden in second view")
		friend.command("inventory")
		await _frames(3)
		friend.press(&"use", true)
		friend.press(&"pause", true)
		_expect(friend.save.tray == Vector2.ZERO, "pin second inventory")
	hero.command("to/garden")
	simulate(hero, 0.07)
	await _capture("inventory_route" + count)
	_expect("guide" in ui.hits and not tray.rect.intersects(ui.hits.guide), "guide stays clear")
	hero.command("cancel_route")
	simulate(hero, 0.07)
	await _frames(3)
	var start: Vector2 = tray.rect.get_center()
	var bottom: Vector2 = hero.size * Vector2(0.26, 0.84)
	hero.pointer_down(-1, start, false)
	hero.pointer_move(-1, bottom)
	hero.pointer_up(-1, bottom)
	simulate(hero, 0.12)
	await _capture("inventory_bottom" + count)
	_expect(tray.rect.position.y > hero.size.y * 0.65 and not hero.menu.visible, "mouse drag")
	var restore: Progress = Progress.decode(hero.save.encode(), hero.save.player)
	_expect(restore.tray.is_equal_approx(hero.save.tray), "restore fractions")
	_full_bag(hero)
	simulate(hero, 0.24)
	await _capture("inventory_large" + count)
	_expect(tray.bag.items.size() == 20, "full bag")
	_expect(
		tray.bag.items[1].icon == "bracelet" and tray.bag.items[2].icon == "pearl",
		"friendship before amulet"
	)
	_expect(
		tray.rect.end.x <= hero.size.x and tray.rect.end.y <= hero.size.y, "full tray fits view"
	)
	var previous: Rect2 = tray.rect
	var touch: Vector2 = previous.get_center()
	hero.pointer_down(1, touch, true)
	for j: int in range(1, 9):
		hero.pointer_move(1, touch.lerp(Vector2(hero.size.x * 0.61, 18), j * 0.125))
	hero.pointer_up(1, Vector2(hero.size.x * 0.61, 18))
	simulate(hero, 0.12)
	await _capture("inventory_touch" + count)
	_expect(tray.rect.position.y < previous.position.y - 80, "finger drag")
	if friend:
		_expect(friend.save.tray == Vector2.ZERO, "split drag isolation")
	start = tray.rect.get_center()
	hero.pointer_down(2, start, true)
	hero.pointer_up(2, start)
	await _capture("inventory_full" + count)
	_expect(hero.menu.activity is SatchelPage and hero.menu.max_scroll > 0, "tap tray")
	hero.pointer_down(3, hero.menu.page_rect.get_center(), true)
	hero.pointer_move(3, Vector2(120, -1500))
	hero.pointer_up(3, Vector2(120, -1500))
	await _capture("inventory_scrolled" + count)
	_expect(hero.menu.scroll > 0 and hero.menu.visible, "swipe list")
	hero.command("pin")
	hero.command("close")
	simulate(hero, 0.21)
	await _frames(4)
	_expect(hero.save.tray.x < 0 and not ui.hits.has(InventoryTray.KEY), "hide again")


func _full_bag(player: PlayerScreen) -> void:
	var save: Progress = player.save
	save.profile.name = "Т".repeat(50)
	save.friendship = "dive"
	save.rescue = "pearl"
	save.souvenirs.assign([0, 1, 2, 3])
	save.house = "wing"
	save.broom = true
	save.medals.assign(School.AWARDS)
	save.seals.assign(School.TRIALS)
	save.cup_wins.assign([7, 14, 28])
