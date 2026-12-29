extends SchoolProbe

## Every page of the school of magic at this window size, the timetable, the
## order of the lessons and a closed passage in front of the hero.
var samples: int = 0
var lowest: float = INF


func exercise() -> void:
	for slot: int in range(game.players.size()):
		pupil(slot)
	for hero: PlayerScreen in game.players:
		hero.menu.check_labels = true
		hero.ui.toast("", 0)
	var player: PlayerScreen = game.players[0]
	await _timetable(player)
	await _courses(player)
	await _classrooms(player)
	await _passage(player)
	print("PAGES ", samples, " minimum bottom margin ", lowest)


func _timetable(player: PlayerScreen) -> void:
	player.command("schedule")
	for i: int in SpellCourse.PLACES + [SpellCourse.POTIONS_PLACE] as Array[int]:
		_expect(player.menu.has_action("school/%d" % i), "in the timetable %d" % i)
	_expect(not player.menu.has_action("study/gym"), "no practice before the first spell")
	await _capture("magic_schedule")
	player.command("close")


func _courses(player: PlayerScreen) -> void:
	SpellSyllabus.overview(player, 0)
	await _capture("magic_forms")
	player.command("study/open/fox")
	_expect(player.menu.page == "spell-locked", "the fox waits for the other forms")
	await _capture("magic_locked")
	for id: String in SpellCourse.KEYS:
		player.command("study/open/" + id)
		await _lesson(player, id)
	player.command("study/lesson/" + SpellCourse.POTION)
	await _lesson(player, SpellCourse.POTION)
	_expect(player.save.lessons == [4, 5, 6, 7], "marks of the day " + str(player.save.lessons))
	player.command("schedule")
	_expect(player.menu.has_action("study/gym"), "free practice in the timetable")
	player.command("study/gym")
	await _capture("magic_gym")
	player.command("study/practice/eagle")
	var page: SpellPractice = player.menu.activity as SpellPractice
	_expect(page and page.mode == SpellPractice.Mode.PRACTICE, "free practice")
	await _frames(2)
	player.press(&"use", true)
	player.press(&"use", false)
	_play(player, page, 5)
	_expect(page.task.stage >= 5 and not page.task.won, "practice has no end")
	await _frames(2)
	_layout(player, page)
	player.command("back")
	_expect(player.menu.page == "practice", "back to the list of spells")
	player.command("study/open/fox")
	_expect(player.menu.page == "spell", "repeat a known lesson")
	await _capture("magic_card")
	player.command("close")


func _lesson(player: PlayerScreen, id: String) -> void:
	var page: SpellPractice = player.menu.activity as SpellPractice
	_expect(page != null and page.task.spell == id, "open the lesson " + id)
	if not page:
		return
	await _frames(2)
	_layout(player, page)
	await _capture("magic_intro_" + id)
	player.press(&"use", true)
	player.press(&"use", false)
	_expect(page.started, "start " + id)
	_play(player, page, 1)
	page.advance(player.menu, 0.6)
	await _frames(2)
	_layout(player, page)
	await _capture("magic_play_" + id)
	_play(player, page, 100)
	_expect(page.task.won, "finish " + id)
	if id in SpellCourse.KEYS:
		_expect(player.save.knows(id), "learn " + id)
	await _frames(2)
	_layout(player, page)
	await _capture("magic_done_" + id)


## Real buttons and keys, one tick of the menu at a time.
func _play(player: PlayerScreen, page: SpellPractice, stages: int) -> void:
	var task: SpellTask = page.task
	for i: int in range(6000):
		if task.won or task.stage >= stages:
			break
		match task.kind:
			SpellTask.Kind.SNEAK:
				_hold(player, task.owl == SpellTask.Owl.ASLEEP and not task.held, task)
			SpellTask.Kind.SOAR:
				_hold(player, task.altitude < task.ring, task)
			SpellTask.Kind.LEAP:
				if absf(task.needle - task.band) < task.band_width() * 0.3:
					player.press(&"jump", true)
			SpellTask.Kind.TRACK:
				var way: Vector2i = (task.scent - task.paws).sign()
				var step: Vector2i = Vector2i(way.x, 0) if way.x else Vector2i(0, way.y)
				var keys: Array[StringName] = [&"left", &"up", &"down", &"right"]
				player.press(keys[SpellTask.STEPS.find(step)], true)
			SpellTask.Kind.DODGE:
				if task.lane != task.danger:
					player.press(&"right" if task.danger > task.lane else &"left", true)
			SpellTask.Kind.SWIM:
				if task.depth != task.pearl:
					player.press(&"down" if task.pearl > task.depth else &"up", true)
			SpellTask.Kind.WARD:
				if not task.friendly and task.guard <= 0 and task.approach < SpellTask.REACH:
					var sides: Array[StringName] = [&"left", &"up", &"right"]
					player.press(sides[task.danger], true)
			SpellTask.Kind.SCRY:
				if task.answering():
					_touch(player, task.globes.find(task.star))
			SpellTask.Kind.BREW:
				_touch(player, task.recipe[task.steam])
		page.advance(player.menu, 1 / 30.0)
	page.rest()


func _hold(player: PlayerScreen, down: bool, task: SpellTask) -> void:
	if task.kind == SpellTask.Kind.SNEAK:
		if task.owl != SpellTask.Owl.ASLEEP and task.held:
			player.press(&"use", false)
		elif down:
			player.press(&"use", true)
	elif down != task.held:
		player.press(&"use", down)


## The page is painted at least once before the first contact.
func _touch(player: PlayerScreen, choice: int) -> void:
	var key: String = "act/%d" % choice
	if not player.menu.hits.has(key):
		player.press(StringName(str(choice + 1)), true)
		return
	var at: Vector2 = player.menu.hits[key].get_center()
	player.pointer_down(4, at, true)
	player.pointer_up(4, at)


func _layout(player: PlayerScreen, page: SpellPractice) -> void:
	samples += 1
	var menu: SchoolMenu = player.menu
	var label: String = page.task.spell + " " + page.status()
	var margin: float = menu.page_rect.end.y - page.content_bottom
	lowest = minf(lowest, margin)
	_expect(margin > -0.5, "bottom %s %.1f" % [label, margin])
	_expect(menu.short_labels.is_empty(), "cropped " + label + str(menu.short_labels))
	for key: String in menu.hits:
		if key == "back":
			continue
		var area: Rect2 = menu.hits[key]
		_expect(
			menu.page_rect.encloses(area) and area.size.x >= 40 and area.size.y >= 39,
			"target %s %s %s" % [label, key, area]
		)


## Walk up to all four teachers in the actual school.
func _classrooms(player: PlayerScreen) -> void:
	for place: int in SpellCourse.PLACES + [SpellCourse.POTIONS_PLACE] as Array[int]:
		if game.session.paths.stop(place).is_empty():
			_expect(false, "classroom waypoint %d" % place)
			continue
		_expect(journey(player, "school/%d" % place, 90), "reach school/%d" % place)
		simulate(player, 1.9)
		_expect(player.world.target == place + 1, "tutor in reach %d" % place)
		player.press(&"use", true)
		_expect(player.menu.visible, "lesson at the desk %d" % place)
		await _capture("magic_class%d" % place)
		player.command("close")
	for seal: SpellSeal in player.world.seals.seals:
		print("SEAL ", seal.spell, " ", seal.caption, " ", seal.global_position)


func _passage(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	_expect(stage.seals.seals.size() == 4, "four real passages in the upper halls")
	for seal: SpellSeal in stage.seals.seals:
		var id: String = seal.spell
		var point: Vector3 = seal.to_global(Vector3.BACK * 2.2)
		walker.place(SchoolPaths.flat(point), seal.global_rotation.y)
		simulate(player, 0.9)
		_expect(stage.seals.nearby == seal, "near the seal " + id)
		_expect(player.hint().begins_with("Применить"), "hint " + player.hint())
		await _capture("magic_seal_" + id)
		var wrong: String = "cat" if id != "cat" else "dog"
		_expect(not stage.seals.answer(player, wrong), "another spell is not for this seal")
		player.command(("form/" if id in Spellbook.FORMS else "spell/") + id)
		var page: SpellPractice = player.menu.activity as SpellPractice
		_expect(page and page.mode == SpellPractice.Mode.TRIAL, "trial " + id)
		if not page:
			return
		await _frames(2)
		player.press(&"use", true)
		player.press(&"use", false)
		_play(player, page, 100)
		_expect(page.task.won and seal.opened, "pass " + id)
		player.command("pass")
		simulate(player, 0.7)
		await _capture("magic_opening_" + id)
		simulate(player, 1.2)
		_expect(not seal.blocks(seal.global_position), "free way " + id)
		var restored: Progress = Progress.decode(player.save.encode(), 0)
		_expect(seal.room_key in restored.open_rooms, "passage saved " + id)
		_expect(restored.reset().open_rooms.is_empty(), "new pupil starts outside")
		_cross(player, seal)
		_expect(player.hint().begins_with("Открыть снова"), "repeat visit offered " + id)
		await _capture("magic_closed_" + id)
		player.press(&"use", true)
		player.press(&"use", false)
		simulate(player, seal.swing_seconds + 0.1)
		_expect(seal.opened and not player.menu.visible, "open with use after solving " + id)
		_expect(not seal.blocks(seal.global_position), "second visit allowed " + id)
		_cross(player, seal)
		_expect(player.save.open_rooms.count(seal.room_key) == 1, "one reward per room " + id)


## Cross the threshold with the same movement input as a pupil, then walk
## out backwards. The seal must never trap the player in the doorway.
func _cross(player: PlayerScreen, seal: SpellSeal) -> void:
	var walker: Traveller = player.world.traveller
	for entering: bool in [true, false]:
		var key: StringName = &"up" if entering else &"down"
		player.controls.keys[key] = true
		for i: int in range(90):
			player.tick(1.0 / 60)
			var z: float = seal.to_local(walker.hero.global_position).z
			if (entering and z < -1.1) or (not entering and z > 1.7):
				break
		player.controls.keys.clear()
		simulate(player, 0.32)
		var spot: Vector3 = seal.to_local(walker.hero.global_position)
		if entering:
			_expect(spot.z < -1 and seal.opened, "enter " + seal.room_key + " " + str(spot))
		else:
			_expect(spot.z > 1, "leave " + seal.room_key + " " + str(spot))
	simulate(player, seal.swing_seconds + 0.1)
	_expect(not seal.opened and seal.blocks(seal.global_position), "closed on exit " + seal.room_key)
	var veil: MeshInstance3D = seal.get_node("Veil")
	var sign: Sprite3D = seal.get_node("Sign")
	_expect(veil.visible and sign.visible, "seal visible again " + seal.room_key)
