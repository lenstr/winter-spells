extends SchoolProbe

## A new pupil without any flying skills goes through all three practical
## lessons with ordinary controls. Nothing below learns a skill directly.


func exercise() -> void:
	novice = true
	var player: PlayerScreen = pupil()
	var friend: PlayerScreen = pupil(1) if game.players.size() == 2 else null
	for screen: PlayerScreen in game.players:
		screen.save.house = School.HOUSES[screen.save.player]
		screen.world.traveller.dress()
	await _locked(player)
	await _broom(player, friend)
	await _griffin(player)
	await _team(player)
	await _cup(player, friend)
	_repeat(player)


func _steps(count: int) -> void:
	for i: int in range(count):
		game._process(1.0 / 60)


func _locked(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	for id: String in AirSchool.COURSES:
		_expect(not player.save.knows(id), "new pupil without " + id)
	for mount: String in ["broom", "griffin"]:
		player.press(StringName(mount), true)
		_expect(
			not stage.flight.active and player.menu.page == "wind-brief", "locked summon " + mount
		)
		if mount == "broom":
			await _capture("locked")
		player.command("close")
	_expect(not stage.skyway.fly(0), "no griffin tour yet")
	player.command("fly/0")
	_expect(not stage.flight.active and player.menu.page == "wind-brief", "atlas leads to a lesson")
	player.command("close")
	player.command("wind/team")
	_expect(player.menu.title == "Учебная метла", "team practice after the broom")
	player.command("close")
	player.command("wind-start/team")
	_expect(not stage.airschool.active, "cannot skip the broom")
	player.command("schedule")
	_expect(player.menu.has_action("wind"), "lessons on the timetable")
	await _capture("timetable")
	player.command("wind")
	_expect(player.menu.has_action("wind/griffin"), "course catalogue")
	await _capture("courses")
	player.command("close")
	var desk: Dictionary = game.session.paths.stop(3)
	stage.traveller.place(SchoolPaths.flat(School.point(desk)), School.number(desk.angle))
	_steps(12)
	_expect(stage.target == 18, "professor in the Tower of Winds")
	player.press(&"use", true)
	_expect(player.menu.has_action("wind-letter"), "professor offers the practical course")
	player.command("wind-letter")
	_expect(player.menu.activity is LessonSheet, "the letter stays in class")
	player.command("close")
	player.command("wind/broom")
	player.command("wind-start/broom")
	_expect(stage.traveller.destination == "pitch", "show the way to the field")
	player.command("cancel_route")


func _place(player: PlayerScreen, id: String) -> void:
	var site: Dictionary = game.session.paths.site(id)
	player.world.traveller.place(SchoolPaths.flat(School.point(site)), School.number(site.angle))
	_steps(8)


func _go(player: PlayerScreen, id: String) -> void:
	_place(player, id)
	player.press(&"use", true)
	_expect(player.menu.page == "wind-brief", "teacher at " + id)
	await _capture("brief_" + player.world.airschool.nearby())
	player.press(&"use", true)
	_expect(player.world.airschool.active, "lesson started at " + id)


## Steer with the same keys as a person: turn, forward, rise and descend.
func _steer(player: PlayerScreen, goal: Vector3, near: float, fast: bool = false) -> void:
	var pilot: Pilot = player.world.flight
	var offset: Vector3 = goal - pilot.at
	var line: Vector2 = Vector2(offset.x, offset.z)
	var turn: float = angle_difference(pilot.yaw, atan2(-line.x, -line.y))
	var keys: Dictionary[StringName, bool] = player.controls.keys
	var far: bool = line.length() > near
	keys[&"left"] = far and turn > 0.06
	keys[&"right"] = far and turn < -0.06
	keys[&"up"] = far and absf(turn) < 0.5
	keys[&"sprint"] = fast and absf(turn) < 0.2
	keys[&"jump"] = pilot.target_height < goal.y - 0.5
	keys[&"cast"] = pilot.target_height > goal.y + 0.5


## The griffin can land next to trees or crystals. Pick a clear direction
## from the actual dismount point and walk the whole distance with the keys.
func _walk_away(walker: Traveller) -> void:
	var distance: float = FlightLesson.STEPS_AWAY + 2.0
	for i: int in range(8):
		var direction: Vector2 = Vector2.UP.rotated(i * PI / 4.0)
		var goal: Vector2 = walker.point + direction.rotated(-walker.yaw) * distance
		if not walker.paths.clear_segment(walker.point, goal, walker.secret_mask):
			continue
		walker.controls.keys[&"up"] = direction.y < -0.5
		walker.controls.keys[&"down"] = direction.y > 0.5
		walker.controls.keys[&"left"] = direction.x < -0.5
		walker.controls.keys[&"right"] = direction.x > 0.5
		return
	walker.controls.keys[&"up"] = true


func _course(player: PlayerScreen, seconds: float) -> void:
	var school: AirSchool = player.world.airschool
	var pilot: Pilot = player.world.flight
	var seen: int = -1
	var landing: bool = false
	for i: int in range(ceili(seconds * 60)):
		if not school.course:
			break
		var step: FlightLesson.Step = school.course.step()
		if school.course.index != seen:
			seen = school.course.index
			landing = false
			player.controls.clear()
			print("STEP ", step.title, " at ", i / 60.0, " ", pilot.at)
			_steps(24)
			await _capture("%s_%d" % [school.id(), seen])
			if not school.course or school.course.index != seen:
				continue
		match step.goal:
			FlightLesson.Goal.GREET:
				if school.action_label():
					player.press(&"use", true)
					_steps(39)
					await _capture("bow")
			FlightLesson.Goal.LAUNCH:
				if not pilot.active and pilot.returning <= 0:
					player.press(&"use", true)
			FlightLesson.Goal.BAND:
				var top: float = step.band.y if is_finite(step.band.y) else step.band.x + 4
				var middle: float = (step.band.x + top) * 0.5
				_steer(player, Vector3(pilot.at.x, middle, pilot.at.z), 1)
			FlightLesson.Goal.LAND:
				var goal: Vector3 = school.target()
				if not goal.is_finite():
					goal = pilot.at
				_steer(player, Vector3(goal.x, pilot.target_height, goal.z), 2)
				var gap: float = SchoolPaths.flat(pilot.at - goal).length()
				if not landing and gap < 3 and school.action_label():
					landing = true
					player.controls.clear()
					player.press(&"use", true)
			FlightLesson.Goal.WALK:
				if player.controls.keys.is_empty():
					_walk_away(pilot.walker)
			FlightLesson.Goal.SUMMON:
				player.controls.clear()
				if not pilot.active and pilot.returning <= 0:
					_expect(school.can_summon(school.id()), "summon button for the exercise")
					player.press(StringName(school.id()), true)
					_expect(pilot.active, "answer the call of " + school.id())
			FlightLesson.Goal.LIFT:
				var goal: Vector3 = school.target()
				_steer(player, Vector3(goal.x, pilot.target_height, goal.z), 1)
			_:
				_steer(
					player,
					school.target() - Vector3.UP,
					0.5,
					step.goal == FlightLesson.Goal.DASH
				)
		_steps(1)
	player.controls.clear()
	_steps(2)


func _land(player: PlayerScreen) -> void:
	player.controls.clear()
	player.command("close")
	var pilot: Pilot = player.world.flight
	if pilot.active and not pilot.landing.is_finite():
		pilot.land()
	for i: int in range(1500):
		if not pilot.active:
			break
		_steps(1)
	_steps(50)
	_expect(not pilot.active, "back on the ground")


func _broom(player: PlayerScreen, friend: PlayerScreen) -> void:
	var stage: Stage = player.world
	await _go(player, "pitch")
	player.press(&"broom", true)
	_expect(not stage.flight.active, "the call comes at the end of the lesson")
	player.press(&"use", true)
	_steps(20)
	_expect(stage.flight.active and stage.flight.mount.broom_id == "school", "lent school broom")
	_expect(stage.flight.field.confined, "stay above the field")
	player.command("map")
	_expect(not player.menu.visible, "no map in the middle of an exercise")
	player.press(&"pause", true)
	var held: float = stage.airschool.course.held
	_expect(player.menu.has_action("wind-stop"), "leave from the pause menu")
	_steps(30)
	_expect(stage.airschool.course.held == held, "lesson pauses")
	player.command("wind-stop")
	_expect(not stage.airschool.active and stage.flight.landing.is_finite(), "return the broom")
	_expect(not stage.flight.field.confined, "field is open again")
	_land(player)
	_expect(not player.save.knows("broom"), "unfinished lesson gives no skill")
	await _go(player, "pitch")
	if friend:
		_place(friend, "pitch")
		friend.press(&"use", true)
		friend.press(&"use", true)
		friend.press(&"use", true)
		_steps(70)
		_expect(
			friend.world.flight.active and friend.world.airschool.course.index > 0,
			"second pupil has a separate lesson"
		)
		_expect(not stage.flight.active and stage.airschool.course.index == 0, "first one waits")
		friend.command("wind-stop")
		_land(friend)
	await _course(player, 150)
	_expect(player.save.knows("broom"), "broom learnt in the air")
	_expect(3 in player.save.lessons, "class of winds is done today")
	_expect(player.menu.page == "wind-result", "lesson result")
	await _capture("broom_done")
	_land(player)
	player.press(&"broom", true)
	_steps(40)
	_expect(stage.flight.active, "summon whenever the sky is open")
	_land(player)
	_expect(not player.save.knows("griffin") and not player.save.knows("team"), "one skill")


func _griffin(player: PlayerScreen) -> void:
	await _go(player, "perch")
	await _course(player, 150)
	_expect(player.save.knows("griffin"), "griffin learnt in the air")
	await _capture("griffin_done")
	_land(player)


func _team(player: PlayerScreen) -> void:
	var school: AirSchool = player.world.airschool
	var pilot: Pilot = player.world.flight
	player.command("travel_day/7")
	await _spectate(player)
	_place(player, "pitch")
	_expect(player.world.cup.open() and not player.world.cup.available(), "cup needs a practice")
	player.world.cup.offer(player)
	_expect(not player.menu.visible, "no signup before the practice")
	await _go(player, "pitch")
	player.press(&"use", true)
	var drill: TeamDrill = school.drill
	var seen: int = -1
	for i: int in range(200 * 60):
		if not school.drill:
			break
		if drill.part != seen:
			seen = drill.part
			print("DRILL ", TeamDrill.TITLES[seen], " at ", drill.elapsed, " ", pilot.at)
			player.controls.clear()
			_steps(50)
			await _capture("team_%d" % seen)
			if not school.drill:
				break
		var goal: Vector3 = school.target()
		var field: BroomStadium = player.world.cup.stadium
		if goal.is_finite():
			if drill.part == TeamDrill.Part.SHOOT:
				goal = field.to_global(drill.goals[3])
			var gap: float = 0.7
			if drill.part == TeamDrill.Part.SHOOT:
				gap = 11
			elif drill.part == TeamDrill.Part.SHIELD:
				gap = 3
			_steer(player, goal - Vector3.UP, gap)
			if drill.part == TeamDrill.Part.GUARD and drill.danger == 2 and drill._aiming > 1.4:
				if not get_meta("alarm", false):
					set_meta("alarm", true)
					await _capture("team_alarm")
		var ready: bool = drill.part != TeamDrill.Part.SHOOT
		if not ready:
			ready = drill.riders[13].position.z > 2 and field.to_local(pilot.at).x > 8
		if ready and player.hint():
			player.press(&"use", true)
		_steps(1)
	player.controls.clear()
	_steps(2)
	_expect(player.save.knows("team"), "team practice completed")
	_expect(player.save.cup_wins.is_empty(), "practice is not a victory")
	_expect(player.menu.page == "wind-result", "team result")
	await _capture("team_done")
	_land(player)


func _cup(player: PlayerScreen, friend: PlayerScreen) -> void:
	var cup: HouseCup = player.world.cup
	game.session.clock = 0
	_place(player, "pitch")
	_expect(cup.available(), "cup is open after the practice")
	player.press(&"use", true)
	_expect(player.menu.page == "cup" and player.menu.has_action("wind/team"), "roles and repeat")
	player.command("cup-chaser")
	_steps(30)
	_expect(cup.playing != null, "first real match")
	player.press(&"broom", true)
	_land(player)
	if friend:
		friend.command("travel_day/7")
		await _spectate(friend)


## The stands never ask for a practice.
func _spectate(viewer: PlayerScreen) -> void:
	game.session.clock = 0
	_expect(not viewer.world.cup.available(), "untrained spectator")
	var bank: SpectatorBank = viewer.world.cup.stands.home()
	viewer.world.traveller.place(SchoolPaths.flat(bank.to_global(bank.approach)))
	_steps(4)
	viewer.press(&"use", true)
	_steps(80)
	var stands: Grandstand = viewer.world.cup.stands
	_expect(stands.seated and stands.fixture != null, "stands are open without a practice")
	await _capture("spectator")
	viewer.press(&"use", true)
	_expect(not stands.seated, "leave the stands")


func _repeat(player: PlayerScreen) -> void:
	_place(player, "pitch")
	player.command("wind")
	player.command("wind/broom")
	player.command("wind-start/broom")
	_expect(player.world.airschool.active, "repeat a finished lesson")
	player.press(&"use", true)
	_steps(30)
	_expect(player.world.flight.active, "repeat in the air")
	player.command("pause")
	player.command("wind-stop")
	_land(player)
	var copy: Progress = Progress.decode(player.save.encode(), 0)
	_expect(copy.knows("broom") and copy.knows("griffin") and copy.knows("team"), "skills saved")
