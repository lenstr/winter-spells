extends SchoolProbe

## Exercise both cameras through WinterGame, including shared time and
## the partner mirror pass. A single-player launch joins from the wardrobe.
var left: PlayerScreen
var right: PlayerScreen
var touch: bool


func exercise() -> void:
	if PhoneGraphics.enabled:
		await _phone()
		return
	touch = "--fingers" in OS.get_cmdline_user_args() or DisplayServer.is_touchscreen_available()
	if game.players.size() == 1:
		game.players[0].command("duo")
		await _frames(3)
	_expect(game.players.size() == 2, "join from wardrobe")
	if game.players.size() != 2:
		return
	left = game.players[0]
	right = game.players[1]
	await _sorting()
	await _yard()
	await _gate()
	await _flight()
	await _school()
	await _resume()


func _tick(steps: int = 1) -> void:
	for i: int in range(steps):
		game._process(1.0 / 60)


func _sorting() -> void:
	for player: PlayerScreen in game.players:
		enroll(player)
		player.ui.touch_mode = touch
	_tick(19)
	await _capture("same_queue")
	for player: PlayerScreen in game.players:
		var stage: Stage = player.world
		var waiting: Transform3D = stage.assembly.hall.partner.global_transform
		_expect(
			stage.partner.visible and stage.partner.global_transform.is_equal_approx(waiting),
			"second wizard beside queue"
		)
		_expect(
			not stage.partner_pet.visible and not stage.partner_mount.visible,
			"leave the aisle clear"
		)
	left.press(&"pause", true)
	_tick(150)
	left.press(&"1", true)
	_tick(24)
	await _capture("separate_turns")
	left.command("skip")
	_tick(5)
	_expect(
		left.is_playing() and right.world.assembly.state == &"opening",
		"first pupil leaves independently"
	)
	_expect(
		not left.world.partner.visible and not right.world.partner.visible,
		"no duplicate during separate scenes"
	)
	right.press(&"pause", true)
	_tick(150)
	right.press(&"right", true)
	right.press(&"use", true)
	right.press(&"pause", true)
	_tick(35)
	_expect(left.save.house == "wing" and right.save.house == "grove", "two house choices")
	_expect(
		(
			left.world.traveller.destination == "residence"
			and right.world.traveller.destination == "residence"
		),
		"two guides"
	)
	await _capture("welcome")
	for player: PlayerScreen in game.players:
		_check_buttons(player, ["jump", "broom", "griffin", "cast", "guide"])
		_expect(
			player.ui.action_at(player.ui.hits["cancel_route"].get_center()) == "cancel_route",
			"cancel by touch"
		)
		player.command("cancel_route")
		player.ui.toast("", 0)
		player.world.traveller.home()


func _check_tag(player: PlayerScreen, expected: String) -> void:
	var tag: PartnerBadge = player.ui.buddy
	print(
		"TAG ",
		player.save.player,
		" ",
		tag.text,
		" box ",
		tag.rect,
		" faces ",
		tag.own_face,
		" ",
		tag.partner_face
	)
	_expect(tag.text == expected and tag.rect.has_area(), "recognize " + expected)
	_expect(
		not tag.rect.intersects(tag.own_face) and not tag.rect.intersects(tag.partner_face),
		"both faces clear"
	)


func _check_buttons(player: PlayerScreen, buttons: Array[String]) -> void:
	var hud: GameOverlay = player.ui
	var screen: Rect2 = Rect2(Vector2.ZERO, player.size)
	for key: String in buttons:
		var rect: Rect2 = hud.hits.get(key, Rect2())
		_expect(rect.has_area() and screen.encloses(rect), "onscreen " + key)
		_expect(hud.action_at(rect.get_center()) == key, "tap " + key)
		if touch and key in ["use", "jump", "broom", "griffin", "cast", "guide", "pockets"]:
			_expect(not rect.intersects(hud.stick_area()), "thumb clear of " + key)
			_expect(rect.size.x >= 40 and rect.size.y >= 40, "finger target " + key)
	for index: int in range(buttons.size()):
		var first: Rect2 = hud.hits.get(buttons[index], Rect2())
		for j: int in range(index):
			var second: Rect2 = hud.hits.get(buttons[j], Rect2())
			if first.intersects(second):
				_expect(
					false,
					(
						"overlap "
						+ buttons[index]
						+ " "
						+ buttons[j]
						+ " "
						+ str(first)
						+ " "
						+ str(second)
					)
				)


func _yard() -> void:
	_tick(45)
	await _capture("pair_yard")
	_check_tag(left, "Лина")
	_check_tag(right, "Мира")
	var now: float = game.session.clock
	var eye: Transform3D = left.world.camera.transform
	right.command("hero")
	right.controls.keys[&"up"] = true
	_tick(20)
	right.controls.clear()
	_tick(40)
	_expect(is_equal_approx(game.session.clock - now, 1.0), "one clock tick per frame")
	_expect(
		eye.is_equal_approx(left.world.camera.transform), "second movement leaves first view steady"
	)
	_expect(
		left.world.partner.model_key == right.world.traveller.hero.model_key,
		"partner adopts new costume"
	)
	_expect(
		left.world.partner.global_transform.is_equal_approx(
			right.world.traveller.hero.global_transform
		),
		"same stance in both views"
	)
	await _capture("new_profile")
	_check_tag(left, "Марк")
	right.command("travel_day/28")
	right.ui.toast("", 0)
	_tick(18)
	await _capture("two_seasons")
	_expect(
		left.world.traveller.season == "autumn" and right.world.traveller.season == "winter",
		"independent calendar"
	)
	_expect(
		(
			left.world.partner.model_key.ends_with("_winter")
			and right.world.partner.model_key.ends_with("_autumn")
		),
		"mirror the winter hat"
	)
	var peer: Traveller = right.world.traveller
	var a: Traveller = left.world.traveller
	peer.place(a.point + Vector2(0.06, 0.12))
	_tick(1)
	_expect(
		not left.world.partner.visible and not right.world.partner.visible,
		"meet without overlapping bodies"
	)
	peer.home()
	_tick(7)
	_expect(left.world.partner.visible and right.world.partner.visible, "separate again")


func _gate() -> void:
	var arch: WallPassage = left.world.court.get_node("Architecture/SouthWall/Arch")
	var near: Vector2 = SchoolPaths.flat(arch.to_global(Vector3(0, 0, -6.8)))
	var far_end: Vector2 = SchoolPaths.flat(arch.to_global(Vector3(1.63, 0, 4.4)))
	left.world.traveller.place(near, arch.global_rotation.y + PI)
	right.world.traveller.place(far_end, arch.global_rotation.y)
	_tick(65)
	var head: Vector3 = left.world.partner.joint(&"head")
	var hit: float = Sightline.impact(left.world, left.world.camera.global_position, head)
	_expect(hit >= 1, "both pupils see through the open arch")
	await _capture("gate_clear")
	_check_tag(left, "Марк")
	var pier: Vector3 = arch.to_global(Vector3(3.96, 1.4, 0))
	var along: Vector3 = arch.global_basis.z * 2.5
	var blocked: float = Sightline.impact(left.world, pier - along, pier + along)
	_expect(blocked > 0 and blocked < 1, "stone jamb still blocks the line of sight")


func _flight() -> void:
	for player: PlayerScreen in game.players:
		player.world.traveller.home()
		player.save.tray = Vector2(1, 1)
		player.ui.toast("", 0)
		player.command("griffin")
	_tick(122)
	await _capture("fly_together")
	for player: PlayerScreen in game.players:
		_expect(player.world.flight.active, "mounted")
		_check_buttons(player, ["jump", "griffin", "cast", "use", "pockets"])
	left.command("use")
	_tick(25)
	await _capture("one_race")
	_expect(
		left.world.flight.race.active and not right.world.flight.race.active, "independent races"
	)
	for player: PlayerScreen in game.players:
		player.command("griffin")
	_tick(213)
	_expect(not left.world.flight.active and not right.world.flight.active, "independent landings")


func _school() -> void:
	for player: PlayerScreen in game.players:
		player.world.traveller.home()
		player.save.tray = Vector2(0, 0)
		player.save.souvenirs.assign([0, 1, 2, 3])
		player.ui.toast("", 0)
	left.command("to/bells")
	right.command("to/stars")
	_tick(9)
	await _capture("two_routes")
	for player: PlayerScreen in game.players:
		_check_buttons(player, ["jump", "griffin", "broom", "cast", "guide", "pockets"])
		player.controls.keys[&"guide"] = true
	for i: int in range(1250):
		_tick()
		if left.world.traveller.destination == "" and right.world.traveller.destination == "":
			break
	for player: PlayerScreen in game.players:
		player.controls.clear()
		player.ui.toast("", 0)
	_tick(12)
	await _capture("different_towers")
	_expect(
		left.world.traveller.room == "bells" and right.world.traveller.room == "stars",
		"both arrive at different towers"
	)
	_expect(
		not left.world.partner.visible and not right.world.partner.visible,
		"no visitor in the other tower"
	)
	for player: PlayerScreen in game.players:
		_check_buttons(player, ["jump", "griffin", "broom", "cast", "use", "pockets"])
	var area: Rect2 = left.ui.hits.get("use", Rect2())
	var tap: Vector2 = area.get_center()
	left.pointer_down(3, tap, true)
	left.pointer_up(3, tap)
	_tick(20)
	_expect(left.world.clock.current or left.menu.visible, "left can start the activity")
	_expect(right.is_playing() and not right.world.clock.current, "right can still walk")
	await _capture("one_action")


func _resume() -> void:
	right.command("duo")
	await _frames(6)
	_expect(
		game.players.size() == 1 and game.players[0].save.house == "wing",
		"solo keeps the first profile"
	)
	game.players[0].command("duo")
	await _frames(6)
	left = game.players[0]
	right = game.players[1]
	_tick(15)
	await _capture("resumed_duo")
	_expect(
		right.save.day == 28 and right.save.hero_name() == "Марк" and right.save.house == "grove",
		"restore second profile"
	)
	_expect(
		left.save.day == 0 and left.save.hero_name() == "Мира" and left.save.house == "wing",
		"restore first profile"
	)
	_expect(
		left.world.camera.get_viewport() != right.world.camera.get_viewport(), "separate viewports"
	)
	_expect(
		(
			left.world.context.paths == right.world.context.paths
			and left.world.camera != right.world.camera
		),
		"shared terrain, separate viewpoints"
	)
	right.save.house = ""
	right.save.attended = true
	right.save.day = 0
	left.command("duo")
	await _frames(4)
	game.players[0].command("duo")
	await _frames(5)
	left = game.players[0]
	right = game.players[1]
	_expect(
		left.is_playing() and right.world.assembly != null,
		"welcome a returning guest without a house"
	)
	if right.world.assembly:
		right.command("skip")
		_tick(148)
		right.command("house/2")
		right.command("skip")
		_tick(12)
		_expect(
			left.save.house == "wing" and right.save.house == "star",
			"late choice leaves other house intact"
		)
		await _capture("late_choice")


func _phone() -> void:
	var player: PlayerScreen = game.players[0]
	await _capture("solo_creator")
	_expect(game.players.size() == 1, "one screen on launch")
	_expect(not player.wardrobe.hits.has("duo"), "no join button in the workshop")
	player.command("duo")
	await _frames(3)
	_expect(game.players.size() == 1 and game.players[0] == player, "ignore join command")
	enroll(player)
	await _capture("solo_sorting")
	_expect(not player.ui.hits.has("duo"), "no join button at sorting")
	var advance: Rect2 = player.ui.hits["advance"]
	var skip: Rect2 = player.ui.hits["skip"]
	_expect(not advance.intersects(skip), "separate sorting actions")
	player.command("skip")
	player.command("pause")
	await _capture("solo_pause")
	_expect(player.menu.visible and not player.menu.has_action("duo"), "solo pause menu")
	game.session.set_duo(true)
	await _frames(3)
	_expect(game.players.size() == 1 and game.players[0] == player, "no split on mode request")
	var backup: YearArchive = YearArchive.decode(game.session.ledger.snapshot())
	backup.duo = true
	backup.players[0].day = 7
	backup.players[1].day = 17
	var mobile: Ledger = Ledger.new("", false)
	_expect(mobile.restore(backup, -1, 0, true), "import a desktop pair")
	var saved: YearArchive = YearArchive.decode(mobile.snapshot())
	_expect(not mobile.duo and not saved.duo, "desktop pair opens solo")
	_expect(saved.players[0].day == 7 and saved.players[1].day == 17, "retain both heroes")
