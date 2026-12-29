extends "res://game/qa/kingdom.gd"

const Homes = preload("res://game/qa/homes.gd")

## From the drain of the dungeon to the surface, 150 metres downstream. The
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
	if _part() == "post":
		_hero = _player.world.traveller
		_river = _player.world.depths.river
		_player.save.river_step = "surfaced"
		_player.save.river_letter = "waiting"
		await _post()
		return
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
			await _revisit()
			await _post()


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
	_expect(absf(_length() - 150) < 0.1, "150 metres to the aunt")
	_expect(absf(_river.station - _river._start()) < 1, "first escape at the new entrance")
	_upstream(12.0)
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
	_expect(roundi(_hero.remaining()) == 150, "compass shows %.2f m" % _hero.remaining())
	_player.command("reef-exit")
	simulate(_player, 0.2)
	_expect(_dive.rafting and _dive.sinking, "no surfacing before the potion")
	_upstream(80.0)
	_expect(_hero.destination == "river_nymphadora", "resume the route to the aunt")
	_expect(follow(_player, 65), "swim downstream to the cottage")
	_expect(_player.save.river_distance > 900, "cottage position in the original survey")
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
	_reload()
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


## Visit the older reaches, postpone the story, then follow the compass again.
func _upstream(metres: float) -> void:
	var course: RiverCourse = _river.paths.course
	var target: float = _river._start() - metres
	var goal: Vector2 = course.spot(target)
	_expect(_hero.guide("test", "Вверх по течению", goal, course.heading(target)), "upstream route")
	_expect(follow(_player), "swim %.0f metres upstream" % metres)
	_expect(absf(_river.station - target) < 1.0, "reach the upstream stop")
	_reload()


func _reload() -> void:
	var before: float = _river.station
	var step: String = _player.save.river_step
	_player.command("pause")
	_expect(_player.menu.has_action("reef-postpone"), "postpone the story")
	_expect(not _player.menu.has_action("reef-exit"), "no early surfacing")
	_player.command("reef-postpone")
	simulate(_player, 1.6)
	_expect(not _dive.active and not _player.save.captive, "back at the lake")
	_expect(_player.save.river_step == step, "the step stays at " + step)
	_player.press(&"use", true)
	_player.command("reef-story")
	simulate(_player, 1.7)
	_expect(_dive.rafting and _dive.depth == 1, "continue in the river")
	_expect(absf(_river.station - before) < 1.0, "same stop at " + step)
	var copy: Progress = Progress.decode(_player.save.encode(), 0)
	_expect(copy.river_step == step and copy.captive and copy.river_checkpoint, "saved " + step)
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


func _revisit() -> void:
	var land: CountryPaths = _player.world.skyway.paths
	_expect(_player.save.river_letter == "waiting", "the letter waits until sleep")
	_expect(not _river.messenger.deer, "no early messenger")
	for visit: int in range(2):
		if visit == 0:
			_hero.yaw = 0
			_player.controls.keys[&"up"] = true
			simulate(_player, 1.65)
			_player.controls.keys.clear()
			simulate(_player, 0.35)
		_expect(_hero.swimming > 0.9 and _dive.can_enter(), "swim from the bank")
		_expect(not land.takeoff(_hero.point), "no takeoff on the river")
		var here: Vector2 = _hero.point
		_player.press(&"use", true)
		simulate(_player, 1.8)
		_expect(_dive.rafting and not _player.save.captive, "return to river without prison")
		if not _dive.rafting:
			return
		_expect(absf(_river.station - _river._start()) < 1.0, "revisit at the new entrance")
		_expect(_hero.destination == "river_nymphadora", "returning route to the cottage")
		if visit == 0:
			_expect(follow(_player, 45), "return to the cottage")
			_expect(_hero.location == "Избушка Нимфадоры", "cottage still open")
			_press_use()
			_expect(not _player.menu.has_action("reef-w/brew"), "no more brewing")
			_player.command("close")
		_player.command("reef-exit")
		simulate(_player, 1.8)
		_expect(_hero.paths == land and _hero.point.distance_to(here) < 0.15, "same river surface")
		_expect(_player.save.river_letter == "waiting", "repeat dive preserves message")
	await _capture("river_swim")
	_player.controls.keys[&"down"] = true
	simulate(_player, 1.75)
	_player.controls.keys.clear()
	simulate(_player, 0.5)
	_expect(_hero.swimming < 0.1 and _hero.highroad, "walk out of the river")


func _post() -> void:
	# Keep the country paths until Skyway has restored the school region.
	_hero.home()
	simulate(_player, 0.5)
	var lodging: Homes = Homes.new()
	lodging.game = game
	await _wake_at_home(lodging)
	failures += lodging.failures
	lodging.free()


func _wake_at_home(lodging: Homes) -> void:
	var arrived: bool = await lodging._arrive(_player, "wing", 0)
	_expect(arrived, "arrive at the common room")
	if not arrived:
		return
	var settled: bool = await lodging._choose(_player, "wing", 0)
	if not settled:
		return
	var session: SchoolSession = game.session
	session.clock = School.DAY
	var day: int = _player.save.day
	_player.press(&"use", true)
	_expect(session.slumber() > 0, "fall asleep")
	session.tick(0.9)
	_expect(not _river.messenger.deer, "no letter before dawn")
	session.tick(3)
	simulate(_player, 1.8)
	var post: RiverMessenger = _river.messenger
	_expect(_player.save.day == day + 1, "the date advances at sunrise")
	_expect(_player.save.river_letter == "arrived", "the letter arrives at sunrise")
	_expect(post.near(), "the deer arrives next morning")
	if not post.near():
		return
	await _capture("river_deer")
	if _part() == "post":
		_player.command("journal")
		_expect(_player.menu.has_action("reef-track"), "the journal offers the unread letter")
		_player.command("reef-track")
		_expect(_player.menu.page == "river-letter", "read the letter from the journal")
	else:
		_tap_deer(post)
	_expect("доделала зелье" in _player.menu.description, "letter from Nymphadora")
	_expect(_player.save.river_letter == "read", "the letter was read")
	await _capture("river_letter")
	_player.command("reef-track")
	_expect(_hero.destination == "river_bank", "the letter offers a path to the farms")
	if _part() == "post":
		_expect(follow(_player, 245), "the compass leads from bed to the river")
		_expect(_hero.highroad and _player.world.depths.can_enter(), "the guide arrives in swimmable water")
	_player.command("cancel_route")
	session.sleep(0)
	session.tick(4)
	simulate(_player, 0.5)
	_expect(not post.near() and _player.save.river_letter == "read", "no second messenger")


func _tap_deer(post: RiverMessenger) -> void:
	var lens: Camera3D = _player.world.camera
	var screen: Vector2 = lens.unproject_position(post.deer.position + Vector3.UP)
	var tap: Vector2 = screen * _player.size / Vector2(_player.viewport.size)
	_player.pointer_down(45, tap, false)
	_player.pointer_up(45, tap)
	_expect(_player.menu.page == "river-letter", "click the deer")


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
		var from: float = _river._start() + quarter.to_int() * _length() / 4
		_hero.place(course.spot(from), course.heading(from))
	if quarter and quarter != "3":
		var to: float = _river._start() + (quarter.to_int() + 1) * _length() / 4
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
