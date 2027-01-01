extends SchoolProbe

const SCENARIOS: Dictionary[String, String] = {
	"--clouds": "clouds",
	"--burrow": "burrow",
	"--heist": "palace_heist",
	"--thicket": "thicket",
	"--fox": "fox",
	"--spire": "spire",
	"--north": "north",
	"--hours": "hours",
	"--grove": "grove",
	"--practical": "practical",
	"--lanes": "lanes",
	"--circuit": "circuit",
	"--navigation": "navigation",
	"--water": "water",
	"--wind": "wind",
	"--spells": "spells",
	"--sorcery": "sorcery",
	"--bounce": "bounce",
	"--surfaces": "surfaces",
	"--daylight": "daylight",
	"--weather": "weather",
	"--notebooks": "notebooks",
	"--pair": "pair",
	"--lens": "lens",
	"--trails": "trails",
	"--scenery": "scenery",
	"--overflight": "overflight",
	"--tea": "tea",
	"--watch": "watch",
	"--dusk": "dusk",
	"--conversations": "conversations",
	"--portraits": "portraits",
	"--motion": "motion",
	"--forms": "forms",
	"--gait": "gait",
	"--atlas": "atlas",
	"--calendar": "calendar",
	"--aim": "aim",
	"--mixer": "mixer",
	"--sorting": "sorting",
	"--resize-window": "resize_window",
	"--creator": "creator",
	"--hands": "hands",
	"--saves": "saves",
	"--photo": "photo",
	"--campaign": "campaign",
	"--collect": "campaign",
	"--finale": "finale",
	"--items": "items",
	"--beasts": "beasts",
	"--quest-reload": "quest_reload",
	"--arrest": "arrest",
	"--lunch": "lunch",
	"--rescue": "rescue",
	"--palace": "palace",
	"--arrows": "arrows",
	"--river": "river",
	"--village": "village",
	"--kingdom": "kingdom",
	"--friendship": "friendship",
	"--farms": "farms",
	"--travel": "travel",
	"--towns": "towns",
	"--train": "train",
	"--wildlife": "wildlife",
	"--cup": "cup",
	"--airschool": "airschool",
	"--flight": "flight",
	"--chime": "chime",
	"--costs": "render_costs",
	"--forest": "forest",
	"--lodges": "lodges",
	"--valley": "valley",
	"--people": "people",
	"--school-day": "school_day",
	"--audio": "audio",
	"--homes": "homes",
	"--riddles": "riddles",
	"--wings": "wings",
	"--summit": "summit",
	"--galleries": "galleries",
	"--nursery": "nursery",
	"--magic-lessons": "magic_lessons",
	"--academy": "academy",
	"--rooms": "rooms",
}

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
	# Preserve precedence when a scenario also accepts flags of its own.
	for flag: String in SCENARIOS:
		if flag in flags:
			var path: String = "res://game/qa/" + SCENARIOS[flag] + ".gd"
			_run_case.call_deferred(load(path) as GDScript)
			return
	if "--check-edits" in flags:
		_edited.call_deferred()
	elif LoadTrace.enabled:
		_run_case.call_deferred(load("res://game/qa/startup.gd") as GDScript)
	elif "--comparison" in flags:
		_run_case.call_deferred(load("res://game/qa/comparison.gd") as GDScript)
	elif "--profile" in flags:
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


func _exit_tree() -> void:
	# A suspended profile can be cancelled in the middle of an await.
	if is_instance_valid(_active_case):
		_active_case.free()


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


func _run() -> void:
	var player: PlayerScreen = game.players[0]
	await _capture("creator")
	_expect(player.wardrobe != null, "new pupil")
	player.press(&"use", true)
	await _wait_for_assembly(player)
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
		await _wait_for_assembly(second)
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
