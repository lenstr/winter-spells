extends SchoolProbe


func exercise() -> void:
	if "--from-web" in OS.get_cmdline_user_args():
		await _cross_platform()
		return
	var hero: PlayerScreen = game.players[0]
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var player_count: int = game.players.size()
	var source: Progress = Progress.new(0)
	source.profile = HeroProfile.fresh(0)
	source.profile.name = "Тея"
	source.day = 23
	source.caught.assign([1, 4, 8])
	source.house = "grove"
	source.seals.assign(["bells"])
	source.award("brew")
	source.muted = true
	source.levels["score"] = 42
	source.economy = true
	source.tray = Vector2(0.69, 0.12)
	source.rescue = "pearl"
	source.friendship = "dive"
	source.reunited = true
	var raw: String = JSON.stringify(source.encode())
	await _frames(3)
	_expect(hero.wardrobe and "saves" in hero.panel().hits, "load from a new game")
	hero.command("saves")
	await _capture("transfer_boot")
	_expect(
		hero.transfer and not hero.is_playing() and not hero.wardrobe.visible, "modal above creator"
	)
	hero.transfer.read_copy("[]")
	_expect(not hero.transfer.pending and hero.transfer.page == "saves", "malformed record")
	var path: String = "user://transfer-%d.json" % Time.get_ticks_usec()
	if not OS.has_feature("web"):
		_expect(ArchivePicker.save_to(path, raw), "original profile on disk")
		hero.transfer.picker._picked(path)
	else:
		hero.transfer.read_copy(raw)
	await _capture("transfer_choose")
	_expect(
		hero.transfer.page == "choose-save" and not hero.transfer.has_action("both"),
		"no invented second player"
	)
	hero.command("pick/0")
	await _capture("transfer_confirm")
	_expect(hero.transfer.focused == "choose", "cancellation first")
	hero.press(&"use", true)
	_expect(hero.transfer.page == "choose-save" and not hero.save.profile, "enter cancels")
	hero.command("pick/0")
	var where: Vector2
	if other:
		other.controls.keys[&"up"] = true
		simulate(other, 0.96)
		other.controls.clear()
		where = other.world.traveller.point
	hero.command("apply")
	await _frames(6)
	hero = game.players[0]
	_expect(
		hero.save.hero_name() == "Тея" and hero.world and hero.save.house == "grove",
		"load original"
	)
	_expect(hero.save.reunited and hero.save.medals == ["brew"], "legacy story")
	_expect(
		hero.save.levels.score == 42 and hero.save.economy and hero.save.muted, "legacy settings"
	)
	_expect(game.players.size() == player_count and not hero.transfer, "keep seats")
	if other:
		_expect(
			game.players[1] == other and other.world.traveller.point == where,
			"second screen remains live"
		)
	if not OS.has_feature("web"):
		_expect(Ledger.read_file(path) == raw, "original bytes unchanged")
		DirAccess.remove_absolute(path)
	simulate(hero, 0.43)
	await _capture("transfer_read")
	hero.command("reset")
	_expect(hero.save.hero_name() == "Тея", "no reset outside confirmation")
	hero.command("pause")
	hero.command("restart")
	await _capture("transfer_reset")
	hero.press(&"use", true)
	_expect(hero.menu.page == "pause", "enter cancels reset")
	hero.command("restart")
	hero.command("reset")
	await _frames(6)
	hero = game.players[0]
	_expect(
		(
			hero.wardrobe
			and not hero.save.profile
			and hero.save.caught.is_empty()
			and hero.save.house.is_empty()
		),
		"start a new year"
	)
	_expect(
		hero.save.levels.score == 42 and hero.save.muted and hero.save.economy, "settings retained"
	)
	_expect(hero.save.tray.is_equal_approx(source.tray), "tray retained")
	if other:
		_expect(
			game.players[1] == other and other.world.traveller.point == where,
			"other profile not reset"
		)
	hero.command("saves")
	_expect(hero.transfer.has_action("undo"), "return point available")
	hero.command("undo")
	hero.command("pick/0")
	hero.command("apply")
	await _frames(6)
	hero = game.players[0]
	_expect(
		hero.save.hero_name() == "Тея" and hero.save.reunited and hero.save.caught.size() == 3,
		"restored before reset"
	)
	hero.press(&"pause", true)
	hero.command("saves")
	hero.press(&"pause", true)
	_expect(
		not hero.transfer and hero.menu.visible and hero.menu.page == "pause", "return to pause"
	)
	await _capture("transfer_restored")


func _cross_platform() -> void:
	var root: String = OS.get_environment("WINTER_RESULTS")
	if not root or OS.has_feature("web"):
		_expect(false, "supply isolated native results folder")
		return
	var file: String = root.path_join("transfer.json")
	var initial: String = Ledger.read_file(file)
	var first: PlayerScreen = game.players[0]
	first.command("saves")
	first.transfer.picker._picked(file)
	_expect(first.transfer.has_action("both"), "macOS accepts both Web players")
	if not first.transfer.has_action("both"):
		return
	first.command("both")
	first.command("apply")
	await _frames(8)
	_expect(game.players.size() == 2, "open saved split screen")
	if game.players.size() != 2:
		return
	first = game.players[0]
	var second: PlayerScreen = game.players[1]
	_expect(
		first.save.hero_name() == "Лев" and first.save.house == "wing", "first player on desktop"
	)
	_expect(
		second.save.hero_name() == "Ласточка" and second.save.day == 24 and second.save.reunited,
		"second player on desktop"
	)
	_expect(
		second.save.levels.effects == 100 and second.save.broom and second.save.tray.x > 0.3,
		"settings from Web"
	)
	_expect(game.session.clock >= 317 and game.session.clock < 360, "shared daylight")
	first.press(&"hero", true)
	simulate(first, 0.42)
	simulate(second, 0.42)
	await _capture("native-import")
	var result: String = root.path_join("return.json")
	_expect(ArchivePicker.save_to(result, game.session.ledger.snapshot()), "desktop copy")
	_expect(Ledger.read_file(file) == initial, "desktop never writes Web copy")
