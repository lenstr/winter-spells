extends SchoolProbe

## Exercise both entrances with ordinary directional movement. In particular,
## no use action or spell is sent on either side of the library tapestry.
func exercise() -> void:
	var player: PlayerScreen = with_fox()
	var wing: HourWing = player.world.hours
	var walker: Traveller = player.world.traveller
	if "--loft" in OS.get_cmdline_user_args():
		await _library(player)
		return
	player.command("map")
	player.command("atlas/castle")
	await _capture("school_map")
	player.command("hour-gate")
	_expect(follow(player, 90), "compass reaches the minute under the landing")
	simulate(player, 0.6)
	_expect(wing.near_gate and 5 in player.save.minutes, "minute caught in the passage")
	await _capture("clock_gate")
	if not wing.near_gate:
		print("MISSED GATE ", walker.point, " ", walker.location)
		return
	player.controls.keys[&"up"] = true
	simulate(player, 0.48)
	player.controls.keys.clear()
	_expect(wing.active and wing.room == HourPlan.ENTRY, "walk through the clock")
	if not wing.active:
		print("MISSED CLOCK ", walker.point)
		return
	simulate(player, 1)
	_expect(player.world.sees(player.world.camera.position), "clear view on entry")
	await _capture("heart")
	if game.players.size() == 2:
		var second: PlayerScreen = pupil(1)
		_expect(not PartnerView.together(player.world, second.world), "separate maps")
		second.world.traveller.place(second.context.paths.passage)
		simulate(second, 0.25)
		second.command("use")
		simulate(second, 0.12)
		_expect(PartnerView.together(player.world, second.world), "meet under the clock")
		await _capture("pair")
		second.command("pause")
		second.command("hour-leave")
		_expect(not second.world.hours.active and wing.active, "leave independently")
	await _talk(player)
	var tour: Array[int] = [2, 1, 0, 3, 4, 9, 14, 16, 17, 19]
	if "--tour" in OS.get_cmdline_user_args():
		tour.assign(range(HourPlan.NAMES.size()))
	for id: int in tour:
		player.command("map")
		player.command("hour-room/%d" % id)
		if id == 2 or id == 17:
			await _capture("chart%d" % id)
		player.command("hour-route")
		_expect(follow(player, 60), "walk to " + HourPlan.NAMES[id])
		simulate(player, 0.31)
		_expect(walker.location == HourPlan.NAMES[id], walker.location)
		player.command("use")
		_expect(wing.games.room == id, "start " + HourGames.title(id))
		if not wing.games.active:
			print("MISSED TASK ", walker.point, " ", player.hint())
			return
		if id in [0, 1, 2, 3, 4, 9, 14, 17, 19]:
			simulate(player, 1.1)
			await _capture("game%d" % id)
		_play(player)
		_expect(id in player.save.hour_lights, "light %d" % id)
		if wing.games.active:
			return
	player.command("map")
	player.command("hour-room/2")
	await _capture("warp")
	player.command("hour-visit")
	_expect(wing.room == 2 and not player.menu.visible, "return with five lights")
	player.command("map")
	player.command("hour-exit")
	_expect(follow(player), "walk to the gate")
	player.command("use")
	_expect(not wing.active and walker.location == "Тайный ход под лестницей", "back downstairs")
	simulate(player, 0.35)
	_expect(wing.near_gate, "the way remains open after catching the minute")
	walker.place(Vector2(-9.4, -57), 0, 2)
	simulate(player, 0.25)
	player.command("map")
	player.command("atlas/castle")
	player.command("hour-gate")
	_expect(follow(player, 120) and wing.near_gate, "descend from the clock gallery to the minute")
	_expect(journey(player, "to/hall", 45), "leave for the great hall")


func _play(player: PlayerScreen) -> void:
	var games: HourGames = player.world.hours.games
	var walker: Traveller = player.world.traveller
	for step: int in range(60 * 40):
		if not games.active:
			break
		var gap: Vector2 = games.target() - walker.point
		player.controls.keys[&"up"] = gap.length() > 0.52
		if gap.length() > 0.52:
			walker.yaw = lerp_angle(walker.yaw, atan2(-gap.x, -gap.y), 0.35)
		player.tick(1.0 / 60)
	player.controls.keys.clear()
	if games.active:
		print("MISSED GAME ", games.progress(), " ", walker.point, " ", games.target())


func _talk(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var path: Vector2 = HourPlan.DAWN + Vector2.LEFT * 6.0
	_expect(stage.traveller.guide("walk", "Встреча", path, PI / 2), "reach residents")
	follow(player)
	for frame: int in range(900):
		player.tick(1.0 / 60)
		if stage.hours.people.nearby >= 0:
			break
	player.command("use")
	_expect(player.menu.page == "hour-talk", "talk to someone passing by")
	if player.menu.page == "hour-talk":
		simulate(player, 0.8)
		await _capture("talk")
		for entry: SchoolMenu.Option in player.menu.entries:
			if entry.key.begins_with("hour-go/"):
				player.command(entry.key)
				break
		_expect(not stage.in_dialogue() and not stage.traveller.destination.is_empty(), "local guide")


func _library(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var hero: Traveller = stage.traveller
	var trail: PackedVector2Array = LibraryLoft.approach()
	var front := Vector2(0, -30.9)
	hero.place(front)
	simulate(player, 0.36)
	await _capture("library")
	_expect(hero.guide("foot", "Лестница", trail[0], 0), "to library stair")
	_expect(follow(player), "walk up to the stair")
	for i: int in range(1, trail.size()):
		_step_to(player, trail[i])
		if stage.hours.active:
			break
		if i == 10:
			await _capture("steps")
		if i == trail.size() - 2:
			_expect(hero.floor_y > 7.6, "library gallery above the shelves")
			await _capture("loft")
	var library: ReadingRooms = stage.hours.reading
	_expect(
		library.visible and hero.location == ReadingRooms.NAMES[ReadingRooms.ATLAS],
		"the stair opens to the atlas room"
	)
	if not library.visible:
		print("MISSED DOOR ", hero.point, " ", hero.location)
		return
	simulate(player, 0.6)
	await _capture("atlas_room")
	player.command("map")
	_expect(player.menu.page == "reading-map", "library directory before discovering the secret")
	await _capture("directory")
	player.command("close")
	if game.players.size() == 2:
		await _second_reader(player)
	await _shelves(player)
	if not library.visible:
		return
	_step_to(player, ReadingRooms.centre(ReadingRooms.SECRET_ROOM) + Vector2.LEFT * 5.73)
	_expect(
		stage.hours.active and not library.visible and stage.hours.room == HourPlan.READING,
		"through the cloth without pressing use"
	)
	if not stage.hours.active or library.visible:
		print("MISSED WALL ", hero.point, " ", hero.location)
		return
	simulate(player, 0.6)
	_expect(stage.sees(stage.camera.position), "view from the reading room door")
	await _capture("reading")
	_step_to(player, HourPlan.hall(HourPlan.READING).at + Vector2.UP * 8.44)
	_expect(
		library.visible and hero.location == ReadingRooms.NAMES[ReadingRooms.SECRET_ROOM],
		"back through the same hanging"
	)
	if not library.visible:
		return
	_expect(stage.sees(stage.camera.position), "clear view on the library side of the cloth")
	await _capture("storybook")
	player.command("map")
	player.command("reading-stair")
	_expect(follow(player), "find the return corridor")
	await _capture("door")
	_step_to(player, ReadingRooms.STAIR + Vector2.DOWN * 0.22)
	_expect(not stage.hours.active and hero.floor_y > 7.6, "return to the landing")
	if stage.hours.active:
		return
	_expect(stage.sees(stage.camera.position), "clear view in the loft")
	await _capture("return")
	_expect(hero.guide("down", "Вниз", front, 0), "route down")
	_expect(follow(player), "walk back down in the library")


func _second_reader(player: PlayerScreen) -> void:
	var second: PlayerScreen = pupil(1)
	var other: Stage = second.world
	other.traveller.place(second.context.paths.passage)
	simulate(second, 0.25)
	second.command("use")
	_expect(not PartnerView.together(player.world, other), "different sides of the hidden wall")
	second.command("map")
	second.command("hour-room/%d" % HourPlan.READING)
	second.command("hour-route")
	_expect(follow(second, 90), "reach the reading room from under the stairs")
	_step_to(second, HourPlan.hall(HourPlan.READING).at + Vector2.UP * 8.44)
	_expect(PartnerView.together(player.world, other), "meet in the library via different doors")
	second.command("pause")
	second.command("hour-leave")
	_expect(not other.hours.active and player.world.hours.reading.visible, "leave separately")


func _shelves(player: PlayerScreen) -> void:
	var library: ReadingRooms = player.world.hours.reading
	var hero: Traveller = player.world.traveller
	var sides: Array[Vector2] = [Vector2.LEFT, Vector2.RIGHT, Vector2.UP, Vector2.DOWN]
	for id: int in [4, 5, 2, 1, 0, 3]:
		player.command("map")
		player.command("reading-room/%d" % id)
		_expect(follow(player), "walk to " + ReadingRooms.NAMES[id])
		_expect(hero.location == ReadingRooms.NAMES[id], hero.location)
		hero.yaw = PI / 4
		simulate(player, 0.48)
		await _capture("books%d" % id)
		for i: int in range(sides.size()):
			if ReadingRooms.DOORS[id] & (1 << i):
				continue
			if id == ReadingRooms.SECRET_ROOM and sides[i] == Vector2.LEFT:
				continue
			var centre: Vector2 = ReadingRooms.centre(id)
			_step_to(player, centre + sides[i] * 5.76)
			var reached_wall: bool = hero.point.distance_to(centre) > 4.8
			_expect(library.visible and reached_wall, "solid wall %d/%d" % [id, i])
			if not library.visible:
				return
			_step_to(player, centre)


func _step_to(player: PlayerScreen, goal: Vector2) -> void:
	var walker: Traveller = player.world.traveller
	var origin: SchoolPaths = walker.paths
	player.controls.keys[&"up"] = true
	for frame: int in range(240):
		var gap: Vector2 = goal - walker.point
		if gap.length() < 0.16 or origin != walker.paths:
			break
		walker.yaw = atan2(-gap.x, -gap.y)
		player.tick(1.0 / 60)
	player.controls.keys.clear()
