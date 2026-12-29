class_name SchoolProbe
extends Node

## Release-build scenes can be exercised on the GPU with an isolated ledger.
## No profile is read or written during these runs.
var game: WinterGame
var failures: int = 0
## Set before pupil() to begin without the skills of the practical lessons.
var novice: bool = false
var _cast_in_arcade: bool = false
var _measure_window: bool = false
var _blocked_since: int = -1
var _active_case: SchoolProbe


func _ready() -> void:
	game = get_parent() as WinterGame
	# AppKit can suspend drawing for a covered window. Image scenarios
	# still need the real GPU framebuffer. Never mix presented and forced
	# frames within a profile. Report window occlusion as a failed run.
	var flags: PackedStringArray = OS.get_cmdline_user_args()
	_measure_window = (("--profile" in flags or "--costs" in flags) and "--offscreen" not in flags)
	set_process(OS.has_feature("macos"))
	if OS.has_feature("macos") and not _measure_window and "--covered" in flags:
		get_window().mode = Window.MODE_MINIMIZED
	if "--practical" in flags:
		_run_case.call_deferred(load("res://game/qa/practical.gd") as GDScript)
	elif "--lanes" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/lanes.gd") as GDScript)
	elif "--circuit" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/circuit.gd") as GDScript)
	elif "--navigation" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/navigation.gd") as GDScript)
	elif "--water" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/water.gd") as GDScript)
	elif "--wind" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/wind.gd") as GDScript)
	elif "--spells" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/spells.gd") as GDScript)
	elif "--sorcery" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/sorcery.gd") as GDScript)
	elif "--bounce" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/bounce.gd") as GDScript)
	elif "--surfaces" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/surfaces.gd") as GDScript)
	elif "--daylight" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/daylight.gd") as GDScript)
	elif "--weather" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/weather.gd") as GDScript)
	elif "--notebooks" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/notebooks.gd") as GDScript)
	elif "--pair" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/pair.gd") as GDScript)
	elif "--lens" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/lens.gd") as GDScript)
	elif "--trails" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/trails.gd") as GDScript)
	elif "--scenery" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/scenery.gd") as GDScript)
	elif "--overflight" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/overflight.gd") as GDScript)
	elif "--tea" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/tea.gd") as GDScript)
	elif "--watch" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/watch.gd") as GDScript)
	elif "--dusk" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/dusk.gd") as GDScript)
	elif "--conversations" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/conversations.gd") as GDScript)
	elif "--portraits" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/portraits.gd") as GDScript)
	elif "--motion" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/motion.gd") as GDScript)
	elif "--forms" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/forms.gd") as GDScript)
	elif "--gait" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/gait.gd") as GDScript)
	elif "--atlas" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/atlas.gd") as GDScript)
	elif "--calendar" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/calendar.gd") as GDScript)
	elif "--aim" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/aim.gd") as GDScript)
	elif "--mixer" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/mixer.gd") as GDScript)
	elif "--sorting" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/sorting.gd") as GDScript)
	elif "--resize-window" in flags:
		_run_case.call_deferred(load("res://game/qa/resize_window.gd") as GDScript)
	elif "--creator" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/creator.gd") as GDScript)
	elif "--hands" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/hands.gd") as GDScript)
	elif "--saves" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/saves.gd") as GDScript)
	elif "--photo" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/photo.gd") as GDScript)
	elif "--campaign" in OS.get_cmdline_user_args() or "--collect" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/campaign.gd") as GDScript)
	elif "--finale" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/finale.gd") as GDScript)
	elif "--items" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/items.gd") as GDScript)
	elif "--beasts" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/beasts.gd") as GDScript)
	elif "--quest-reload" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/quest_reload.gd") as GDScript)
	elif "--arrest" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/arrest.gd") as GDScript)
	elif "--lunch" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/lunch.gd") as GDScript)
	elif "--rescue" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/rescue.gd") as GDScript)
	elif "--palace" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/palace.gd") as GDScript)
	elif "--arrows" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/arrows.gd") as GDScript)
	elif "--river" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/river.gd") as GDScript)
	elif "--village" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/village.gd") as GDScript)
	elif "--kingdom" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/kingdom.gd") as GDScript)
	elif "--friendship" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/friendship.gd") as GDScript)
	elif "--farms" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/farms.gd") as GDScript)
	elif "--travel" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/travel.gd") as GDScript)
	elif "--towns" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/towns.gd") as GDScript)
	elif "--train" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/train.gd") as GDScript)
	elif "--wildlife" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/wildlife.gd") as GDScript)
	elif "--cup" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/cup.gd") as GDScript)
	elif "--airschool" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/airschool.gd") as GDScript)
	elif "--flight" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/flight.gd") as GDScript)
	elif "--chime" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/chime.gd") as GDScript)
	elif "--costs" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/render_costs.gd") as GDScript)
	elif "--forest" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/forest.gd") as GDScript)
	elif "--lodges" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/lodges.gd") as GDScript)
	elif "--valley" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/valley.gd") as GDScript)
	elif "--people" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/people.gd") as GDScript)
	elif "--school-day" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/school_day.gd") as GDScript)
	elif "--audio" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/audio.gd") as GDScript)
	elif "--homes" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/homes.gd") as GDScript)
	elif "--riddles" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/riddles.gd") as GDScript)
	elif "--wings" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/wings.gd") as GDScript)
	elif "--summit" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/summit.gd") as GDScript)
	elif "--galleries" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/galleries.gd") as GDScript)
	elif "--nursery" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/nursery.gd") as GDScript)
	elif "--magic-lessons" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/magic_lessons.gd") as GDScript)
	elif "--academy" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/academy.gd") as GDScript)
	elif "--rooms" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/rooms.gd") as GDScript)
	elif "--check-edits" in OS.get_cmdline_user_args():
		_edited.call_deferred()
	elif LoadTrace.enabled:
		_run_case.call_deferred(load("res://game/qa/startup.gd") as GDScript)
	elif "--comparison" in OS.get_cmdline_user_args():
		_run_case.call_deferred(load("res://game/qa/comparison.gd") as GDScript)
	elif "--profile" in OS.get_cmdline_user_args():
		_profile.call_deferred()
	else:
		_run.call_deferred()


func _process(delta: float) -> void:
	if _measure_window:
		if DisplayServer.window_can_draw():
			_blocked_since = -1
		elif _blocked_since < 0:
			_blocked_since = Time.get_ticks_msec()
		elif Time.get_ticks_msec() - _blocked_since > 650:
			set_process(false)
			_expect(false, "AppKit suspended the window. Repeat or use --offscreen separately.")
			get_tree().quit(1)
		return
	if not DisplayServer.window_can_draw() or not RenderingServer.render_loop_enabled:
		RenderingServer.force_draw.call_deferred(false, delta)


func _frames(count: int) -> void:
	for i: int in range(count):
		await RenderingServer.frame_post_draw


func _wait_for_assembly() -> void:
	for player: PlayerScreen in game.players:
		for frame: int in range(120):
			if not player.wardrobe:
				break
			await _frames(1)
		_expect(not player.wardrobe, "finish loading the school")


func _exit_tree() -> void:
	# A suspended profile can be cancelled in the middle of an await.
	if is_instance_valid(_active_case):
		_active_case.free()


func _capture(id: String) -> void:
	await _frames(4)
	# Long walkthroughs can produce a hundred pictures. On USB only
	# pause for the requested key frames, without skipping any game ticks.
	for flag: String in OS.get_cmdline_user_args():
		if flag.begins_with("--device-photos="):
			if id not in flag.trim_prefix("--device-photos=").split(","):
				return
	var folder: String = OS.get_environment("WINTER_RESULTS")
	if not folder.is_empty() and not OS.has_feature("web"):
		DirAccess.make_dir_recursive_absolute(folder)
		var frame: Image = game.get_viewport().get_texture().get_image()
		frame.save_png(folder.path_join(id + ".png"))
	print("FRAME ", id)
	if OS.has_feature("web"):
		await game.get_tree().create_timer(0.35).timeout
	elif "--device-frames" in OS.get_cmdline_user_args():
		# Allow the USB runner to capture this frame before moving the lens.
		await game.get_tree().create_timer(4.0).timeout


func _check_clock(player: PlayerScreen) -> void:
	var clock: WorldPiece = player.world.court.get_node("Architecture/ClockTower")
	var hand: Node3D = clock.get_node("Hour")
	_expect(
		(
			clock.is_visible_in_tree()
			and player.world.camera.is_position_in_frustum(hand.global_position)
		),
		"castle visible behind the opening procession"
	)


func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error("FAIL " + label)
	else:
		print("PASS ", label)


func _run_case(scenario: GDScript) -> void:
	var test: SchoolProbe = scenario.new()
	_active_case = test
	test.game = game
	game.set_process(false)
	await test.exercise()
	failures += test.failures
	_active_case = null
	test.free()
	game.stop_audio()
	await get_tree().create_timer(0.35).timeout
	await _frames(3)
	print("WINTER_RESULT ", JSON.stringify({"failures": failures}))
	get_tree().quit(1 if failures else 0)


func exercise() -> void:
	pass


## Most probes start in the school. Deliver the letter synchronously there.
## Creator, input and startup probes wait for its normal on-screen frame.
func enroll(player: PlayerScreen) -> void:
	player.command("submit")
	if player.wardrobe:
		player.wardrobe.deliver()
	graduate(player)


## Older scenarios begin with a pupil who has passed the practical lessons.
func graduate(player: PlayerScreen) -> void:
	if not novice:
		for skill: String in AirSchool.COURSES:
			player.save.learn(skill)


func pupil(index: int = 0) -> PlayerScreen:
	var player: PlayerScreen = game.players[index]
	if player.wardrobe:
		enroll(player)
	graduate(player)
	if player.world.assembly:
		if game.session.ledger.duo:
			player.world.assembly.invite()
			player.world.assembly.advance(2.4)
			player.command("house/" + str(index))
		player.command("skip")
	player.command("cancel_route")
	return player


func simulate(player: PlayerScreen, seconds: float) -> void:
	var frames: int = maxi(1, ceili(seconds * 60.0))
	for step: int in range(frames):
		player.tick(seconds / frames)


func journey(player: PlayerScreen, key: String, seconds: float = 30) -> bool:
	player.command(key)
	return follow(player, seconds)


func follow(player: PlayerScreen, seconds: float = 30) -> bool:
	var walker: Traveller = player.world.traveller
	if walker.destination.is_empty():
		return false
	var goal: Vector2 = walker.goal
	player.controls.keys[&"guide"] = true
	for step: int in range(int(seconds * 60.0)):
		player.tick(1.0 / 60)
		if walker.destination.is_empty():
			break
	player.controls.keys.clear()
	if walker.point.distance_to(goal) > 0.6:
		print(
			"Stuck ",
			walker.location,
			" ",
			walker.point,
			" to ",
			goal,
			" via ",
			walker.route.slice(0, 3)
		)
		return false
	simulate(player, 0.24)
	return true


func _run() -> void:
	var player: PlayerScreen = game.players[0]
	await _capture("creator")
	_expect(player.wardrobe != null, "new pupil")
	player.press(&"use", true)
	await _capture("assembly")
	_expect(player.world.assembly != null, "welcome")
	player.world.assembly.invite()
	player.world.assembly.advance(2.4)
	await _capture("choice")
	player.press(&"1", true)
	_expect(player.save.house == "wing", "assignment")
	player.press(&"pause", true)
	player.command("cancel_route")
	await _capture("yard")
	player.controls.keys[&"up"] = true
	for i: int in range(24):
		player.tick(1.0 / 60)
	player.controls.keys.clear()
	_expect(player.world.traveller.point.y < 10, "forward")
	player.press(&"jump", true)
	player.tick(0.18)
	_expect(player.world.traveller.jump_height > 0.4, "jump")
	await _capture("jump")
	player.command("stars")
	player.controls.keys[&"guide"] = true
	for i: int in range(120):
		player.tick(1.0 / 60)
		if player.world.near_star():
			break
	player.controls.keys.clear()
	_expect(player.world.near_star(), "guided approach")
	player.press(&"use", true)
	for i: int in range(45):
		player.tick(1.0 / 60)
	_expect(player.save.caught.size() == 1, "star")
	player.command("pause")
	await _capture("pause")
	player.command("duo")
	await _frames(3)
	if PhoneGraphics.enabled:
		_expect(game.players.size() == 1, "mobile game remains single-player")
	else:
		player = game.players[0]
		var second: PlayerScreen = game.players[1]
		if second.wardrobe:
			second.press(&"use", true)
		await _capture("two_welcome")
		second.command("skip")
		second.world.assembly.advance(2.4)
		second.press(&"3", true)
		second.command("skip")
		_expect(player.save.house == "wing" and second.save.house == "star", "independent houses")
		await _capture("two")
	game.stop_audio()
	await get_tree().create_timer(0.23).timeout
	await _frames(5)
	print("WINTER_RESULT ", JSON.stringify({"failures": failures}))
	get_tree().quit(1 if failures else 0)


func _profile() -> void:
	for player: PlayerScreen in game.players:
		enroll(player)
		player.world.assembly.invite()
		player.world.assembly.advance(2.4)
		player.world.assembly.choose(player.save.player)
		player.command("skip")
		player.command("cancel_route")
	await _frames(1)
	print("READY ", Time.get_ticks_msec())
	await _measure("courtyard")
	if "--mac-render" in OS.get_cmdline_user_args():
		await _profile_resolution()
	if "--towers" in OS.get_cmdline_user_args():
		_place_group(["stars", "bells"])
		await _measure("towers")
		_place_group(["hall", "yard"])
		await _measure("library")
	if "--pupils" in OS.get_cmdline_user_args() or "--adventures" in OS.get_cmdline_user_args():
		await _profile_pupils()
	if "--woods" in OS.get_cmdline_user_args():
		_place_group(["hollow", "glade4"])
		await _measure("grove")
		for player: PlayerScreen in game.players:
			var id: String = "glade%d" % (player.save.player + 3)
			var spot: Dictionary = game.session.paths.waypoints[id]
			player.world.traveller.place(
				SchoolPaths.flat(School.point(spot)), School.number(spot.angle)
			)
			simulate(player, 0.64)
			player.press(&"use", true)
			player.command("stay")
			_expect(player.menu.activity is ForestDuel, "begin profiled duel")
		await _measure("forest_duel")
		for player: PlayerScreen in game.players:
			player.command("close")
	if "--lake" in OS.get_cmdline_user_args():
		_place_group(["lake", "lake"])
		for player: PlayerScreen in game.players:
			if player.save.player:
				player.command("travel_day/21")
			player.world.errands.lake.begin()
		await _measure("lake")
		if game.players.size() > 1:
			_place_group(["lake", "stars"])
			await _measure("shore_and_tower")
	if "--torches" in OS.get_cmdline_user_args():
		await _profile_torches()
	if "--air" in OS.get_cmdline_user_args():
		await _profile_air()
	if "--tournament" in OS.get_cmdline_user_args():
		await _profile_cup()
	if "--cities" in OS.get_cmdline_user_args():
		await _profile_tours()
	if "--highroad" in OS.get_cmdline_user_args():
		await _profile_country()
	if "--abyss" in OS.get_cmdline_user_args():
		await _profile_depths()
	if "--adventures" in OS.get_cmdline_user_args():
		await _profile_adventures()
	game.set_process(false)
	game.stop_audio()
	# Several hundred frames per second can finish before the audio
	# mixer has acknowledged the last stop request.
	await get_tree().create_timer(0.35).timeout
	await _frames(3)
	print("WINTER_RESULT ", JSON.stringify({"failures": failures}))
	get_tree().quit(1 if failures else 0)


## Change only the number of 3D pixels. Use the same camera, display,
## UI and running simulation throughout the sweep.
func _profile_resolution() -> void:
	_expect(OS.has_feature("macos"), "macOS display")
	var scale: float = game.get_window().content_scale_factor
	for width: int in [1920, 3072, 3840, 4608]:
		var factor: float = minf(scale, width / game.size.x)
		for player: PlayerScreen in game.players:
			player.viewport.size = Vector2i((player.size * factor).round())
			player.world.pixel_scale = player.viewport.size.y / player.size.y
		await _measure("mac_%d" % width)
	for player: PlayerScreen in game.players:
		player.resize_game()


func _place_group(places: Array[String]) -> void:
	for index: int in range(game.players.size()):
		var player: PlayerScreen = game.players[index]
		var point: Dictionary = game.session.paths.site(places[index])
		if point.is_empty():
			point = game.session.paths.waypoints[places[index]]
		player.world.traveller.place(
			SchoolPaths.flat(School.point(point)), School.number(point.angle)
		)
		player.tick(0.016)
		player.ui.action = player.hint()


## The crowded moments of a school day: a class at work and a break.
func _profile_pupils() -> void:
	game.set_process(false)
	var hour: float = game.session.clock
	var table: PupilTimetable = PupilTimetable.current()
	game.session.clock = table.lessons[0].x + 20
	for player: PlayerScreen in game.players:
		var room: SchoolSector = player.world.academy.sector("class%d" % player.save.player)
		var aisle: Vector3 = room.to_global(Vector3(0, 0, -2.1))
		player.world.traveller.place(SchoolPaths.flat(aisle), room.global_rotation.y)
		simulate(player, 0.6)
		_expect(room.visible, "class in session")
	await _measure("lesson", true)
	game.session.clock = table.lessons[0].y + 1
	for player: PlayerScreen in game.players:
		player.world.traveller.place(Vector2(0, -60 - 14 * player.save.player), 0)
		simulate(player, 6)
	await _measure("school_break", true)
	game.session.clock = hour
	for player: PlayerScreen in game.players:
		player.world.traveller.home()


## Six seconds at a normal right-stick speed turn through almost a
## full circle. Each viewport draws its own scene and its own actors.
func _panorama(label: String) -> void:
	for player: PlayerScreen in game.players:
		player.controls.camera = Vector2(0.59 if player.save.player == 0 else -0.59, 0)
	await _measure(label, true)
	for player: PlayerScreen in game.players:
		player.controls.clear()


func _profile_adventures() -> void:
	game.set_process(false)
	var rooms: Dictionary[int, String] = {15: "keep_west", 16: "keep_east", 4: "class4"}
	for number: int in rooms:
		var key: String = "class%d" % number
		_place_group([key, key])
		var room: String = rooms[number]
		for player: PlayerScreen in game.players:
			simulate(player, 0.8)
			var stage: Stage = player.world
			_expect(stage.academy.sector(room).visible, "visit " + room)
			if number == 4:
				_expect(stage.playroom.live(), "toys ready")
		await _panorama("playroom" if number == 4 else room)
	for player: PlayerScreen in game.players:
		player.command("travel_day/21")
		_dive_profile(player)
	await _panorama("pearl_square")
	for player: PlayerScreen in game.players:
		var dive: LakeDive = player.world.depths
		var home: Dictionary = dive.paths.waypoints.snail
		player.world.traveller.place(SchoolPaths.flat(School.point(home)), School.number(home.angle))
		simulate(player, 0.65)
	await _panorama("shell_house")
	for player: PlayerScreen in game.players:
		var landing: Dictionary = player.world.depths.paths.waypoints.landing
		player.world.traveller.place(SchoolPaths.flat(School.point(landing)))
		player.controls.keys[&"up"] = true
	await _measure("palace_walk", true)
	for player: PlayerScreen in game.players:
		var dive: LakeDive = player.world.depths
		var hall: Vector3 = dive.level.to_global(Vector3(0, 0, 6.2))
		var hero: Traveller = player.world.traveller
		player.controls.clear()
		_expect(hero.location == "Жемчужная галерея", "walk up the palace steps")
		hero.place(SchoolPaths.flat(hall))
		hero.tilt = 0.21
		simulate(player, 0.65)
		_expect(hero.location == "Жемчужная галерея", "palace interior " + hero.location)
	await _panorama("palace_hall")


func _profile_torches() -> void:
	game.set_process(false)
	var hour: float = game.session.clock
	game.session.clock = 600
	var calendar: Array[int] = []
	for player: PlayerScreen in game.players:
		var stage: Stage = player.world
		stage.errands.lake.cancel()
		calendar.append(player.save.day)
		player.save.change_day(21)
		stage.sync_season()
		var key: String = "grove" if not player.save.player else "star"
		var hall: Node3D = stage.wings.get_node("Skyways/Bridge_" + key)
		var point: Vector3 = hall.to_global(Vector3(0, 0, -6.41))
		stage.traveller.place(SchoolPaths.flat(point), hall.global_rotation.y)
		stage.traveller.tilt = -0.08
		simulate(player, 1.21)
		_expect(stage.penumbra.visible and stage.weather.storm > 0.42, "two torches in a snowstorm")
	await _measure("winter_gallery", true)
	_cast_in_arcade = true
	await _measure("gallery_spells", true)
	_cast_in_arcade = false
	game.session.clock = hour
	for player: PlayerScreen in game.players:
		player.save.change_day(calendar[player.save.player])
		player.world.sync_season()
		player.world.traveller.home()


func _profile_air() -> void:
	game.set_process(false)
	for player: PlayerScreen in game.players:
		player.world.errands.lake.cancel()
		player.world.traveller.home()
		player.command("cancel_route")
		player.press(&"griffin", true)
		_expect(player.world.flight.active, "profile griffin")
	for i: int in range(168):
		game._process(1.0 / 60)
	for player: PlayerScreen in game.players:
		player.press(&"use", true)
	await _measure("air_race", true)
	for player: PlayerScreen in game.players:
		_expect(player.world.flight.race.count >= 3, "three rings during profile")
		player.world.flight.reset()
	_place_group(["pitch", "stars"])
	game.players[0].press(&"broom", true)
	for i: int in range(81):
		game._process(1.0 / 60)
	_expect(game.players[0].world.flight.active, "profile broom")
	await _measure("broom", true)


func _profile_cup() -> void:
	game.set_process(false)
	game.session.clock = 0
	var site: Dictionary = game.session.paths.site("pitch")
	for player: PlayerScreen in game.players:
		player.world.flight.reset()
		player.save.change_day(7)
		player.world.sync_season()
		var start: Vector2 = SchoolPaths.flat(School.point(site))
		if game.players.size() == 2:
			start.y += game.session.paths.pitch.lane_offset * (1 if player.save.player else -1)
		player.world.traveller.place(start, School.number(site.angle))
		player.tick(0.016)
		player.press(&"use", true)
		player.command("cup-chaser")
		_expect(player.world.cup.playing != null, "tournament entry")
	for i: int in range(72):
		game._process(1.0 / 60)
	var fixture: CupMatch = game.players[0].world.cup.playing
	if not fixture:
		return
	var before: float = fixture.elapsed
	await _measure("tournament", true)
	_expect(absf(fixture.elapsed - before - 6) < 0.001, "six seconds on the shared field")
	_expect(game.players[0].world.cup.art.banks.size() == 4, "all stands active")


func _profile_tours() -> void:
	game.set_process(false)
	for number: int in range(2):
		for player: PlayerScreen in game.players:
			var index: int = (number + player.save.player) % 2
			var rail: RailJourney = player.world.rail
			var maximum: int = 0
			var total: int = Time.get_ticks_usec()
			var count: int = 0
			for i: int in range(250):
				var frame: int = Time.get_ticks_usec()
				rail.visit.approach(index)
				maximum = maxi(maximum, Time.get_ticks_usec() - frame)
				count += 1
				if rail.visit.pending and rail.visit.pending.ready():
					break
			print(
				"CITY_PREPARE ",
				index,
				" total ms ",
				(Time.get_ticks_usec() - total) * 0.001,
				" slices ",
				count,
				" largest ",
				maximum * 0.001
			)
			var began: int = Time.get_ticks_usec()
			rail.place = RailJourney.Place.TOWN
			rail.town = index
			rail.visit.arrive(index)
			var loaded: int = Time.get_ticks_usec()
			var visit: TownVisit = rail.visit
			var site: Dictionary = visit.paths.site(visit.trip.route.destination)
			var at: Vector2 = SchoolPaths.flat(School.point(site))
			_expect(
				visit.paths.route(player.world.traveller.point, at).size() > 0, "walk from train"
			)
			print(
				"CITY_LOAD ",
				index,
				" scene ms ",
				(loaded - began) * 0.001,
				" first route ms ",
				(Time.get_ticks_usec() - loaded) * 0.001
			)
			player.world.traveller.place(at, School.number(site.angle))
			simulate(player, 0.65)
			player.press(&"use", true)
			_expect(visit.touring(), "profile excursion")
			simulate(player, 4.0 if index == 0 else 5.5)
		await _measure("balloon" if number == 0 else "cruise", true)
		for player: PlayerScreen in game.players:
			player.world.rail.visit.trip.return_home()


func _profile_depths() -> void:
	game.set_process(false)
	var second: bool = game.players.size() > 1
	var hero: PlayerScreen = game.players[0]
	var other: PlayerScreen = game.players[1] if second else null
	_place_group(["lake", "hall"])
	_dive_profile(hero)
	await _measure("reef_and_hall" if second else "reef", true)
	if other:
		_dive_profile(other)
		_deep_point(other, "waltz")
	_deep_point(hero, "books")
	await _measure("living_mosaics", true)
	var dive: LakeDive = hero.world.depths
	var arrival: Dictionary = dive.paths.waypoints.landing
	hero.world.traveller.place(SchoolPaths.flat(School.point(arrival)))
	hero.controls.keys[&"up"] = true
	await _measure("palace_approach", true)
	hero.controls.clear()
	_expect(hero.world.traveller.location == "Жемчужная галерея", "climb to gallery")
	for home: String in ["snail", "garden"]:
		var room: Dictionary = dive.paths.waypoints[home]
		hero.world.traveller.place(SchoolPaths.flat(School.point(room)), School.number(room.angle))
		await _measure("village_" + home, true)
	for player: PlayerScreen in game.players:
		var big: bool = player.save.player == 0
		var reef: LakeDive = player.world.depths
		var cave: MoonGrotto = reef.mission.scene
		var spot: EncounterZone = cave.shark_area if big else cave.crab_area
		player.save.rescue = spot.key
		reef.trial.arrived()
		player.world.traveller.place(SchoolPaths.flat(spot.station.global_position))
		reef.mission.arrive()
		simulate(player, 0.44)
		_expect(reef.battling, "battle " + spot.key)
	await _measure("shark_and_crabs" if second else "shark", true)


func _dive_profile(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	player.save.friendship = "dive"
	stage.friends.refresh()
	stage.traveller.place(SchoolPaths.flat(stage.friends.pool.global_position))
	simulate(player, 0.37)
	player.press(&"use", true)
	simulate(player, 1.71)
	_expect(stage.depths.below, "submerge")


func _deep_point(player: PlayerScreen, key: String) -> void:
	var stage: Stage = player.world
	for stone: SchoolTrigger in stage.depths.trial.mosaics:
		if stone.key == key:
			stage.traveller.place(SchoolPaths.flat(stone.global_position))
			simulate(player, 0.56)
			_expect(stage.depths.magic.key == key, "show " + key)


func _profile_country() -> void:
	game.set_process(false)
	for player: PlayerScreen in game.players:
		var second: bool = player.save.player == 1
		if second:
			player.command("travel_day/21")
		var route: Skyway = player.world.skyway
		var began: int = Time.get_ticks_usec()
		route.take_paths()
		var loaded: int = Time.get_ticks_usec()
		var x: float = 1440 if second else 218
		player.world.traveller.place(SchoolPaths.flat(route.paths.road.at(x)), -PI / 2)
		simulate(player, 0.12)
		print(
			"ROAD_LOAD setup ",
			(loaded - began) * 0.001,
			" first view ",
			(Time.get_ticks_usec() - loaded) * 0.001
		)
		_expect(route.hike(1), "walk into a farm")
		player.controls.keys[&"guide"] = true
	await _measure("pastures", true)
	for player: PlayerScreen in game.players:
		player.controls.clear()
		player.world.traveller.cancel()
		var route: Skyway = player.world.skyway
		_expect(route.fly(1 if player.save.player == 0 else -1), "fly above pastures")
		simulate(player, 1.35)
	await _measure("country_flight", true)
	for player: PlayerScreen in game.players:
		_expect(player.world.flight.active and player.world.flight.at.y > 54, "full cruise speed")


func _drive(index: int) -> void:
	for player: PlayerScreen in game.players:
		if _cast_in_arcade:
			# Seven simultaneous casts in each viewport, alternating between
			# the two pillars. Include initial shader and shadow creation.
			var phase: int = index % 52
			if phase == 0:
				var aim: Vector2 = Vector2(0.69 if index % 104 == 0 else 0.31, 0.49)
				var cursor: Vector2 = Vector2(player.viewport.size) * aim
				player.world.cast(cursor, false)
			continue
		var pilot: Pilot = player.world.flight
		if not pilot.active or pilot.voyage >= -1:
			continue
		if player.world.cup.playing:
			var flight_time: int = index - 34 * player.save.player
			player.controls.keys[&"up"] = flight_time > 0 and flight_time < 183
			player.controls.keys[&"right"] = flight_time >= 130 and flight_time < 261
			if index % 40 == 0 and player.world.cup.playing.carrier == player.world.cup.rider:
				player.press(&"use", true)
		elif pilot.race.active:
			var heading: float = pilot.race.bearing(pilot)
			var straight: bool = absf(heading) < 0.31
			player.controls.keys[&"up"] = straight
			player.controls.keys[&"left"] = not straight and heading > 0
			player.controls.keys[&"right"] = not straight and heading < 0
		else:
			player.controls.keys[&"up"] = index < 255
			player.controls.keys[&"right"] = index >= 201
	game._process(1.0 / 60)


func _warmup() -> void:
	await _frames(65)


func _finished(frame: int) -> bool:
	return frame >= 360


func _measure(label: String, drive: bool = false) -> void:
	await _warmup()
	var count: int = 0
	var simulation: float = 0
	var times: PackedFloat64Array = []
	var sum: float = 0
	var slow: int = 0
	var draws: int = 0
	var triangles: int = 0
	var latest: int = Time.get_ticks_usec()
	while not _finished(count):
		var at: int = Time.get_ticks_usec()
		if drive:
			_drive(count)
		var work: float = (Time.get_ticks_usec() - at) * 0.001
		simulation += work
		await RenderingServer.frame_post_draw
		var instant: int = Time.get_ticks_usec()
		var frame: float = (instant - latest) * 0.001
		times.append(frame)
		sum += frame
		if frame > 30.0 or (not OS.has_feature("web") and frame > 16.67):
			print(
				"SLOW ",
				label,
				" frame ",
				count,
				" total ",
				frame,
				" step ",
				work,
				" at ",
				game.players[0].world.traveller.hero.position
			)
		if frame > 20.0:
			slow += 1
		draws += int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
		triangles += int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
		latest = instant
		count += 1
	times.sort()
	var result: Dictionary = {
		"location": label,
		"offscreen": OS.has_feature("macos") and "--offscreen" in OS.get_cmdline_user_args(),
		"players": game.players.size(),
		"frames": count,
		"size": str(game.size),
		"view": str(game.players[0].viewport.size),
		"fps": snappedf(1000 * count / sum, 0.01),
		"mean_ms": snappedf(sum / count, 0.01),
		"simulation_ms": snappedf(simulation / count, 0.01),
		"p50_ms": times[floori(count * 0.50)],
		"p95_ms": times[floori(count * 0.95)],
		"p99_ms": times[floori(count * 0.99)],
		"worst_ms": times[-1],
		"over_20": slow,
		"draws": roundi(float(draws) / count),
		"triangles": roundi(float(triangles) / count),
		"gpu_bytes": int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED))
	}
	print("MEASURE ", JSON.stringify(result))
	await _capture(label + str(game.players.size()))


func _edited() -> void:
	var player: PlayerScreen = game.players[0]
	enroll(player)
	player.command("skip")
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var paths: SchoolPaths = walker.paths
	var issues: Array[String] = VerifyLayout.validate(paths, true)
	_expect(issues.is_empty(), "scene collisions, camera and routes " + str(issues))
	var lamp: WorldPiece = stage.court.get_node("Lanterns/West1")
	var marker: WorldAnchor = lamp.get_node("Wick")
	var spot: Vector3 = marker.global_position
	_expect(spot.distance_to(lamp.bulb_position(lamp.fixtures[0])) < 0.002, "wick follows lamp")
	var gate: WallPassage = stage.court.get_node("Architecture/SouthWall/Arch")
	var threshold: WorldAnchor = gate.get_node("Threshold")
	_expect(threshold.global_position.distance_to(Vector3(4.75, 0, 18.86)) < 0.001, "moved doorway")
	await _capture("edited")
	var at_new: Color = stage.bounce.weights_at(spot)
	var gourd: WorldPiece = stage.court.get_node("Урожай/Под клёном")
	var old: Vector3 = Vector3(-5.9, 0, 8.5)
	var autumn: Color = stage.bounce.weights_at(old)
	var candle: Vector3 = gourd.bulb_key(gourd.fixtures[0])
	game.session.toggle_lamp(candle)
	await _frames(4)
	var at_old: Color = stage.bounce.weights_at(old)
	game.session.toggle_lamp(candle)
	await _frames(4)
	print("EDITED light map ", at_old, " / pumpkin ", autumn, " -> ", at_new)
	_expect(
		at_old.r < 0.015 and at_old.b < 0.045 and autumn.r - at_old.r > 0.11,
		"only pumpkin at original lamp position"
	)
	_expect(at_new.r > 0.76 and at_new.b > 0.69, "moved light and shadow")
	var screen: Vector2 = stage.camera.unproject_position(spot)
	var picked: Lanterns.Lamp = stage.lights.pick(stage.camera, screen, false)
	_expect(picked != null and picked.piece == lamp, "cast ray on new position")
	_expect(not stage.lights.has_bulb_at(Vector3(-5.9, 1.63, 8.5)), "no stale bulb")
	_expect(stage.lights.has_light_at(spot), "local light follows lantern")
	stage.cast(screen, false)
	for step: int in range(35):
		player.tick(1.0 / 60)
	_expect(not game.session.lamp_on(spot), "extinguish on hit")
	_expect(not stage.lights.has_light_at(spot), "illumination disabled")
	await _capture("unlit")
	var off: Color = stage.bounce.weights_at(spot)
	_expect(off.r + 0.58 < at_new.r and absf(off.b - at_new.b) < 0.02, "extinguish on moved paving")
	stage.cast(screen, false)
	for step: int in range(60):
		player.tick(1.0 / 60)
	_expect(game.session.lamp_on(spot) and stage.lights.has_light_at(spot), "relight")
	walker.place(VerifyLayout.START)
	var guided: bool = walker.guide("test", "Двор", VerifyLayout.GOAL, 0)
	_expect(guided and walker.route.size() > 1, "compass detour")
	player.controls.keys[&"guide"] = true
	var crossed: bool = false
	for step: int in range(300):
		player.tick(1.0 / 60)
		if not paths.can_step(walker.point):
			crossed = true
		if walker.destination.is_empty():
			break
	_expect(
		not crossed and walker.point.distance_to(VerifyLayout.GOAL) < 0.2, "walk round moved bench"
	)
	player.controls.keys.clear()
	walker.place(Vector2(4.75, 12.85), PI)
	_expect(not gate is SchoolDoor, "the movable arch has no leaves")
	await _capture("arch_approach")
	var exit: Vector2 = Vector2(4.75, 24.5)
	_expect(walker.guide("test", "Арка", exit, PI), "path through relocated arch")
	player.controls.keys[&"guide"] = true
	for step: int in range(360):
		player.tick(1.0 / 60)
		if walker.point.y > 16.9:
			break
	player.controls.keys.clear()
	await _capture("arch_crossing")
	player.controls.keys[&"guide"] = true
	for step: int in range(240):
		player.tick(1.0 / 60)
		if walker.destination.is_empty():
			break
	_expect(walker.point.distance_to(exit) < 0.21, "cross relocated arch at " + str(walker.point))
	player.controls.keys.clear()
	_expect(paths.can_step(SchoolPaths.flat(threshold.global_position)), "arch remains open")
	stage.skyway.take_paths()
	var road: CountryPaths = stage.skyway.paths
	walker.place(Vector2(76, 20), -PI / 2)
	simulate(player, 0.65)
	var area: CountryTerrain.Patch = road.terrain.patch_at(Vector2(110, 20))
	var grove: RoadGrove = area.parcel.grove
	var former: Vector3 = Vector3(-104.28912, -0.27, 11.16368)
	var updated: Vector3 = Vector3(-104.29, -0.23, 20)
	_expect(grove.cached and not grove.blocks(former, 0.2), "old trunk removed from compiled grove")
	_expect(
		grove.blocks(updated, 0.2) and not road.can_step(SchoolPaths.flat(area.origin * updated)),
		"exported tree and collision follow edit"
	)
	await _capture("edited_grove")
	await _run_case(load("res://game/qa/authored.gd") as GDScript)
