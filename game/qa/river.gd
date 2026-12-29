extends "res://game/qa/kingdom.gd"

## From the drain of the dungeon to the surface, a kilometre downstream. The
## whole chapter is played with the input of a pupil. --part=views only
## takes pictures, --part=lane watches the lens along the whole way.
var _dive: LakeDive
var _hero: Traveller
var _player: PlayerScreen
var _river: RiverJourney


func exercise() -> void:
	_player = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	if "--portrait" in OS.get_cmdline_user_args():
		_player.ui.touch_mode = true
	_player.save.friendship = "dive"
	_player.save.rescue = "prison"
	_enter(_player, true)
	_player.command("reef-story")
	simulate(_player, 1.75)
	_dive = _player.world.depths
	_hero = _player.world.traveller
	_river = _dive.river
	_expect(_dive.captive, "start in the cell")
	_dive.escape_to_river()
	simulate(_player, 0.5)
	_expect(_dive.rafting and not _dive.captive, "escape to the river")
	_expect(_player.save.river_step == "current" and _player.save.captive, "first checkpoint")
	await _capture("river_arrival")
	if other:
		await _together(other)
		return
	if _part().begins_with("lane"):
		_lane(_part().trim_prefix("lane"))
		return
	match _part():
		"views":
			await _views()
		"cost":
			_cost()
		_:
			await _story()


func continue_swim(player: PlayerScreen) -> void:
	_player = player
	_dive = player.world.depths
	_hero = player.world.traveller
	_river = _dive.river
	await _story()


func _part() -> String:
	for flag: String in OS.get_cmdline_user_args():
		if flag.begins_with("--part="):
			return flag.trim_prefix("--part=")
	return ""


func _length() -> float:
	return _river.scene.distance_of(_river.scene.spots["nymphadora"]) - _river._start()


func _story() -> void:
	_expect(absf(_length() - 1000) < 3, "one kilometre to the aunt")
	_expect(_hero.destination == "river_aglaya", "compass to the mermaid")
	_expect(follow(_player, 8), "swim to the mermaid")
	_expect(_dive.nearest and _dive.nearest.call_name == "Аглая", "old mermaid")
	_expect(_dive.nearest and _dive.calls(_dive.nearest), "exclamation mark")
	await _capture("river_mermaid")
	_press_use()
	_expect("не Нерей" in _player.menu.description, "the first secret")
	await _capture("river_aglaya")
	_player.command("reef-w/niece/1")
	_expect("Симфиниус" in _player.menu.description, "the real name")
	await _capture("river_secret")
	_player.command("reef-w/niece/2")
	_expect("Нимфадоре" in _player.menu.description, "the aunt")
	await _capture("river_errand")
	_player.command("reef-w/go")
	simulate(_player, 0.5)
	_expect(_player.save.river_step == "aunt" and _hero.destination == "river_nymphadora", "go")
	_expect(_hero.remaining() > 960, "a long way, %.0f m" % _hero.remaining())
	_player.command("reef-exit")
	simulate(_player, 0.2)
	_expect(_dive.rafting and _dive.sinking, "no surfacing before the potion")
	_expect(follow(_player, 270), "swim a kilometre")
	_expect(_player.save.river_distance > 900, "distance is saved")
	_expect(_hero.location == "Избушка Нимфадоры", "inside the cottage")
	await _capture("river_hut")
	_expect(_dive.nearest and _dive.nearest.call_name == "Нимфадора", "the aunt is at home")
	_press_use()
	_expect("услуге" in _player.menu.description, "a favour for later")
	await _capture("river_nymphadora")
	_player.command("reef-w/aunt/1")
	_expect("коралловый, янтарный и сиреневый" in _player.menu.description, "three crabs")
	_player.command("reef-w/hunt")
	simulate(_player, 0.6)
	_expect(_player.save.river_step == "crabs", "hunting")
	await _reload()
	for i: int in range(3):
		await _hunt(i)
	_expect(_player.save.river_crabs.size() == 3, "three different crabs")
	_expect(_hero.destination == "river_nymphadora", "back to the cottage")
	_expect(follow(_player, 90), "return")
	await _capture("river_catch")
	await _brew()


func _press_use() -> void:
	_player.press(&"use", true)
	simulate(_player, 0.75)
	_expect(_player.menu.visible, "conversation")


## Leave the story in the middle of the river and come back to the place.
func _reload() -> void:
	var before: float = _player.save.river_distance
	_player.command("pause")
	_expect(_player.menu.has_action("reef-postpone"), "postpone the story")
	_expect(not _player.menu.has_action("reef-exit"), "no early surfacing")
	_player.command("reef-postpone")
	simulate(_player, 1.6)
	_expect(not _dive.active and not _player.save.captive, "back at the lake")
	_expect(_player.save.river_step == "crabs", "the step stays")
	_player.press(&"use", true)
	_player.command("reef-story")
	simulate(_player, 1.7)
	_expect(_dive.rafting and _dive.depth == 1, "continue in the river")
	_expect(absf(_player.save.river_distance - before) < 60, "near the same place")
	var copy: Progress = Progress.decode(_player.save.encode(), 0)
	_expect(copy.river_step == "crabs" and copy.captive, "saved")
	simulate(_player, 0.4)


func _hunt(order: int) -> void:
	_player.command("journal")
	_player.command("reef-track")
	var crab: RiverCrab = _river.crabs.quarry()
	if not crab:
		_expect(false, "no crab left")
		return
	_expect(follow(_player, 60), "to the crab %d" % crab.species)
	crab = _river.crabs.quarry()
	if order == 0:
		var way: Vector2 = crab.point - _hero.point
		_hero.yaw = atan2(-way.x, -way.y)
		simulate(_player, 0.4)
		_player.press(&"cast", true)
		simulate(_player, 0.9)
		if not crab.held():
			_river.stage.fire(crab.body(), Color.WHITE, crab.trap)
			simulate(_player, 0.7)
		_expect(crab.held(), "bubble around the crab")
		await _capture("river_bubble")
	# Swim after it with the stick, as a patient pupil would.
	for i: int in range(60 * 25):
		if _river.crabs.near == crab:
			break
		var way: Vector2 = (crab.point - _hero.point).rotated(_hero.yaw)
		_player.controls.analog = way.limit_length(1) * 0.7
		_player.tick(1.0 / 60)
	_player.controls.analog = Vector2.ZERO
	simulate(_player, 0.05)
	_expect(_river.crabs.near != null, "reach the crab %d" % crab.species)
	if order == 1:
		await _capture("river_crab")
	var kinds: int = _player.save.river_crabs.size()
	_player.press(&"use", true)
	simulate(_player, 0.6)
	_expect(_player.save.river_crabs.size() == kinds + 1, "caught")


func _brew() -> void:
	_press_use()
	_expect(_player.menu.has_action("reef-w/brew"), "hand over")
	_player.command("reef-w/brew")
	simulate(_player, 1.0)
	await _capture("river_flight")
	simulate(_player, 0.8)
	await _capture("river_splash")
	simulate(_player, 4.2)
	_expect(_player.save.river_step == "brewed" and _player.menu.visible, "the potion is brewing")
	await _capture("river_brewed")
	_expect(_player.menu.has_action("reef-exit"), "asked to surface")
	_player.command("close")
	simulate(_player, 0.8)
	_player.command("pause")
	_expect(_player.menu.has_action("reef-exit"), "surface from the pause menu")
	_player.command("close")
	_player.command("reef-exit")
	simulate(_player, 1.8)
	_expect(not _dive.active and not _dive.rafting, "surfaced")
	_expect(_player.save.river_step == "surfaced" and not _player.save.captive, "chapter closed")
	_expect(_hero.highroad and _hero.paths is CountryPaths, "the riverbank by the farms")
	await _capture("river_farms")
	_player.command("journal")
	_expect(_player.menu.has_action("reef-track"), "journal remembers the potion")
	await _capture("river_end")
	_player.command("close")


# ------------------------------------------------------------------ pictures


func _stand(s: float, offset: float = 0, turn: float = 0) -> void:
	var course: RiverCourse = _river.paths.course
	_hero.place(course.spot(s, offset), course.heading(s) + turn)
	_dive.settle()
	simulate(_player, 0.7)


func _views() -> void:
	_player.command("cancel_route")
	for spot: Vector3 in [
		Vector3(16, 0, PI),
		Vector3(44, 0, 0),
		Vector3(82, 0, 0),
		Vector3(136, 0, 0),
		Vector3(190, 0, 0),
		Vector3(228, 0, 0),
		Vector3(280, 0, 0),
		Vector3(322, 0, 0),
		Vector3(376, 0, 0),
		Vector3(404, 0, 0),
		Vector3(440, 0, 0),
		Vector3(478, 0, 0),
		Vector3(520, 0, 0),
		Vector3(563, 0, 0),
		Vector3(604, 3, 0.8),
		Vector3(642, 0, 0),
		Vector3(712, 0, 0),
		Vector3(766, 0, 0),
		Vector3(822, 0, 0),
		Vector3(872, 0, 0),
		Vector3(940, 0, 0),
		Vector3(992, 0, 0),
		Vector3(1008, 0, 0)
	]:
		_stand(spot.x, spot.y, spot.z)
		await _capture("river_%04d" % int(spot.x))
	for i: int in range(_river.scene.residents.size()):
		var person: RiverResident = _river.scene.residents[i]
		var at: Vector3 = person.position_now()
		var s: float = _river.paths.course.locate(SchoolPaths.flat(at)).x
		_hero.place(_river.paths.course.spot(s - 1.5), 0)
		simulate(_player, 0.3)
		_dive.talk(_player, person)
		simulate(_player, 0.9)
		await _capture("river_face_" + person.puppet)
		_player.command("close")
		simulate(_player, 0.5)


## The compass swims the whole way. The lens must never cut or sink.
func _lane(quarter: String) -> void:
	_player.save.river_step = "aunt"
	var course: RiverCourse = _river.paths.course
	if quarter:
		# Four stretches can run side by side, --part=lane0 to --part=lane3.
		var from: float = _river._start() + quarter.to_int() * 250.0
		_hero.place(course.spot(from), course.heading(from))
	if quarter and quarter != "3":
		var to: float = _river._start() + (quarter.to_int() + 1) * 250.0
		_hero.guide("test", "Дальше", course.spot(to), course.heading(to))
	else:
		_river.track()
	var lens: Camera3D = _hero.camera
	var eye: Vector3 = lens.global_position
	var body: Vector3 = _hero.hero.position
	var jump: float = 0
	var hidden: int = 0
	var frames: int = 0
	_player.controls.keys[&"guide"] = true
	for i: int in range(60 * 280):
		_player.tick(1.0 / 60)
		if i > 60:
			var moved: float = body.distance_to(_hero.hero.position)
			var step: float = eye.distance_to(lens.global_position) - moved
			if step > 0.4:
				print("CUT %.2f at %.0f" % [step, _river.station])
			jump = maxf(jump, step)
			var blocked: bool = _river.paths.lens_blocked(lens.global_position, 0)
			hidden += int(blocked)
		eye = lens.global_position
		body = _hero.hero.position
		frames = i
		if _hero.destination.is_empty():
			break
	_player.controls.keys.clear()
	print("LANE %.0f s jump %.2f hidden %d" % [frames / 60.0, jump, hidden])
	_expect(_hero.destination.is_empty(), "the whole river is open")
	_expect(jump < 0.6, "gentle lens")
	_expect(hidden < 10, "lens stays in the water")


## Best of several batches, in microseconds per frame. Not a pass or fail.
func _cost() -> void:
	for s: float in [30.0, 200.0, 470.0, 620.0, 780.0, 1000.0]:
		_stand(s)
		var parts: Dictionary[String, Callable] = {
			"river": _river.advance.bind(1.0 / 60, false),
			"lens": _river.follow.bind(1.0 / 60),
			"water": _river.scenery,
			"whole": _player.tick.bind(1.0 / 60)
		}
		var line: String = "COST %.0f" % s
		for key: String in parts:
			var best: float = INF
			for batch: int in range(6):
				var began: int = Time.get_ticks_usec()
				for i: int in range(40):
					parts[key].call()
				best = minf(best, (Time.get_ticks_usec() - began) / 40.0)
			line += " · %s %.0f" % [key, best]
		print(line)


func _together(other: PlayerScreen) -> void:
	_expect(not other.world.depths.active, "the other pupil stays on land")
	simulate(other, 0.5)
	await _capture("river_split")
	var walker: Traveller = _hero
	_expect(walker.paths is RiverPaths and not other.world.traveller.paths is RiverPaths, "own paths")
