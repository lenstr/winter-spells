extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() == 2:
		await _pair(player, pupil(1))
		return
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	for i: int in range(5):
		var id: String = "class%d" % i
		var reached: bool = journey(player, "school/%d" % i)
		_expect(reached, "reach " + id)
		if not reached:
			var spot: Dictionary = game.session.paths.stop(i)
			if spot.is_empty():
				continue
			walker.place(SchoolPaths.flat(School.point(spot)), School.number(spot.angle))
		simulate(player, 1.91)
		_expect(walker.paths.zone(walker.point) == id, "authored zone " + id)
		var room: SchoolSector = stage.academy.sector(id)
		_expect(room and room.visible, "stream " + id)
		await _capture(id)
		if i < 4:
			_expect(stage.target == 15 + i, "teacher in reach " + str(stage.target))
			var machine: WorldPiece = room.get_node("Furniture/Exhibit1")
			_expect(machine.motion != null, "animated " + id)
			await _lesson(player, i)
		else:
			await _garden(player)
	_expect(player.save.lessons.size() == 4, "four completed subjects")
	player.command("schedule")
	await _capture("schedule")
	player.command("close")
	player.save.change_day(1)
	_expect(player.save.lessons.is_empty(), "clear lessons the next day")
	_expect(journey(player, "to/hall"), "descend two flights")
	await _capture("return_hall")


func _lesson(player: PlayerScreen, id: int) -> void:
	player.press(&"cast" if id % 2 else &"use", true)
	var view: LessonSheet = player.menu.activity as LessonSheet
	_expect(view != null, "begin a lesson")
	if not view:
		return
	var task: Lesson = view.lesson
	player.press(StringName(str((task.solution[0] + 1) % task.choices.size() + 1)), true)
	_expect(not task.correct and task.step == 0 and task.message == task.hint(), "hint after error")
	await _capture("lesson" + str(id))
	for i: int in range(task.solution.size()):
		var answer: int = task.solution[i]
		var key: String = ("ray/" if id == 2 else "answer/") + str(answer)
		if i == 0:
			if not player.menu.hits.has(key):
				_expect(false, "missing button " + key)
				break
			var point: Vector2 = player.menu.hits[key].get_center()
			player.pointer_down(3, point, true)
			player.pointer_up(3, point)
		else:
			player.press(StringName(str(answer + 1)), true)
		_expect(task.step == i + 1, "step " + str(i + 1))
		simulate(player, 0.12)
	_expect(id in player.save.lessons, "pass " + str(id))
	await _capture("passed" + str(id))
	player.command("close")


func _garden(player: PlayerScreen) -> void:
	var garden: FireflyGarden = player.world.garden
	_expect(garden.active(player.world.traveller), "in reach of flowers")
	for i: int in range(garden.flowers.size()):
		if i == 0:
			var at: Vector3 = garden.flowers[i].bug.global_position
			var point: Vector2 = player.world.project(at, player.size)
			player.pointer_down(-1, point, false)
			player.pointer_up(-1, point)
		else:
			player.press(&"use", true)
		simulate(player, 0.24)
		_expect(garden.count == i + 1, "light " + str(i + 1))
		if i == 2:
			await _capture("bloom")
	simulate(player, 1.56)
	await _capture("rainbow")
	_expect(garden.rainbow.visible and garden.rainbow.scale.y > 0.95, "rainbow above flowers")
	player.press(&"use", true)
	_expect(garden.count == 0 and garden.round_index == 1, "play again in the garden")


func _pair(first: PlayerScreen, second: PlayerScreen) -> void:
	_expect(journey(first, "school/0"), "left arrives at herbology")
	first.press(&"use", true)
	var view: LessonSheet = first.menu.activity as LessonSheet
	if not view:
		_expect(false, "left starts lesson")
		return
	first.press(&"2", true)
	_expect(journey(second, "school/4"), "right arrives at garden")
	for i: int in range(3):
		second.press(&"use", true)
		simulate(second, 0.41)
	_expect(
		view.lesson.step == 1 and second.world.garden.count == 3,
		"lessons and fireflies are independent"
	)
	await _capture("study_pair")
	first.command("close")
	_expect(journey(first, "school/4"), "left arrives at garden")
	first.press(&"use", true)
	first.world.refresh_partner(second.world)
	second.world.refresh_partner(first.world)
	simulate(first, 0.62)
	for i: int in range(2):
		second.press(&"use", true)
		simulate(second, 0.41)
	simulate(second, 1.66)
	await _capture("garden_pair")
	_expect(second.world.garden.rainbow.visible, "right sees rainbow")
	_expect(
		not first.world.garden.rainbow.visible and first.world.garden.count == 1,
		"left is still playing"
	)
