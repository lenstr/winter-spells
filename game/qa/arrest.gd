extends SchoolProbe

## The betrayal from the approach to the throne, the dungeon and both ways back.


func exercise() -> void:
	var player: PlayerScreen = pupil()
	print("ARREST_VIEW ", player.size)
	var phone: bool = "--portrait" in OS.get_cmdline_user_args() or PhoneGraphics.enabled
	if phone:
		player.ui.touch_mode = true
	if "--boy" in OS.get_cmdline_user_args():
		player.save.hero = 1
		player.world.traveller.dress()
	_dive(player, "return")
	_guard_detail()
	if "--from-terrace" in OS.get_cmdline_user_args():
		await _terrace(player)
	_approach(player)
	var dive: LakeDive = player.world.depths
	_expect(dive.staged and dive.arrest.shot == 0, "scene starts by itself on the way")
	_expect(not player.is_playing(), "no control during the scene")
	if game.players.size() > 1:
		await _pair(player, pupil(1))
		return
	await _pause(player, phone)
	await watch_whole_scene(player)
	await _dungeon(player)
	await _postpone(player, phone)
	await _choice(player, phone)


## Unlike the school pupils, seahorses have a separate joint for each eye.
## Both must retain the stacked iris, pupil, whites and reflected spots.
func _guard_detail() -> void:
	var archive: ArtPack = ArtPack.get_pack("pearllake")
	for guard: String in ["citizen4", "citizen5"]:
		var model: Dictionary = archive.objects[guard]
		var arrays: Dictionary = model.surfaces[0].arrays
		var indices: PackedInt32Array
		# Desktop releases carry full meshes even in a narrow test window.
		# A mobile export must include the dedicated close-up index as well.
		var mobile: bool = (
			OS.has_feature("android") or OS.has_feature("web") or OS.has_feature("editor")
		)
		if PhoneGraphics.enabled and mobile:
			var key: String = "%s.%s.face" % [arrays.vertices, arrays.indices]
			_expect(archive._portrait_model(model), "guard supports facial detail")
			if not archive._phone or not archive._phone._ranges.has(key):
				_expect(false, "missing mobile facial detail for " + guard)
				continue
			indices = archive._phone.block(key).to_int32_array()
		else:
			indices = archive.block(arrays.indices).to_int32_array()
		var joints: PackedInt32Array = archive.block(arrays.bones).to_int32_array()
		var names: Array = model.skeleton.names
		for side: String in ["eye_0", "eye_1"]:
			var eye: int = names.find(side)
			var count: int = 0
			for i: int in range(0, indices.size(), 3):
				if joints[indices[i] * 4] == eye:
					count += 1
			_expect(count > 700, "%s %s retains %d triangles" % [guard, side, count])


func _dive(player: PlayerScreen, stage: String) -> void:
	player.command("travel_day/21")
	player.save.friendship = "dive"
	player.save.rescue = stage
	player.world.friends.refresh()
	var point: Vector2 = SchoolPaths.flat(player.world.friends.pool.global_position)
	player.world.traveller.place(point, -1.86)
	simulate(player, 0.54)
	player.press(&"use", true)
	if stage == "prison":
		_expect(player.menu.has_action("reef-story"), "choice")
		return
	simulate(player, 1.42)
	_expect(player.world.depths.below, "dive")


## The throne and the royal boxes overlap in plan. Looking down on the
## king must never trigger the arrest. The journal must also find a route
## to the ground floor after visiting the roof.
func _terrace(player: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	var hero: Traveller = player.world.traveller
	for id: String in ["room_box", "room_terrace"]:
		var stop: Dictionary = dive.paths.waypoints[id]
		var point: Vector3 = School.point(stop)
		var level: int = DepthPaths.storey_at(point.y)
		var goal: Vector2 = SchoolPaths.flat(point)
		dive.paths.aim(goal, level)
		_expect(hero.guide(id, id, goal, School.number(stop.angle)), "detour to " + id)
		_expect(follow(player, 45), "visit " + id)
		simulate(player, 0.62)
		_expect(dive.trial.storey == level and not dive.staged, "no arrest above the throne")
		await _capture("return_" + id)
	player.command("journal")
	_expect(player.menu.has_action("reef-track"), "return route offered upstairs")


func _approach(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	player.world.depths.trial.lights = 3
	walker.secret_mask = player.world.depths.trial.access()
	player.command("reef-track")
	player.controls.keys[&"guide"] = true
	for step: int in range(2600):
		player.tick(1.0 / 60)
		if player.world.depths.staged:
			break
	player.controls.keys.clear()


## Tap the picture of a control. The test fails if it is not on the screen.
func _press(player: PlayerScreen, key: String, touch: bool) -> void:
	await _frames(4)
	var page: SpellPage = player.panel()
	var area: Rect2 = page.hits.get(key, Rect2())
	var seen: Rect2 = page.page_rect if page is SchoolMenu else Rect2(Vector2.ZERO, player.size)
	_expect(area.has_area(), "control " + key)
	_expect(
		seen.grow(3).encloses(area) and minf(area.size.x, area.size.y) >= 38,
		"%s without scrolling %s in %s" % [key, area, seen]
	)
	if touch:
		player.pointer_down(3, area.get_center(), true)
		player.pointer_up(3, area.get_center())
	else:
		player.command(key)


func _pause(player: PlayerScreen, phone: bool) -> void:
	# Compile the underwater shaders before starting the real-time audio clock.
	await _frames(4)
	var arrest: RoyalArrest = player.world.depths.arrest
	simulate(player, 0.8)
	_expect(player.sound._dialogue.stream == arrest.cue.speech, "king speaks by the door")
	var before: float = arrest.elapsed
	await _press(player, "pause", phone)
	_expect(player.menu.visible and player.menu.page == "pause", "pause over the scene")
	for key: String in ["reef-skip", "saves", "sound", "mix", "controls"]:
		_expect(player.menu.has_action(key), "scene menu " + key)
	for key: String in ["reef-exit", "photo", "map", "restart"]:
		_expect(not player.menu.has_action(key), "scene menu hides " + key)
	simulate(player, 0.5)
	_expect(is_equal_approx(arrest.elapsed, before), "pause holds the scene")
	await _frames(3)
	_expect(player.sound._dialogue.stream_paused, "pause holds the king's voice")
	await _capture("arrest_pause")
	await _press(player, "close", phone)
	_expect(not player.menu.visible, "continue the scene")
	var at: Vector3 = player.world.traveller.hero.position
	player.controls.analog = Vector2.UP
	player.press(&"map", true)
	player.press(&"use", true)
	player.command("reef-exit")
	player.command("photo")
	player.pointer_down(0, Vector2(40, player.size.y - 60), true)
	player.pointer_move(0, Vector2(140, player.size.y - 60))
	player.pointer_up(0, Vector2(140, player.size.y - 60))
	simulate(player, 0.05)
	player.controls.analog = Vector2.ZERO
	_expect(not player.menu.visible and player.world.depths.staged, "ignore other actions")
	_expect(player.world.traveller.hero.position.distance_to(at) < 0.1, "hero keeps the mark")


func watch_whole_scene(player: PlayerScreen) -> void:
	await _scene(player)
	await _blackout(player)


func _scene(player: PlayerScreen) -> void:
	var arrest: RoyalArrest = player.world.depths.arrest
	var shots: Array[CameraCue] = arrest.scene.shots
	for i: int in range(shots.size()):
		for j: int in range(3):
			var goal: float = [0.18, 0.62, 0.93][j] * shots[i].seconds
			for step: int in range(1200):
				if arrest.shot > i or (arrest.shot == i and arrest.elapsed >= goal):
					break
				player.tick(1.0 / 60)
			await _capture("arrest_%d_%d" % [i + 1, j + 1])
			if j == 1 and shots[i].speaker:
				var take: AudioStream = shots[i].recording(player.save.hero == 1)
				_expect(player.sound._dialogue.stream == take, "spoken line " + shots[i].name)


func _blackout(player: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	_expect(player.save.rescue == "return", "no checkpoint before the dark")
	for step: int in range(240):
		player.tick(1.0 / 60)
		if dive.arrest.phase == RoyalArrest.Phase.BLACK:
			break
	_expect(player.save.rescue == "prison" and player.save.captive, "checkpoint in the dark")
	var dark: int = 1
	await _frames(3)
	var frame: Image = game.get_viewport().get_texture().get_image()
	var brightest: float = 0
	for y: int in range(0, frame.get_height(), 9):
		for x: int in range(0, frame.get_width(), 9):
			brightest = maxf(brightest, frame.get_pixel(x, y).v)
	for x: int in range(frame.get_width()):
		brightest = maxf(brightest, frame.get_pixel(x, frame.get_height() - 1).v)
	for y: int in range(frame.get_height()):
		brightest = maxf(brightest, frame.get_pixel(frame.get_width() - 1, y).v)
	_expect(brightest == 0.0, "whole screen is black %.3f" % brightest)
	await _capture("arrest_black")
	while dive.arrest.shade == 1 and dark < 400:
		player.tick(1.0 / 60)
		dark += 1
	_expect(dark >= 120 and dark <= 124, "two seconds of darkness %d" % dark)
	for goal: float in [0.9, 2.4, 4.6]:
		while dive.arrest.active and dive.arrest.elapsed < goal:
			player.tick(1.0 / 60)
		await _capture("arrest_dungeon_%d" % roundi(goal * 10))
	simulate(player, 1.2)
	_expect(not dive.staged and dive.captive and player.is_playing(), "control in the cell")


func _dungeon(player: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	var walker: Traveller = player.world.traveller
	_expect(walker.location == "Темница Нерея", "dungeon name " + walker.location)
	_expect(player.hint().is_empty(), "nothing to do here")
	_expect("pearl" not in player.save.rescue and not player.save.reunited, "no reward")
	await _capture("arrest_cell")
	var centre: Vector2 = SchoolPaths.flat(dive.captivity.scene.spawn.global_position)
	for turn: int in range(8):
		player.controls.analog = Vector2.from_angle(TAU * turn / 8)
		for step: int in range(150):
			player.tick(1.0 / 60)
			var off: Vector2 = (walker.point - centre).abs()
			if off.x > 2.9 or off.y > 5.2:
				_expect(false, "left the cell %s" % off)
				break
		player.controls.analog = Vector2.ZERO
		if turn in [2, 5]:
			await _capture("arrest_walk_%d" % turn)
	_expect(walker.paths.zone(walker.point) == "cell", "bars hold")
	player.press(&"use", true)
	player.command("reef-exit")
	player.command("to/lake")
	simulate(player, 0.4)
	_expect(dive.captive and not player.menu.visible, "no way past the pause menu")
	player.command("journal")
	await _capture("arrest_journal")
	_expect(player.menu.has_action("reef-postpone"), "postpone from the journal")
	player.command("reef-track")
	_expect(dive.captive, "story entry explains the way back")
	var copy: Progress = Progress.decode(player.save.encode(), player.save.player)
	_expect(copy.rescue == "prison" and copy.captive, "saved in the dungeon")


func _postpone(player: PlayerScreen, phone: bool) -> void:
	simulate(player, 0.4)
	await _press(player, "pause", phone)
	_expect(not player.menu.has_action("reef-exit"), "one way out")
	await _capture("arrest_postpone")
	await _press(player, "reef-postpone", phone)
	simulate(player, 1.6)
	var dive: LakeDive = player.world.depths
	_expect(not dive.active and player.hint() == "Нырнуть", "back at the lake")
	_expect(player.save.rescue == "prison" and not player.save.captive, "story is waiting")
	_expect(player.is_playing() and player.world.sun.visible, "school works again")
	await _capture("arrest_lake")


func _choice(player: PlayerScreen, phone: bool) -> void:
	var dive: LakeDive = player.world.depths
	await _press(player, "use", phone)
	_expect(player.menu.page == "reef-choice" and not dive.active, "choice before the dive")
	await _capture("arrest_choice")
	await _press(player, "reef-roam", phone)
	simulate(player, 1.6)
	_expect(dive.below and not dive.captive and dive.level.visible, "free lake")
	_expect(player.save.rescue == "prison" and not player.save.captive, "roaming is not a story")
	var walker: Traveller = player.world.traveller
	var throne: Vector2 = SchoolPaths.flat(School.point(dive.paths.waypoints.king))
	_expect(walker.guide("test", "Аудиенция", throne, 0), "way to the king is open")
	_expect(follow(player, 40), "swim to the king")
	_expect(not dive.staged and not dive.battling, "no second arrest")
	simulate(player, 0.6)
	await _press(player, "use", phone)
	simulate(player, 0.6)
	await _capture("arrest_king")
	_expect(player.menu.has_action("reef-story"), "king offers the story")
	for key: String in ["reef-accept", "reef-bracelet", "reef-track"]:
		_expect(not player.menu.has_action(key), "king has no " + key)
	await _press(player, "close", phone)
	simulate(player, 0.7)
	player.command("reef-exit")
	simulate(player, 1.6)
	_expect(not dive.active, "surface after a walk")
	await _press(player, "use", phone)
	await _press(player, "reef-story", phone)
	simulate(player, 1.6)
	_expect(dive.captive and not dive.staged and player.is_playing(), "dungeon again")
	await _capture("arrest_again")
	player.command("photo")
	await _capture("arrest_photo")
	_expect(player.menu.activity is PhotoStudio, "photo mode in the cell")
	player.command("close")
	player.command("quality")
	_expect(is_equal_approx(player.world.camera.far, dive.view_range(player.save.economy)), "range")
	player.command("quality")
	player.command("close")
	player.command("reef-postpone")
	simulate(player, 1.6)
	_expect(not dive.active, "postpone twice")
	await _invited(player)


## The king himself also leads back to the cell, through the same darkness.
func _invited(player: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	player.press(&"use", true)
	player.command("reef-roam")
	simulate(player, 1.6)
	var throne: Vector2 = SchoolPaths.flat(School.point(dive.paths.waypoints.king))
	player.world.traveller.place(throne, 0)
	simulate(player, 0.6)
	player.press(&"use", true)
	simulate(player, 0.6)
	player.command("reef-story")
	_expect(dive.arrest.phase == RoyalArrest.Phase.BLACK and dive.captive, "straight to the cell")
	simulate(player, 2.1)
	player.command("reef-skip")
	simulate(player, 0.5)
	_expect(player.is_playing() and dive.captive and player.save.captive, "story goes on")
	await _capture("arrest_invited")
	for hz: int in [12, 30, 60, 144]:
		dive.arrest.imprison()
		var dark: float = 0
		while dive.arrest.shade == 1 and dark < 4:
			player.tick(1.0 / hz)
			dark += 1.0 / hz
		_expect(dark >= 2 and dark < 2.01 + 2.0 / hz, "darkness at %d Hz %.3f" % [hz, dark])
		player.command("reef-skip")
		simulate(player, 0.1)
	await _restart(player)


## Load the game that was closed in the dungeon.
func _restart(player: PlayerScreen) -> void:
	game.session.ledger.players[0] = Progress.decode(player.save.encode(), 0)
	game.session.reload(0)
	await _frames(6)
	var next: PlayerScreen = game.players[0]
	_expect(next != player, "new screen")
	simulate(next, 0.3)
	var dive: LakeDive = next.world.depths
	_expect(dive.captive and not dive.staged and next.is_playing(), "wake up in the dungeon")
	_expect(dive.captivity.scene.visible and not dive.level.visible, "dungeon is shown")
	await _capture("arrest_loaded")
	next.command("reef-postpone")
	simulate(next, 1.6)
	_expect(next.hint() == "Нырнуть", "loaded game reaches the lake")
	_expect(not next.save.captive and next.save.rescue == "prison", "loaded story waits")
	await _capture("arrest_loaded_lake")


## The left player is arrested while the right one goes on with the day.
func _pair(player: PlayerScreen, other: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	var before: Vector2 = other.world.traveller.point
	other.controls.keys[&"up"] = true
	other.controls.analog = Vector2.UP
	var shots: Array[CameraCue] = dive.arrest.scene.shots
	for i: int in range(shots.size()):
		while dive.arrest.shot == i and dive.arrest.elapsed < shots[i].seconds * 0.72:
			player.tick(1.0 / 60)
			other.tick(1.0 / 60)
			player.world.refresh_partner(other.world)
			other.world.refresh_partner(player.world)
		_expect(other.is_playing(), "second player is free in shot %d" % (i + 1))
		await _capture("pair_%d" % (i + 1))
		while i + 1 < shots.size() and dive.arrest.shot == i:
			player.tick(1.0 / 60)
			other.tick(1.0 / 60)
	other.controls.keys.clear()
	other.controls.analog = Vector2.ZERO
	_expect(other.world.traveller.point.distance_to(before) > 1, "second player walks")
	other.command("pause")
	_expect(other.menu.visible and not player.menu.visible, "separate menus")
	other.command("close")
	while dive.arrest.phase != RoyalArrest.Phase.BLACK:
		player.tick(1.0 / 60)
	await _capture("pair_black")
	player.command("pause")
	_expect(player.menu.has_action("duo"), "duo switch in the scene")
	player.command("reef-skip")
	simulate(player, 2.1)
	player.command("reef-skip")
	simulate(player, 0.3)
	_expect(dive.captive and not dive.staged, "skip to the dungeon")
	_dive(other, "prison")
	other.command("reef-story")
	simulate(other, 1.6)
	_expect(other.world.depths.captive, "both in the dungeon")
	player.world.refresh_partner(other.world)
	other.world.refresh_partner(player.world)
	_expect(player.world.partner.visible and other.world.partner.visible, "heroes see each other")
	await _capture("pair_cell")
	other.command("reef-postpone")
	simulate(other, 1.6)
	player.world.refresh_partner(other.world)
	_expect(not player.world.partner.visible and dive.captive, "one stays in the dungeon")
