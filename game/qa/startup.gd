extends SchoolProbe


## Separate startup to an interactive creator, the transition to the hall
## and the first visible frame of the school. A returning pupil takes the
## direct path. Histories and browser stores are disabled by --profile.
func exercise() -> void:
	var returning: bool = "--returning" in OS.get_cmdline_user_args()
	await _frames(1)
	LoadTrace.mark("first_draw")
	print("READY ", Time.get_ticks_msec())
	for player: PlayerScreen in game.players:
		if returning:
			_expect(player.world and not player.wardrobe, "open a returning hero")
		else:
			_expect(player.wardrobe and not player.world, "first view is the creator")
	await _frames(1)
	LoadTrace.mark("second_draw")
	if not returning:
		for player: PlayerScreen in game.players:
			player.command("submit")
		await _frames(1)
		LoadTrace.mark("invitation")
		for player: PlayerScreen in game.players:
			_expect(
				player.wardrobe and player.wardrobe.sealed,
				"invitation submitted before first 3D load"
			)
		var start_frame: int = Engine.get_process_frames()
		await _wait_for_assembly()
		_expect(Engine.get_process_frames() - start_frame > 1, "spread school setup over frames")
		for player: PlayerScreen in game.players:
			_expect(player.world and player.world.assembly, "submit a new profile")
		LoadTrace.mark("hall_draw")
		await _frames(1)
		LoadTrace.mark("hall_present")
		for player: PlayerScreen in game.players:
			player.world.assembly.invite()
			player.world.assembly.advance(2.4)
			player.world.assembly.choose(player.save.player)
			player.command("skip")
			player.command("cancel_route")
			_expect(player.is_playing(), "reach the school")
		LoadTrace.mark("skip")
	game._process(1.0 / 60)
	await _frames(1)
	LoadTrace.mark("school_draw")
	game._process(1.0 / 60)
	await _frames(1)
	LoadTrace.mark("school_present")
	LoadTrace.dump()
	await _capture("returning" if returning else "started")
