extends SchoolProbe

const HALLS: Dictionary[String, String] = {
	"grove": "Bridge_grove", "star": "Bridge_star", "tide": "Bridge_tide"
}
var solver: RiddleSolver


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() > 1:
		await _paired(player, pupil(1))
		return
	solver = RiddleSolver.new(player)
	var only: String = OS.get_environment("RIDDLE")
	if only in ["", "grove"]:
		await _grove(player)
	if only in ["", "star"]:
		await _star(player)
	if only in ["", "tide"]:
		await _tide(player)
	if only in ["", "ice"]:
		await _ice(player)
	if only in ["", "sun"]:
		await _sun(player)


func _hall(player: PlayerScreen, id: String) -> SecretRiddle:
	player.save.house = id
	player.save.passages.erase(id)
	_expect(journey(player, "residence"), "walk to " + id)
	return player.world.wings.get_node("Skyways/%s/Foyer/Lock/Riddle" % HALLS[id])


func _entered(player: PlayerScreen, id: String) -> void:
	var home: HouseLife = player.world.lodging
	simulate(player, 0.4)
	await _capture(id + "_open")
	simulate(player, 1.4)
	_expect(home.gate and home.gate.house == id, "own riddle opens " + id)
	_expect(id in player.save.passages, "door remembers " + id)
	var saved: Progress = Progress.decode(player.save.encode(), 0)
	_expect(saved.passages == player.save.passages, "passage survives a save " + id)
	if not home.suite:
		return
	_expect(solver.step_to(home.suite, Vector3(0, 0, -1.4)), "walk in " + id)
	simulate(player, 0.3)
	_expect(home.room == "lounge", "lounge behind the riddle " + id)
	_expect("1 из 3" in player.ui.message, "first keepsake " + id)
	var shelf: HouseKeepsakes = home.suite.get_node("Keepsakes")
	solver.step_to(home.suite, Vector3(-0.2, 0, -5.6))
	solver.face(home.suite, 0.42 if id == "star" else -0.26, -0.05)
	simulate(player, 1.2)
	_expect(shelf.count == 1, "one keepsake lit " + id)
	await _capture(id + "_keepsake")
	shelf.count = 3
	for i: int in range(90):
		shelf.advance(1.0 / 60)
	await _capture(id + "_collection")


## Leave, let the door close, and come back to the remembered entrance.
func _again(player: PlayerScreen, id: String) -> void:
	var home: HouseLife = player.world.lodging
	_expect(journey(player, "to/yard", 60), "leave " + id)
	simulate(player, 1.5)
	_expect(not home.gate, "gate closed " + id)
	var riddle: SecretRiddle = player.world.wings.get_node(
		"Skyways/%s/Foyer/Lock/Riddle" % HALLS[id]
	)
	_expect(riddle.state == SecretRiddle.State.IDLE, "riddle ready for another round " + id)
	_expect(journey(player, "residence"), "come back to " + id)
	simulate(player, 0.6)
	_expect(home.familiar(home.nearby), "familiar door " + id)
	await _capture(id + "_familiar")
	player.press(&"use", true)
	simulate(player, 0.8)
	if id == "tide":
		player.press(&"use", true)
	simulate(player, 1.5)
	_expect(home.gate and home.gate.house == id, "short way in " + id)
	_expect(journey(player, "to/yard", 60), "leave again " + id)
	simulate(player, 1.4)


func _stranger(player: PlayerScreen, id: String, riddle: SecretRiddle) -> void:
	player.save.house = "wing"
	simulate(player, 0.2)
	player.press(&"use", true)
	_expect(
		not player.world.lodging.gate and riddle.state != SecretRiddle.State.OPEN,
		"another crest leaves the riddle asleep " + id
	)
	_expect("Здесь живёт" in player.ui.message, "explain the other crest " + id)
	player.save.house = id
	simulate(player, 0.2)
	player.press(&"use", true)
	_expect(not player.world.lodging.gate, "one press is not enough " + id)
	await _capture(id + "_door")


func _grove(player: PlayerScreen) -> void:
	var moth: MothRiddle = _hall(player, "grove") as MothRiddle
	await _stranger(player, "grove", moth)
	solver.step_to(moth, Vector3(0.1, 0, moth.lamp.position.z + 1.5))
	solver.face(moth, -0.4)
	simulate(player, 0.5)
	await _capture("grove_lamp")
	solver.call_moth(moth)
	_expect(moth.mood == MothRiddle.Mood.FOLLOW, "moth accepts the invitation")
	solver.face(moth)
	simulate(player, 0.6)
	await _capture("grove_follow")
	# A sprint startles it. A quiet return calms it down again.
	player.controls.keys[&"sprint"] = true
	player.controls.keys[&"up"] = true
	simulate(player, 0.6)
	player.controls.keys.clear()
	_expect(moth.mood in [MothRiddle.Mood.FLEE, MothRiddle.Mood.PERCH], "running scares the moth")
	_expect("бега" in player.ui.message, "explain why it hid")
	simulate(player, 2.0)
	_expect(moth.mood == MothRiddle.Mood.PERCH, "moth waits at the last flower")
	solver.step_to(moth, Vector3(0.1, 0, moth.lamp.position.z))
	player.press(&"use", true)
	_expect(moth.mood == MothRiddle.Mood.FOLLOW, "try again calmly")
	solver.lead(moth, 1)
	_expect(moth.lit == 1, "first moonflower awake")
	await _capture("grove_first")
	solver.lead(moth, 2)
	_expect(moth.lit == 2, "second moonflower awake")
	await _capture("grove_second")
	solver.lead(moth, 9)
	_expect(moth.state == SecretRiddle.State.OPEN, "door flower awake")
	await _entered(player, "grove")
	await _again(player, "grove")


func _star(player: PlayerScreen) -> void:
	var sky: StarRiddle = _hall(player, "star") as StarRiddle
	await _stranger(player, "star", sky)
	var wrong: Vector3 = sky.solution()
	solver.step_to(sky, Vector3(-0.9 * signf(wrong.x), 0, 5.6))
	solver.face(sky)
	simulate(player, 0.8)
	_expect(sky.state == SecretRiddle.State.PLAYING, "stars scattered from the wrong place")
	await _capture("star_scattered")
	player.press(&"use", true)
	_expect("Шагни" in player.ui.message or "двери" in player.ui.message, "direction to step")
	simulate(player, 0.3)
	await _capture("star_pointer")
	for place: int in range(sky._stances.size()):
		for shape: int in range(StarRiddle.figures.size()):
			sky.figure = shape
			sky._hang(place)
			simulate(player, 2.0)
			solver.align(sky)
			_expect(
				sky.state == SecretRiddle.State.READY,
				"figure %d from place %d" % [shape, place]
			)
			if shape == place or place == 3 and shape == 0:
				await _capture("star_ready%d" % place)
			sky.state = SecretRiddle.State.PLAYING
			sky.hold = 0
	solver.align(sky)
	_expect(player.hint() == "Зажечь созвездие", "constellation takes the button")
	player.press(&"use", true)
	await _entered(player, "star")
	await _again(player, "star")


func _tide(player: PlayerScreen) -> void:
	var sea: PearlRiddle = _hall(player, "tide") as PearlRiddle
	await _stranger(player, "tide", sea)
	solver.step_to(sea, Vector3(0.6, 0, 8.6))
	solver.face(sea)
	simulate(player, 0.5)
	await _capture("tide_start")
	solver.push(sea, false)
	_expect(sea.stop == 0 and "отлив" in player.ui.message.to_lower(), "ebb explains itself · " + player.ui.message)
	for i: int in range(600):
		if sea.carried():
			break
		player.tick(1.0 / 60)
	await _capture("tide_wave")
	solver.push(sea)
	_expect(sea.stop == 1, "wave carries the pearl")
	await _capture("tide_first")
	solver.push(sea, false)
	_expect(sea.stop == 0, "ebb returns the pearl")
	for i: int in range(3):
		solver.push(sea)
		_expect(sea.stop == i + 1, "wave %d" % (i + 1))
	simulate(player, 0.05)
	await _capture("tide_leap")
	simulate(player, 1.2)
	_expect(sea.state == SecretRiddle.State.OPEN, "pearl in the shell")
	await _entered(player, "tide")
	await _again(player, "tide")


func _ice(player: PlayerScreen) -> void:
	_expect(journey(player, "school/13", 60), "walk to the frozen passage")
	var bells: IceRiddle = player.world.wings.get_node("West/WestSecret/Secret/Latch/Riddle")
	await _chamber(player, bells, 2, "ice")


func _sun(player: PlayerScreen) -> void:
	_expect(journey(player, "school/14", 60), "walk to the mirror blades")
	var mirrors: SunRiddle = player.world.wings.get_node("East/EastSecret/Secret/Latch/Riddle")
	await _chamber(player, mirrors, 3, "sun")


func _chamber(player: PlayerScreen, lock: SecretRiddle, relic: int, id: String) -> void:
	simulate(player, 0.6)
	await _capture(id + "_door")
	var walker: Traveller = player.world.traveller
	var spot: Dictionary = walker.paths.waypoints["relic%d" % relic]
	var goal: Vector2 = SchoolPaths.flat(School.point(spot))
	_expect(walker.paths.route(walker.point, goal, walker.secret_mask).is_empty(), "closed " + id)
	if lock is IceRiddle:
		var bells: IceRiddle = lock
		solver.ring(bells, bells.order.find(0))
		_expect(bells.sung == 1, "shortest icicle first")
		await _capture("ice_one")
		solver.ring(bells, bells.order.find(3))
		_expect(bells.sung == 0 and "поменьше" in player.ui.message, "explain a wrong voice")
		# The same icicles answer to a direct click or tap.
		for voice: int in range(3):
			solver.step_to(bells, Vector3(0, 0, 2.2))
			solver.face(bells, 0, -0.1)
			simulate(player, 0.5)
			var at: Vector3 = bells.to_global(bells.body(bells.order.find(voice)))
			var cursor: Vector2 = player.world.camera.unproject_position(at)
			_expect(player.world.studios.use(player, cursor), "tap icicle %d" % voice)
			simulate(player, 0.5)
		_expect(bells.sung == 3, "three notes by touch")
		await _capture("ice_three")
		solver.ring(bells, bells.order.find(3))
	else:
		var suns: SunRiddle = lock as SunRiddle
		player.press(&"use", true)
		solver.look(suns, 0)
		await _capture("sun_first")
		_expect(suns.heat[0] >= 1, "warm one amber sun")
		simulate(player, 0.5)
		_expect(suns.heat[0] >= 1, "warmth is remembered")
		solver.look(suns, 1)
		await _capture("sun_second")
		var at: Vector3 = suns.to_global(suns._suns[2].position)
		_expect(
			player.world.studios.use(player, player.world.camera.unproject_position(at)),
			"tap the third sun"
		)
		simulate(player, 2.4)
	_expect(lock.state == SecretRiddle.State.OPEN, "solved " + id)
	await _capture(id + "_moving")
	simulate(player, 1.6)
	await _capture(id + "_open")
	player.go_to("relic", str(spot.title), spot)
	_expect(follow(player), "into the chamber " + id)
	await _capture(id + "_chamber")
	var door: int = 13 if relic == 2 else 14
	_expect(journey(player, "school/%d" % door), "step just outside " + id)
	_expect(lock.state == SecretRiddle.State.IDLE, "closes immediately " + id)
	_expect(walker.paths.route(walker.point, goal, walker.secret_mask).is_empty(), "barrier restored " + id)
	_expect(solver.open(lock), "solve the lock again " + id)
	simulate(player, 1.6)
	player.go_to("relic", str(spot.title), spot)
	_expect(follow(player), "second visit " + id)
	_expect(journey(player, "to/yard", 60), "return from " + id)
	simulate(player, 0.5)
	_expect(lock.state == SecretRiddle.State.IDLE, "asleep again " + id)
	_expect(
		walker.paths.route(walker.point, goal, walker.secret_mask).is_empty(), "locked again " + id
	)


func _paired(first: PlayerScreen, second: PlayerScreen) -> void:
	solver = RiddleSolver.new(first)
	var other: RiddleSolver = RiddleSolver.new(second)
	var pearl: PearlRiddle = _hall(first, "tide") as PearlRiddle
	var sky: StarRiddle = _hall(second, "star") as StarRiddle
	solver.push(pearl)
	other.align(sky)
	await _capture("pair")
	_expect(pearl.stop == 1 and sky.state == SecretRiddle.State.READY, "two riddles at once")
	second.press(&"use", true)
	simulate(second, 1.6)
	_expect(second.world.lodging.gate and not first.world.lodging.gate, "separate doors")
	_expect(first.save.passages.is_empty() and second.save.passages == {"star": 1}, "separate saves")
	second.save.house = "tide"
	_expect(journey(second, "residence", 60), "second player reaches the same hall")
	var twin: PearlRiddle = second.world.wings.get_node("Skyways/Bridge_tide/Foyer/Lock/Riddle")
	simulate(second, 0.4)
	_expect(twin.stop == 0 and pearl.stop == 1, "each view keeps its own pearl")
	await _capture("pair_same")
