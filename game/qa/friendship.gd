extends SchoolProbe

## The whole bracelet story, played the way a child would: with mistakes,
## hints, a finger, a mouse and keys. Nothing here grants a stage directly.
const Palace = preload("res://game/qa/palace.gd")
const Rescue = preload("res://game/qa/rescue.gd")
const Arrest = preload("res://game/qa/arrest.gd")
const Studies = preload("res://game/qa/magic_lessons.gd")
const Lunch = preload("res://game/qa/lunch.gd")
const River = preload("res://game/qa/river.gd")

var player: PlayerScreen
var story: FriendshipStory
var heard: PackedStringArray = []


func exercise() -> void:
	player = pupil()
	story = player.world.friends
	player.world.notice.connect(func(text: String) -> void: heard.append(text))
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	if not await _invitation(other):
		return
	if other:
		await _split(player, other)
		return
	if not await _song():
		return
	if not await _trail():
		return
	if not await _kitchen():
		return
	if not await _sharing():
		return
	if not await _mirrors():
		return
	await _opening()
	if "--through" in OS.get_cmdline_user_args():
		await _through()
	else:
		await _resume()


## One uninterrupted story. The same hero reaches the ice, finds the
## two stars, accepts the king's offer, fights and witnesses the betrayal.
## Isolated probes below normally start with their own saved checkpoints.
func _through() -> void:
	var record: Progress = player.save
	var dive: LakeDive = player.world.depths
	_expect(player.hint() == "Нырнуть", "a real opening after bringing the amulet")
	player.press(&"use", true)
	simulate(player, 3.32)
	_expect(dive.below and dive.trial.lights == 0, "no stars granted on arrival")
	if not dive.below:
		return
	var palace: Palace = Palace.new()
	palace.game = game
	await palace.find_king(player)
	failures += palace.failures
	palace.free()
	if failures or dive.speaker != dive.king:
		_expect(false, "reach the king in the same game")
		return
	var rescue: Rescue = Rescue.new()
	rescue.game = game
	await rescue.king_to_arrest(player)
	failures += rescue.failures
	rescue.free()
	if failures or not dive.staged:
		_expect(false, "return naturally triggers the betrayal")
		return
	var arrest: Arrest = Arrest.new()
	arrest.game = game
	await arrest.watch_whole_scene(player)
	failures += arrest.failures
	arrest.free()
	_expect(
		(
			player.save == record
			and record.friendship == "dive"
			and record.rescue == "prison"
			and record.captive
			and not record.reunited
		),
		"one save from Emma to imprisonment"
	)
	_expect(player.hint().is_empty(), "the player starts away from the crack")
	await _capture("bracelet_prison")
	if "--escape-story" in OS.get_cmdline_user_args():
		await _escape_story(record)


## Return to class without abandoning the saved chapter. Only the wait for
## the lunch bell is accelerated. The same pupil earns and uses the form.
func _escape_story(record: Progress) -> void:
	_expect(not record.knows("mouse"), "still needs a lesson")
	player.command("pause")
	player.command("reef-postpone")
	simulate(player, 1.8)
	player.command("spellbook")
	_expect(player.menu.has_action("learn/mouse"), "mouse lesson in the book")
	_expect(journey(player, "learn/mouse", 110), "compass from lake to transformations")
	simulate(player, 1.5)
	player.press(&"use", true)
	_expect(player.menu.has_action("study/open/mouse"), "the teacher offers the mouse")
	if failures:
		return
	player.command("study/open/mouse")
	var school: Studies = Studies.new()
	school.game = game
	await school._lesson(player, "mouse")
	failures += school.failures
	school.free()
	player.command("close")
	_expect(record.knows("mouse"), "use the earned ability outside class")
	_expect(journey(player, "reef-track", 110), "return from the atrium to the lake")
	if failures:
		return
	simulate(player, 0.6)
	_wade()
	player.press(&"use", true)
	player.command("reef-story")
	simulate(player, 2.0)
	var dive: LakeDive = player.world.depths
	_expect(dive.captive, "resume the same confinement")
	if failures:
		return
	simulate(player, maxf(0, LunchBreak.WATCH - dive.captivity.clock) + 0.3)
	_expect(player.ui.message == Captivity.LINE, "hear the lunch bell")
	simulate(player, LunchBreak.CALL + LunchBreak.WALK + 2.0)
	var lunch: Lunch = Lunch.new()
	lunch.game = game
	await lunch._escape(player)
	failures += lunch.failures
	lunch.free()
	if not dive.rafting:
		return
	var river: River = River.new()
	river.game = game
	await river.continue_swim(player)
	failures += river.failures
	river.free()
	_expect(record == player.save and record.river_step == "surfaced", "one pupil to the farm")


## Load a record the way a family does, through the page of saves.
func _load(stage: String, deeds: Array[String]) -> void:
	var record: Dictionary = player.save.encode()
	record.friendship = stage
	record.erase("friendDeeds")
	if deeds:
		record.friendDeeds = deeds
	player.command("saves")
	await _frames(3)
	player.transfer.read_copy(JSON.stringify(record))
	await _frames(3)
	player.command("pick/0")
	await _frames(3)
	player.command("apply")
	await _frames(6)
	player = pupil()
	story = player.world.friends


func _pad(button: JoyButton) -> void:
	await _frames(2)
	for down: bool in [true, false]:
		var event: InputEventJoypadButton = InputEventJoypadButton.new()
		event.device = 0
		event.button_index = button
		event.pressed = down
		game._controller(event)


## The pipes again, now with the buttons of a gamepad only.
func _gamepad() -> void:
	var maze: PipeMaze = story.bakery.maze
	player.controls.device = 0
	var before: String = player.menu.focused
	await _pad(JOY_BUTTON_DPAD_RIGHT)
	_expect(player.menu.focused != before, "choose a pipe with the cross")
	var index: int = player.menu.focused.get_slice("/", 1).to_int()
	var turned: int = posmod(maze.turns[index] + 1, 4)
	await _pad(JOY_BUTTON_A)
	_expect(maze.turns[index] == turned, "turn it with A")
	for i: int in range(80):
		if maze.solved():
			break
		player.menu.focus_action("bench-hint")
		await _pad(JOY_BUTTON_A)
		await _pad(JOY_BUTTON_A)
	_expect(story.bakery.done("heat"), "hints work on the gamepad")
	await _pad(JOY_BUTTON_A)
	_expect(not player.menu.visible, "leave with A")
	player.controls.device = -1


func _resume() -> void:
	var none: Array[String] = []
	var first: Array[String] = ["asked"]
	await _load("sonya", first)
	_expect(journey(player, "to/bells", 60), "back to the belfry")
	player.controls.device = 0
	await _pad(JOY_BUTTON_DPAD_UP)
	simulate(player, 0.5)
	await _pad(JOY_BUTTON_DPAD_LEFT)
	simulate(player, 0.5)
	_expect(story.song.melody.place == 2, "bells from the gamepad")
	await _capture("song_gamepad")
	player.controls.device = -1
	await _load("bakery", none)
	_expect(
		player.save.friendship == "bakery" and story.step() == "baker",
		"a record from the three clicks opens the kitchen"
	)
	var half: Array[String] = ["asked", "song", "baker", "note0", "note1", "note2", "jars"]
	await _load("bakery", half)
	_expect(story.step() == "heat" and player.save.deeds == half, "resume between two riddles")
	_expect(journey(player, "friend-guide", 70), "back to the kitchen")
	simulate(player, 0.5)
	_expect(-1 not in story.bakery.shelved, "the shelf stays in order")
	_expect(not story.bakery.maze.solved(), "the pipes still wait")
	player.command("friend-guide")
	_expect(follow(player, 20), "to the waiting pipes")
	_use("Повернуть трубы")
	_expect(player.menu.activity is StovePipes, "continue with the pipes")
	await _capture("friend_resumed")
	await _gamepad()
	var old: Array[String] = []
	await _load("amulet", old)
	_expect(story.trusted() and story.target() == 10, "an old amulet goes to Emma")
	_expect(story.moonlight.shining(), "mirrors remain a toy")


func _saved(expected: String, deed: String = "") -> void:
	var restored: Progress = Progress.decode(player.save.encode(), player.save.player)
	_expect(
		(
			restored
			and restored.friendship == expected
			and restored.deeds == player.save.deeds
			and (deed.is_empty() or deed in restored.deeds)
		),
		"restore %s %s" % [expected, deed]
	)


func _talks(index: int, action: String) -> bool:
	return player.world.talking == index and player.menu.has_action(action)


## A finger on something drawn by the menu or by the overlay.
func _tap(key: String, finger: int = 5) -> bool:
	await _frames(3)
	var hits: Dictionary = player.menu.hits if player.menu.visible else player.ui.hits
	if not hits.has(key):
		return false
	var area: Rect2 = hits[key]
	player.pointer_down(finger, area.get_center(), true)
	player.pointer_up(finger, area.get_center())
	return true


## A click on something that stands in the world.
func _click(at: Vector3) -> void:
	var spot: Vector2 = player.world.project(at, player.size)
	player.pointer_down(-1, spot, false)
	player.pointer_up(-1, spot)


func _face(at: Vector2) -> void:
	var walker: Traveller = player.world.traveller
	walker.place(walker.point, atan2(walker.point.x - at.x, walker.point.y - at.y))
	simulate(player, 0.5)


## Walk by hand. The story may send the hero elsewhere on arrival.
func _walk(at: Vector2, seconds: float = 40) -> bool:
	var walker: Traveller = player.world.traveller
	walker.guide("errand", "Проверка", at, walker.point.angle_to_point(at))
	player.controls.keys[&"guide"] = true
	for i: int in range(int(seconds * 60)):
		player.tick(1.0 / 60)
		if walker.destination != "errand":
			break
	player.controls.keys.clear()
	return walker.point.distance_to(at) < 0.6


## The latest remark of the story, even if a place name has replaced it.
func _heard(part: String) -> bool:
	return not heard.is_empty() and heard[-1].contains(part)


func _invitation(other: PlayerScreen) -> bool:
	_expect(not story.present() and not story.pool.visible, "no quest before December")
	player.command("journal")
	_expect(player.menu.has_action("calendar/emma"), "invitation in the journal")
	player.command("calendar/emma")
	_expect(player.menu.has_action("travel_day/21") and player.save.day == 0, "preview December")
	_expect(await _tap("travel_day/21"), "confirm the journey to December")
	_expect(
		story.present() and story.seat.visible and not story.pool.visible,
		"first December by the lake"
	)
	if not journey(player, "to/lake", 60):
		_expect(false, "walk to Emma")
		return false
	simulate(player, 0.64)
	if other:
		_expect(journey(other, "to/lake"), "second player at lake in September")
		player.world.refresh_partner(other.world)
		other.world.refresh_partner(player.world)
		_expect(not other.world.friends.present(), "only winter hero invited")
	await _capture("friends_lake" + str(game.players.size()))
	_expect(player.world.people[10].seated == 1 and player.world.people[10].sad, "waiting sadly")
	_expect(player.hint().contains("Эмма"), "quest invitation over ordinary dialogue")
	if player.ui.hits.has("person/10"):
		var badge: Vector2 = player.ui.hits["person/10"].get_center()
		player.pointer_down(-1, badge, false)
		player.pointer_up(-1, badge)
	else:
		_expect(false, "visible badge above Emma")
		player.press(&"use", true)
	simulate(player, 0.7)
	_expect(_talks(10, "friend-accept"), "ask for help")
	await _capture("emma_initial" + str(game.players.size()))
	player.command("close")
	player.command("friend-accept")
	_expect(not player.save.friendship, "decline and ignore stale action")
	simulate(player, 0.53)
	player.press(&"use", true)
	player.command("friend-accept")
	_expect(player.save.friendship == "sonya", "accept")
	_expect(player.menu.has_action("friend-guide"), "Emma teaches the song")
	simulate(player, 0.72)
	var face: Vector3 = player.world.people[10].joint(&"head")
	var in_frame: Vector2 = player.world.project(face, player.size) / player.size
	_expect(
		Rect2(0.06, 0.08, 0.88, 0.61).has_point(in_frame),
		"Emma stays in the frame while teaching the song"
	)
	await _capture("emma_song" + str(game.players.size()))
	player.command("friend-guide")
	_expect(player.world.traveller.destination == "bells", "tower guide")
	_saved("sonya")
	return true


func _song() -> bool:
	player.command("cancel_route")
	player.command("travel_day/17")
	player.command("journal")
	_expect(player.menu.has_action("friend-notes"), "keep journal after change of date")
	player.command("friend-notes")
	_expect(player.menu.activity is FriendNotebook, "notebook from the journal")
	await _capture("friend_notebook")
	if not journey(player, "friend-guide", 65):
		_expect(false, "recover the guide to Sonya")
		return false
	simulate(player, 0.65)
	_expect(not story.cat_place.visible and not story.bowl.visible, "empty place of the kitten")
	for bell: int in FriendMelody.SONG:
		player.command(str(bell + 1))
		simulate(player, 0.4)
	_expect(not story.song.done("song"), "bells before the talk are only bells")
	player.press(&"use", true)
	simulate(player, 0.67)
	_expect(_talks(13, "friend-ask"), "Sonya at belfry")
	await _capture("sonya_ask")
	player.command("friend-trail")
	_expect(player.save.friendship == "sonya", "no kitten before the song")
	player.command("friend-ask")
	_expect(player.menu.has_action("friend-play"), "secret song")
	_saved("sonya", "asked")
	player.command("friend-play")
	_expect(not player.menu.visible and story.song.playing(), "listen at the bells")
	player.press(&"cast", true)
	simulate(player, 0.9)
	_expect(story.song.melody.place + story.song.melody.misses == 1, "the wand rings a bell")
	story.song.listen()
	story.song.melody.misses = 0
	player.press(&"1", true)
	simulate(player, 0.5)
	_expect(story.song.melody.place == 1, "snow from a key")
	player.press(&"3", true)
	simulate(player, 0.5)
	_expect(story.song.melody.place == 0 and story.song.melody.misses == 1, "wrong bell")
	_expect(_heard("высоты"), "the listener names the broken line")
	await _capture("song_mistake")
	for bell: int in [0, 1, 0]:
		_expect(await _tap("note/%d" % bell), "finger on bell %d" % bell)
		simulate(player, 0.42)
	_expect(story.song.melody.place == 3, "three lines by finger")
	for i: int in range(2):
		player.press(&"3", true)
		simulate(player, 0.42)
	_expect(story.song.done("song") and player.save.friendship == "sonya", "song is known")
	_saved("sonya", "song")
	simulate(player, 2.2)
	_expect(_talks(13, "friend-trail"), "Sonya answers by herself")
	await _capture("sonya_song")
	player.command("friend-trail")
	_saved("trail", "song")
	return true


func _cross(index: int) -> bool:
	if index > 0:
		player.command("friend-guide")
	if not follow(player, 60):
		_expect(false, "walk to crossing %d" % index)
		return false
	var place: PawCrossing = story.trail.crossing()
	_expect(place.index == index and not story.trail.lit(), "dark crossing %d" % index)
	for walk: PawTrail in place.trails():
		if walk.home:
			_walk(SchoolPaths.flat(walk.finish()), 14)
	_expect(not story.trail.done("paw%d" % index), "no reward in the dark %d" % index)
	player.command("friend-guide")
	return follow(player, 30)


func _follow_prints(home: bool, species: String) -> bool:
	for walk: PawTrail in story.trail.crossing().trails():
		if walk.home == home and walk.species == species:
			simulate(player, 1.7)
			return _walk(SchoolPaths.flat(walk.finish()), 20)
	return false


func _trail() -> bool:
	if not await _cross(0):
		return false
	_expect(player.hint() == "Посветить на следы", "first crossing")
	player.press(&"use", true)
	simulate(player, 1.5)
	_expect(story.trail.lit(), "prints wake up")
	await _capture("friend_prints")
	_expect(_follow_prints(false, "owl"), "walk after the owl")
	_expect(not story.trail.done("paw0") and _heard("сова"), "an owl is no kitten")
	await _capture("friend_owl")
	simulate(player, TrailChapter.SHINE + 1)
	_expect(not story.trail.lit(), "prints fall asleep")
	player.command("friend-guide")
	_expect(follow(player, 30), "back to the crossing")
	_click(story.trail.crossing().global_position + Vector3.UP * 0.2)
	simulate(player, 1.5)
	_expect(story.trail.lit(), "light from a click")
	_expect(_follow_prints(true, "cat") and story.trail.done("paw0"), "to the middle of the yard")
	_saved("trail", "paw0")
	if not await _cross(1):
		return false
	player.press(&"use", true)
	simulate(player, 1.5)
	_expect(_follow_prints(false, "fox") and _heard("коготки"), "a fox has claws")
	await _capture("friend_fox")
	_expect(_follow_prints(true, "cat") and story.trail.done("paw1"), "to the western path")
	if not await _cross(2):
		return false
	player.press(&"use", true)
	simulate(player, 1.5)
	_expect(_follow_prints(false, "cat") and _heard("лента"), "another cat")
	_expect(not story.trail.done("paw2"), "a cat without the ribbon")
	_follow_prints(true, "cat")
	_expect(story.trail.done("paw2"), "to the stairs")
	_saved("bakery", "paw2")
	_expect(player.world.traveller.destination == "school/12", "guide to the bakery")
	simulate(player, 0.2)
	await _capture("friend_bakery_route")
	var trail: RouteHud = player.ui.route_hud
	_expect(not trail.marks.is_empty() or trail.edge.is_finite(), "visible way to the bakery")
	return true


func _use(expected: String) -> void:
	simulate(player, 0.3)
	_expect(player.hint() == expected, expected + " · " + player.hint())
	player.press(&"use", true)
	simulate(player, 0.5)


func _kitchen() -> bool:
	var bakery: BakeryChapter = story.bakery
	if not follow(player, 70):
		_expect(false, "walk to bakery")
		return false
	simulate(player, 0.5)
	_expect(bakery.inside() and bakery.cat.visible, "kitten on the cornice")
	player.press(&"use", true)
	_expect(player.menu.activity is FriendNotebook, "notebook instead of the everyday baking")
	_expect(journey(player, "friend-guide", 20), "to the baker")
	simulate(player, 0.4)
	player.press(&"use", true)
	simulate(player, 0.5)
	_expect(player.menu.has_action("friend-help"), "baker asks for help")
	await _capture("friend_baker")
	player.command("friend-bake")
	_expect(not player.menu.activity is BunBaking, "no baking yet")
	player.command("friend-help")
	_expect(bakery.done("baker"), "promise")
	player.command("close")
	for i: int in range(3):
		player.command("friend-guide")
		_expect(follow(player, 20), "to note %d" % i)
		_use("Поднять записку")
	_expect(bakery.progress() == 3 and bakery.step() == "jars", "three notes")
	_saved("bakery", "note2")
	await _shelf(bakery)
	await _pipes(bakery)
	await _oven(bakery)
	player.command("friend-guide")
	_expect(follow(player, 20), "back to the baker")
	simulate(player, 0.4)
	player.press(&"use", true)
	simulate(player, 0.5)
	_expect(player.menu.has_action("friend-basket"), "kitten brings the ribbon")
	await _capture("friend_ribbon")
	player.command("friend-basket")
	_saved("rolls", "bun2")
	return true


func _shelf(bakery: BakeryChapter) -> void:
	player.command("friend-guide")
	_expect(follow(player, 20), "to the shelf")
	_use("Расставить банки")
	_expect(player.menu.activity is PantryShelf, "shelf")
	var answer: Array = bakery.riddle.solutions()[0]
	# Keys first: the focus walks over the jars and drops into free places.
	await _frames(3)
	var before: String = player.menu.focused
	player.press(&"right", true)
	player.press(&"right", false)
	await _frames(2)
	_expect(player.menu.focused != before, "focus moves over jars")
	player.press(&"use", true)
	player.press(&"use", true)
	_expect(bakery.shelved.count(-1) == 4, "a jar placed with keys")
	for i: int in range(PantryRiddle.SIZE):
		var jar: int = answer[posmod(i + 3, PantryRiddle.SIZE)]
		if jar not in bakery.shelved:
			_expect(await _tap("jar/%d" % jar), "take jar %d" % jar)
			_expect(await _tap("slot/%d" % bakery.shelved.find(-1)), "place jar %d" % jar)
	simulate(player, 0.4)
	_expect(-1 not in bakery.shelved and not bakery.done("jars"), "wrong order")
	await _capture("friend_jars_wrong")
	player.command("close")
	_use("Расставить банки")
	_expect(-1 not in bakery.shelved, "jars wait where they were left")
	for i: int in range(12):
		if bakery.riddle.solved(bakery.shelved):
			break
		player.press(&"cast", true)
		await _frames(2)
		player.press(&"use", true)
		await _frames(2)
		for slot: int in range(PantryRiddle.SIZE):
			var jar: int = answer[slot]
			var holding: PantryShelf = player.menu.activity as PantryShelf
			if holding.held == jar:
				player.command("jar/%d" % bakery.shelved[slot])
	simulate(player, 0.5)
	_expect(bakery.done("jars"), "order from hints and swaps")
	await _capture("friend_jars")
	_expect(await _tap("bench-done"), "leave the shelf")
	_saved("bakery", "jars")


func _pipes(bakery: BakeryChapter) -> void:
	player.command("friend-guide")
	_expect(follow(player, 20), "to the pipes")
	_use("Повернуть трубы")
	_expect(player.menu.activity is StovePipes, "pipes")
	var turns: Array[int] = bakery.maze.turns.duplicate()
	_expect(await _tap("pipe/6"), "finger on a pipe")
	_expect(bakery.maze.turns[6] == posmod(turns[6] + 1, 4), "one quarter turn")
	player.menu.check_labels = true
	player.menu.queue_redraw()
	await _capture("friend_pipes")
	_expect(player.menu.short_labels.is_empty(), "whole mould names " + str(player.menu.short_labels))
	player.menu.check_labels = false
	player.command("bench-done")
	_expect(not bakery.done("heat"), "no heat without a way")
	_use("Повернуть трубы")
	for i: int in range(60):
		if bakery.maze.solved():
			break
		player.press(&"cast", true)
		await _frames(1)
		player.press(&"use", true)
	simulate(player, 0.4)
	_expect(bakery.done("heat"), "hints lead the heat to all moulds")
	await _capture("friend_pipes_done")
	player.press(&"use", true)
	_expect(not player.menu.visible, "leave the pipes")
	_saved("bakery", "heat")


func _oven(bakery: BakeryChapter) -> void:
	player.command("friend-guide")
	_expect(follow(player, 20), "to the oven")
	_use("Испечь булочки")
	var bench: BunBaking = player.menu.activity as BunBaking
	if not bench:
		_expect(false, "oven")
		return
	player.press(&"use", true)
	simulate(player, 0.8)
	player.press(&"use", true)
	_expect(not bench.ready[0] and bench.oven.brown > 0, "pale bun goes back")
	player.press(&"use", true)
	simulate(player, 8.0)
	player.press(&"use", true)
	_expect(not bench.ready[0] and bench.oven.brown == 0, "dark bun is made anew")
	await _capture("friend_dark_bun")
	player.press(&"use", true)
	simulate(player, 20)
	_expect(not bench.oven.baking and bench.oven.failures == 2, "coal ends by itself")
	for i: int in range(3):
		_expect(await _tap("oven"), "bun %d into the oven" % i)
		simulate(player, BunOven.GOALS[i] / BunOven.RATES[i])
		if i == 1:
			await _capture("friend_oven")
		_expect(await _tap("oven"), "bun %d out" % i)
		_expect(bakery.done("bun%d" % i), "crust %d" % i)
		if i == 0:
			player.command("close")
			_saved("bakery", "bun0")
			_use("Испечь булочки")
			bench = player.menu.activity as BunBaking
			_expect(bench.ready[0] and bench.oven.bun == 1, "the first bun is kept")
	simulate(player, 0.5)
	await _capture("friend_buns")
	player.command("bench-done")
	_expect(bakery.step() == "ready" and player.save.friendship == "bakery", "talk before leaving")


func _sharing() -> bool:
	if not follow(player, 70):
		_expect(false, "bring pastries")
		return false
	simulate(player, 0.52)
	player.press(&"use", true)
	player.command("friend-share")
	_expect(player.menu.has_action("friend-amulet"), "talk before taking the amulet")
	player.command("friend-amulet")
	simulate(player, 0.72)
	_saved("moon")
	_expect(story.bowl.visible and story.bowl.scale.y > 0.95, "feed the kitten")
	await _capture("kitten_fed")
	return true


func _mirrors() -> bool:
	var moon: MoonChapter = story.moonlight
	if not follow(player, 90):
		_expect(false, "bring amulet to the shell")
		return false
	_expect(not moon.shining(), "the stone sleeps")
	_use("Положить амулет в ракушку")
	_expect(moon.done("shell") and moon.shining(), "the stone wakes")
	_saved("moon", "shell")
	await _capture("friend_shell")
	# The short way round the ring brings white light to the shell.
	var garden: MoonGarden = moon.garden()
	var ways: Array[Array] = [[3], [1, 0, 3], [2, 2, 1]]
	for i: int in range(ways.size()):
		for index: int in range(ways[i].size()):
			var mirror: MoonMirror = garden.mirrors()[index]
			var goal: int = ways[i][index]
			if moon.notch[index] == goal:
				continue
			# Near mirrors by hand, the one across the water with the wand.
			if index != 1:
				_expect(
					_walk(moon.approach(SchoolPaths.flat(mirror.global_position)), 60),
					"walk to mirror %d" % index
				)
			while moon.notch[index] != goal:
				if index != 1:
					player.press(&"use", true)
				else:
					_face(SchoolPaths.flat(mirror.global_position))
					var before: int = moon.notch[index]
					_click(mirror.focus())
					simulate(player, 1.1)
					if moon.notch[index] == before:
						_expect(false, "a click across the water")
						break
				simulate(player, 1.1)
		simulate(player, 2.0)
		if i < 2:
			_expect(moon.beam.arrived and not moon.beam.blue(), "white way %d" % i)
			_expect(player.save.friendship == "moon", "white light wakes nothing")
			await _capture("friend_white%d" % i)
	simulate(player, 0.5)
	_expect(moon.beam.blue() and player.save.friendship == "amulet", "blue light")
	await _capture("friend_blue")
	_saved("amulet", "shell")
	simulate(player, 4.4)
	_expect(player.world.traveller.destination == "lake", "guide to Emma")
	return true


func _opening() -> void:
	if not follow(player, 65):
		_expect(false, "bring amulet to lake")
		return
	simulate(player, 0.66)
	_expect(story.seat.climate == 2 and story.seat.visible, "sitting on deck in warm season")
	player.press(&"use", true)
	_expect(player.menu.has_action("friend-dive"), "dive choice")
	player.command("close")
	simulate(player, 0.56)
	_expect(player.save.friendship == "amulet", "can postpone dive")
	player.press(&"use", true)
	player.command("friend-dive")
	_saved("dive")
	_expect(not story.pool.visible, "no frost in warm season")
	player.command("travel_day/23")
	simulate(player, 0.56)
	_expect(story.pool.visible and story.seat.climate == 1, "ice opening in winter")
	await _capture("winter_pool")
	_wade()
	await _capture("winter_wade")


func _wade() -> void:
	var walker: Traveller = player.world.traveller
	var pool: IceOpening = player.world.friends.pool
	player.controls.keys[&"up"] = true
	var minimum: float = 99
	for i: int in range(90):
		player.tick(1.0 / 60)
		var gap: float = walker.point.distance_to(SchoolPaths.flat(pool.global_position))
		minimum = minf(gap, minimum)
		if gap < 0.7:
			break
	player.controls.keys.clear()
	simulate(player, 0.55)
	_expect(minimum < 0.75 and walker.swimming > 0.8, "walk from jetty straight into open water")


func _split(first: PlayerScreen, second: PlayerScreen) -> void:
	second.command("travel_day/21")
	simulate(second, 0.36)
	second.press(&"use", true)
	simulate(second, 0.62)
	_expect(second.world.talking == 10 and not second.save.friendship, "independent proposal")
	_expect(follow(first, 53), "walk while second talks")
	first.press(&"use", true)
	simulate(first, 0.58)
	await _capture("friends_split")
	_expect(first.world.talking == 13 and second.world.talking == 10, "different portraits")
	first.command("friend-ask")
	first.command("friend-play")
	second.command("friend-accept")
	second.command("close")
	first.press(&"1", true)
	simulate(first, 0.4)
	_expect(
		first.world.friends.song.melody.place == 1 and second.world.friends.song.melody.place == 0,
		"one bell, one listener"
	)
	await _capture("friends_split_song")
	_expect("asked" in first.save.deeds and second.save.deeds.is_empty(), "separate quest stages")
	# Later chapters side by side: every player owns a kitchen and a lake.
	first.save.friendship = "bakery"
	first.save.deeds.assign(["baker", "note0", "note1", "note2"] as Array[String])
	first.world.friends.refresh()
	second.save.friendship = "moon"
	second.save.deeds.assign(["shell"] as Array[String])
	second.world.friends.refresh()
	_expect(journey(first, "school/12", 70), "first player in the bakery")
	_expect(journey(second, "friend-guide", 60), "second player at the mirrors")
	first.command("friend-guide")
	_expect(follow(first, 20), "to the shelf in a half view")
	first.press(&"use", true)
	simulate(first, 0.6)
	second.press(&"use", true)
	simulate(second, 1.2)
	_expect(first.menu.activity is PantryShelf, "shelf of the first player")
	_expect(second.world.friends.moonlight.notch != [0, 1, 3], "mirror of the second player")
	await _capture("friends_split_places")
