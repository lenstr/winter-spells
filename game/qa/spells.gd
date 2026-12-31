extends SchoolProbe

## The dock of learned spells on the ground, by the lake and in the cell.
## Keyboard, touch and gamepad actions go through the same entry points
## as the real devices.
const ALL: Array[String] = [
	"broom", "griffin", "shield", "vision", "mouse", "cat", "dog", "eagle", "fox", "fish"
]
var touch: bool = false


func exercise() -> void:
	novice = true
	touch = "--touch" in OS.get_cmdline_user_args()
	var player: PlayerScreen = pupil()
	if game.players.size() > 1:
		await _pair(player, pupil(1))
		return
	player.ui.touch_mode = touch
	player.world.traveller.home()
	player.ui.toast("", 0)
	await _first_steps(player)
	await _dock(player)
	await _charms(player)
	await _pad(player)
	await _wind(player)
	_belfry(player)
	await _cell(player)


func _slots(player: PlayerScreen) -> Array[String]:
	return player.ui.spells.slots


func _tap(player: PlayerScreen, key: String) -> void:
	await _frames(3)
	var area: Rect2 = player.panel().hits.get(key, Rect2())
	_expect(area.has_area(), "control " + key)
	player.pointer_down(3, area.get_center(), touch)
	player.pointer_up(3, area.get_center())
	simulate(player, 0.1)
	await _frames(3)


## Every control is on the screen, large enough and free of the others.
func _check(player: PlayerScreen, label: String) -> void:
	await _frames(3)
	var hud: GameOverlay = player.ui
	var screen: Rect2 = Rect2(Vector2.ZERO, player.size)
	var keys: Array[String] = []
	for key: String in hud.hits:
		var action: String = key.get_slice("/", 0)
		if (
			action
			in [
				"spell",
				"form",
				"spellbook",
				"broom",
				"griffin",
				"jump",
				"cast",
				"use",
				"guide",
				"pockets"
			]
		):
			keys.append(key)
	for i: int in range(keys.size()):
		var rect: Rect2 = hud.hits[keys[i]]
		_expect(screen.encloses(rect), "%s onscreen %s %s" % [label, keys[i], rect])
		if touch:
			_expect(minf(rect.size.x, rect.size.y) >= 38, "%s finger %s" % [label, keys[i]])
			_expect(not rect.intersects(hud.stick_area()), "%s stick %s" % [label, keys[i]])
		for j: int in range(i):
			var other: Rect2 = hud.hits[keys[j]]
			_expect(not rect.intersects(other), "%s apart %s %s" % [label, keys[i], keys[j]])


func _first_steps(player: PlayerScreen) -> void:
	for id: String in ALL:
		if player.world.spells.knows(id):
			print("ALREADY_KNOWN ", id)
	if player.world.spells.forms().is_empty():
		await _check(player, "new")
		_expect("form" not in _slots(player) and "book" in _slots(player), "learned spells only")
		await _capture("spells_new")
		player.press(&"3", true)
		_expect(player.menu.page == "spellbook", "unlearned spell opens the book")
		_expect(player.menu.has_action("learn/mouse"), "way to the first animal")
		_expect(not player.menu.has_action("learn/cat"), "one animal at a time")
		await _capture("spells_book")
		player.command("close")
		player.command("form/mouse")
		_expect(player.world.traveller.form.is_empty(), "locked animal stays locked")


func _dock(player: PlayerScreen) -> void:
	for id: String in ALL:
		player.save.learn(id)
	simulate(player, 0.1)
	await _check(player, "all")
	_expect(
		_slots(player) == (["broom", "griffin", "shield", "vision", "form"] as Array[String]),
		"complete dock " + str(_slots(player))
	)
	await _capture("spells_dock")
	await _tap(player, "spell/form")
	_expect(player.ui.spells.open, "animals unfold")
	await _check(player, "fan")
	await _capture("spells_fan")
	# A tap on the ground only folds the fan.
	var spot: Vector2 = Vector2(player.size.x * 0.5, player.size.y * 0.4)
	player.pointer_down(4, spot, touch)
	player.pointer_up(4, spot)
	_expect(not player.ui.spells.open and player.world.traveller.hero.spell <= 0, "fold, no cast")
	await _tap(player, "spell/form")
	await _tap(player, "form/fox")
	_expect(player.world.traveller.form == "fox", "become a fox")
	await _capture("spells_fox")
	player.command("cast")
	_expect(player.world.traveller.hero.spell <= 0, "no wand in paws")
	await _tap(player, "spell/form")
	_expect(player.world.traveller.form.is_empty(), "human again with one press")
	await _tap(player, "spell/form")
	await _tap(player, "form/fish")
	simulate(player, 1.1)
	_expect(player.world.traveller.hero.guise.shown == "fish", "choose the sixth form")
	await _tap(player, "spell/form")
	player.press(&"3", true)
	player.press(&"2", true)
	_expect(player.world.traveller.form == "cat", "digit picks an animal")
	player.press(&"3", true)
	_expect(player.world.traveller.form.is_empty(), "same key returns")
	player.press(&"3", true)
	player.press(&"right", true)
	player.press(&"use", true)
	_expect(player.world.traveller.form == "cat", "arrows and action pick an animal")
	player.press(&"3", true)
	player.press(&"3", true)
	player.press(&"pause", true)
	_expect(not player.ui.spells.open and not player.menu.visible, "Escape only folds the fan")
	simulate(player, 4)


func _charms(player: PlayerScreen) -> void:
	var book: Spellbook = player.world.spells
	player.press(&"1", true)
	_expect(book.active("shield"), "shield")
	simulate(player, 1.1)
	await _capture("spells_shield")
	player.press(&"2", true)
	_expect(not book.active("vision"), "vision needs a goal")
	player.command("to/hall" if player.context.paths.site("hall") else "to/owls")
	_expect(not player.world.traveller.destination.is_empty(), "goal")
	player.press(&"2", true)
	_expect(book.active("vision"), "vision")
	player.ui.toast("", 0)
	simulate(player, 1.8)
	await _check(player, "route")
	await _capture("spells_vision")
	simulate(player, 8)
	_expect(not book.active("shield") and not book.active("vision"), "charms fade")
	player.command("cancel_route")
	var heard: Array[String] = []
	var seal: Callable = func(_player: PlayerScreen, id: String) -> bool:
		heard.append(id)
		return true
	book.answer(seal)
	player.press(&"1", true)
	_expect(heard == (["shield"] as Array[String]) and not book.active("shield"), "seal answers")
	book._answers.clear()


func _pad(player: PlayerScreen) -> void:
	var input: Controls = player.controls
	input.device = 0
	simulate(player, 0.1)
	for i: int in range(4):
		_button(player, JOY_BUTTON_DPAD_RIGHT)
	await _check(player, "pad")
	await _capture("spells_pad")
	_button(player, JOY_BUTTON_DPAD_UP)
	_expect(player.ui.spells.open, "D-pad unfolds the animals")
	_button(player, JOY_BUTTON_B)
	_expect(not player.ui.spells.open and not player.world.flight.active, "B folds, no broom")
	_button(player, JOY_BUTTON_DPAD_UP)
	_button(player, JOY_BUTTON_DPAD_RIGHT)
	await _capture("spells_pad_fan")
	_button(player, JOY_BUTTON_DPAD_UP)
	_expect(player.world.traveller.form == "cat", "D-pad picks an animal")
	_button(player, JOY_BUTTON_DPAD_UP)
	_expect(player.world.traveller.form.is_empty(), "D-pad returns")
	input.device = -1


func _button(player: PlayerScreen, code: JoyButton) -> void:
	for down: bool in [true, false]:
		player.press(player.controls.pad_button(code, down, player.is_menu()), down)
	simulate(player, 0.05)


func _wind(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var book: Spellbook = player.world.spells
	walker.home()
	player.command("spell/tailwind")
	_expect(player.menu.page == "spellbook" and not walker.wind, "locked reward stays locked")
	_expect(not player.menu.has_action("learn/tailwind"), "no school shortcut")
	player.command("close")
	player.save.learn("tailwind")
	player.save.learn("starstep")
	simulate(player, 0.2)
	await _check(player, "wind")
	_expect(
		_slots(player) == (["broom", "griffin", "shield", "vision", "form", "book"] as Array[String]),
		"one book slot for both rewards"
	)
	await _tap(player, "spellbook")
	await _capture("spells_sky_book")
	await _tap(player, "spell/tailwind")
	_expect(book.active("tailwind") and not book.active("starstep"), "wind from the book")
	player.controls.keys[&"up"] = true
	simulate(player, 0.37)
	_expect(absf(walker.velocity.length() - 4.12 * 1.65) < 0.1, "quicker stride")
	await _capture("spells_tailwind")
	player.controls.keys.clear()
	simulate(player, 0.42)
	await _tap(player, "spellbook")
	await _tap(player, "spell/starstep")
	_expect(book.active("tailwind") and book.active("starstep"), "both spells together")
	player.command("jump")
	simulate(player, 0.58)
	_expect(walker.jump_height > 2.6, "high jump")
	await _capture("spells_starstep")
	_shut_door(player)
	simulate(player, 0.61)
	_expect(walker.jump_height > 1.4, "gentle descent")
	simulate(player, 0.71)
	_expect(walker.air_time == 0, "back on the ground")
	book.advance(WindMagic.DURATION)
	_expect(not book.active("tailwind") and not book.active("starstep"), "both expire")
	_expect(walker.wind and not walker.wind.visible, "sparks go out")
	player.command("jump")
	simulate(player, 0.83)
	_expect(walker.air_time == 0, "ordinary jump after expiry")
	walker.home()
	player.command("spell/tailwind")
	_expect(book.active("tailwind"), "can reuse learned magic")
	player.command("broom")
	simulate(player, 0.51)
	_expect(player.world.flight.active and not book.active("tailwind"), "no boost on a broom")
	player.world.flight.land()
	simulate(player, 4)
	_expect(not player.world.flight.active, "back from flight")
	walker.home()


func _shut_door(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var start: Vector2 = walker.point
	var door := SchoolDoor.new()
	door.locked = true
	door.rotation.y = walker.yaw
	door.position = Vector3(start.x, walker.floor_y, start.y) + door.basis * Vector3.FORWARD * 0.48
	player.world.add_child(door)
	walker.doors.append(door)
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	walker.velocity = Vector2.UP.rotated(-walker.yaw) * 7.35 * WindMagic.QUICKEN
	player.tick(0.08)
	player.controls.keys.clear()
	_expect(walker.point.is_equal_approx(start), "wind and high jump cannot skip a locked door")
	walker.doors.erase(door)
	door.free()


func _belfry(player: PlayerScreen) -> void:
	_expect(journey(player, "to/bells", 60), "walk to the belfry")
	player.world.spells.charm(player, "starstep")
	_expect(not player.world.spells.active("starstep"), "no high jumps in the tower")
	player.press(&"1", true)
	_expect(not player.world.spells.active("shield"), "digits ring the bells")
	player.world.spells.transform(player, "cat")
	player.press(&"3", true)
	_expect(player.world.traveller.form.is_empty(), "a cat can still turn back")


func _cell(player: PlayerScreen) -> void:
	player.save.friendship = "dive"
	player.save.rescue = "prison"
	player.save.captive = true
	player.world.depths.resume()
	simulate(player, 2)
	player.ui.toast("", 0)
	_expect(player.world.depths.captive and player.is_playing(), "in the cell")
	player.command("spell/starstep")
	_expect(not player.world.spells.active("starstep"), "no high jumps in the cell")
	player.ui.toast("", 0)
	await _check(player, "cell")
	_expect(
		_slots(player) == (["shield", "vision", "form"] as Array[String]), "no flight in the cell"
	)
	await _capture("spells_cell")
	player.world.spells.offer_forms(player)
	simulate(player, 0.1)
	await _check(player, "cell fan")
	await _capture("spells_cell_fan")
	await _tap(player, "form/mouse")
	_expect(player.world.traveller.form == "mouse", "mouse in the cell")
	simulate(player, 0.5)
	_expect(player.world.traveller.form == "mouse", "stays a mouse")
	await _capture("spells_cell_mouse")
	await _tap(player, "spell/form")
	_expect(player.world.traveller.form.is_empty(), "pupil again in the cell")
	player.command("learn/cat")
	_expect(player.world.depths.captive and not player.menu.visible, "lessons wait outside")


## Two pupils own separate spells, docks and choices.
func _pair(left: PlayerScreen, right: PlayerScreen) -> void:
	for player: PlayerScreen in game.players:
		player.ui.touch_mode = touch
		player.world.traveller.home()
		player.ui.toast("", 0)
	for id: String in ALL:
		left.save.learn(id)
	right.save.learn("mouse")
	right.save.learn("shield")
	simulate(left, 0.1)
	simulate(right, 0.1)
	await _check(left, "left")
	await _check(right, "right")
	_expect("book" not in _slots(left) and "book" in _slots(right), "separate books")
	left.press(Controls.key_action(KEY_3, 0, true), true)
	_expect(left.ui.spells.open and not right.ui.spells.open, "fan of the first pupil")
	right.press(Controls.key_action(KEY_BRACKETLEFT, 1, true), true)
	_expect(
		right.world.spells.active("shield") and not left.world.spells.active("shield"),
		"shield of the second pupil"
	)
	right.press(Controls.key_action(KEY_BACKSLASH, 1, true), true)
	_expect(right.ui.spells.open, "backslash unfolds")
	simulate(left, 0.8)
	simulate(right, 0.8)
	await _check(left, "left fan")
	await _check(right, "right fan")
	await _capture("spells_pair")
	right.press(Controls.key_action(KEY_BACKSLASH, 1, true), true)
	_expect(not right.ui.spells.open, "backslash folds")
	right.press(Controls.key_action(KEY_BACKSLASH, 1, true), true)
	right.press(Controls.key_action(KEY_ENTER, 1, true), true)
	_expect(
		right.world.traveller.form == "mouse" and left.world.traveller.form.is_empty(), "one mouse"
	)
	left.press(&"pause", true)
	left.controls.device = 0
	right.controls.device = 1
	simulate(left, 0.1)
	simulate(right, 0.1)
	await _check(left, "left pad")
	await _capture("spells_pair_pads")
