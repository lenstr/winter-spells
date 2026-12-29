extends SchoolProbe


## Goes through the native LineEdit, independently of the browser input bridge.
func exercise() -> void:
	await _capture("wardrobe")
	if "--native-scale" in OS.get_cmdline_user_args():
		await _check_density()
	for player: PlayerScreen in game.players:
		await _design(player)
	for player: PlayerScreen in game.players:
		player.wardrobe.set_process(false)
		player.command("submit")
		player.command("slot/" + str(player.save.player))
		_expect(player.wardrobe.sealed and not player.world, "confirm before loading the school")
	await _capture("letter")
	for player: PlayerScreen in game.players:
		_expect(
			player.wardrobe.hits.is_empty() and not player.wardrobe._input_name.visible,
			"submit is idempotent while loading"
		)
		_expect(
			player.wardrobe.draft.slot == 1 - player.save.player, "sealed costume cannot change"
		)
		player.wardrobe.set_process(true)
	await _wait_for_assembly()
	await _frames(3)
	for player: PlayerScreen in game.players:
		var ceremony: Procession = player.world.assembly
		ceremony.invite()
		ceremony.advance(2.42)
		player.command("house/" + str(player.save.player))
		player.command("skip")
		player.command("cancel_route")
		simulate(player, 0.64)
		_expect(player.save.hero_name() == _name(player), "name applied to selected slot")
	await _capture("created")
	if "--native-scale" in OS.get_cmdline_user_args():
		for player: PlayerScreen in game.players:
			var drawn: Vector2i = player.viewport.size
			print("WORLD ", player.size, " drawn ", drawn)
			var pixels: Vector2 = player.size * game.get_window().content_scale_factor
			_expect(drawn == Vector2i(pixels.round()), "one scene pixel per display pixel")
			player.save.economy = true
			player.resize_game()
			_expect(player.viewport.size.x <= player.size.x, "economy keeps the UI separate")
			player.save.economy = false
			player.resize_game()
			_expect(player.viewport.size == drawn, "restore native resolution")
	for player: PlayerScreen in game.players:
		await _change(player)
	await _capture("unlocked")
	for player: PlayerScreen in game.players:
		player.command("hero")
		_expect(player.save.hero_name() == _name(player), "edited slot survives a full cycle")


## Feed mouse coordinates from actual backing pixels. Passing a command
## directly to the page would miss a doubled or missing input transform.
func _check_density() -> void:
	var window: Window = game.get_window()
	var scale: float = DisplayServer.screen_get_scale(window.current_screen)
	print("WINDOW ", window.size, " canvas ", game.size, " scale ", window.content_scale_factor)
	_expect(is_equal_approx(window.content_scale_factor, scale), "macOS display scale")
	_expect(Vector2(window.size).is_equal_approx(game.size * scale), "canvas covers window")
	for player: PlayerScreen in game.players:
		var page: WardrobePage = player.wardrobe
		var actual: Vector2 = Vector2(page._mirror.size)
		print("MIRROR ", page.portrait.size, " drawn ", actual)
		_expect(actual.x + 1 >= page.portrait.size.x * scale, "sharp preview")
		var before: float = page.angle
		var target: Vector2 = page.hits["turn/1"].get_center()
		var point: Vector2 = (player.position + target) * scale
		for down: bool in [true, false]:
			var event: InputEventMouseButton = InputEventMouseButton.new()
			event.position = point
			event.global_position = point
			event.button_index = MOUSE_BUTTON_LEFT
			event.pressed = down
			window.push_input(event)
		await _frames(2)
		_expect(is_equal_approx(page.angle - before, PI / 4), "mouse at the rendered button")
		page.angle = before


func _name(player: PlayerScreen) -> String:
	return "Майя-Луиза" if player.save.player else "Лев Весенний"


func _design(player: PlayerScreen) -> void:
	var editor: WardrobePage = player.wardrobe
	var side: int = player.save.player
	var slot: int = 1 - side
	var presets: Array[String] = School.SECOND if side else School.FIRST
	for index: int in range(2):
		player.command("slot/%d" % index)
		_expect(editor.draft.name == presets[index], "suggested name %d/%d" % [side, index])
		_expect(editor.draft.style == index, "automatic hairstyle")
	player.command("style/2")
	player.command("slot/%d" % slot)
	player.command("colour/3")
	player.command("robe/5")
	player.command("winter")
	var draft: HeroProfile = editor.draft
	_expect(
		draft.style == 2 and draft.colour == 3 and draft.robe == 5 and editor.winter, "kept choices"
	)
	var original: float = editor.angle
	player.command("turn/1")
	_expect(is_equal_approx(editor.angle - original, PI / 4), "45 degree turn")
	await _capture("winter_" + str(side))
	var field: LineEdit = editor._input_name
	_expect(not field.get_rect().intersects(editor.hits["slot/0"]), "name and selectors separated")
	editor.touch_name()
	await _frames(2)
	_expect(field.has_focus() and field.is_editing(), "edit name")
	field.select_all()
	_type("я".repeat(55))
	await _frames(2)
	_expect(draft.name.length() == 50, "50 character limit")
	field.select_all()
	_type("28*+")
	await _frames(2)
	_expect(draft.name.is_empty(), "discard symbols")
	player.command("submit")
	_expect(player.wardrobe == editor and not player.world, "reject empty profile")
	await _capture("blank_name_" + str(side))
	_expect(not editor.hits.has("submit"), "submit inactive until name has letters")
	if not editor.typing():
		editor.touch_name()
	_type(_name(player))
	await _frames(2)
	_expect(draft.name == _name(player), "Cyrillic text and spaces")
	editor.release_name()
	await _frames(2)


func _type(value: String) -> void:
	for letter: String in value:
		for down: bool in [true, false]:
			var event: InputEventKey = InputEventKey.new()
			event.pressed = down
			event.unicode = letter.unicode_at(0)
			Input.parse_input_event(event)
			Input.flush_buffered_events()


func _change(player: PlayerScreen) -> void:
	var save: Progress = player.save
	var profile: Dictionary = save.profile.encode()
	player.command("pause")
	player.command("edit")
	var editor: WardrobePage = player.wardrobe
	player.command("slot/%d" % player.save.player)
	player.command("robe/1")
	_expect(editor.draft.name == _name(player), "name survives switching gender")
	await _capture("change_" + str(save.player))
	player.command("cancel")
	_expect(save.profile.encode() == profile, "cancel leaves saved look unchanged")
	player.command("pause")
	player.command("edit")
	player.command("slot/0")
	player.command("submit")
	_expect(save.hero == 0 and save.hero_name() == _name(player), "updated hero")
	for medal: String in School.AWARDS:
		save.award(medal)
	player.command("hero")
	_expect(save.hero_name() == ("Марк" if save.player else "Лев"), "second preset")
	player.command("hero")
	_expect(save.hero_name() == ("Селена" if save.player else "Ива"), "third hero unlocked")
	simulate(player, 0.66)
