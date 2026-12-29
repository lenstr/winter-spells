extends "res://game/qa/kingdom.gd"


## Only loaded by --check-edits on the isolated copy saved by the editor.
## The values here are *expected edits*, never runtime placement data.
func exercise() -> void:
	game.session.paths.prepare()
	_expect(game.session.paths.layout.compiled != null, "export used the edited courtyard grid")
	await _lesson_room()
	await _secret_room()
	await _conversation_radius()
	game._replace_player(0)
	await _frames(3)
	await _pond()
	await _roads()
	await _tower_flight()
	await _brazier()
	await _counter()
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	_enter(player, true)
	simulate(player, 1.8)
	var dive: LakeDive = player.world.depths
	if not dive.below:
		_expect(false, "dive into edited palace")
		return
	dive.paths.prepare()
	_expect(dive.paths.layout.compiled != null, "export used the edited seabed grid")
	var swimmer: WaterResident = _who(dive, 0)
	var knot: Vector3 = Vector3(0.71, 0.38, 2.48)
	_expect(
		swimmer.curve.get_point_position(2).distance_to(knot) < 0.001,
		"swimmer path exported from editor"
	)
	var watch: PalacePatrol
	for guard: PalacePatrol in dive.trial.guards:
		if not guard.east:
			watch = guard
	if not watch:
		_expect(false, "edited watch")
		return
	_expect(
		absf(watch.reach - 2.41) < 0.001 and absf(watch.start_fraction - 0.23) < 0.001,
		"exported watch settings"
	)
	var left: Vector3 = watch.get_node("Левый край").get("position")
	var right: Vector3 = watch.get_node("Правый край").get("position")
	_expect(absf(left.z - 2.31) < 0.001 and absf(right.z - 2.46) < 0.001, "exported patrol stops")
	var turn: Vector3 = watch.get_node("Дальний поворот2").get("position")
	# The doorway of the library is outside the patrol.
	var west: Vector2 = _at(dive, -12.3, -4.2)
	player.world.traveller.place(west, 0)
	var miss: float = INF
	var gaps: Vector2 = Vector2(INF, INF)
	for i: int in range(433):
		player.tick(1.0 / 60)
		miss = minf(miss, swimmer.figure.model.position.distance_to(knot))
		var spot: Vector2 = SchoolPaths.flat(watch.soldier.model.position)
		gaps.x = minf(gaps.x, spot.distance_to(SchoolPaths.flat(left)))
		gaps.y = minf(gaps.y, spot.distance_to(SchoolPaths.flat(turn)))
		if i == 121:
			var view: Camera3D = player.world.camera
			var focus: Vector3 = watch.to_global(Vector3(0, 1.2, 0))
			view.position = focus + Vector3(0, 2.82, -2.14)
			view.look_at(focus)
			await _capture("edited_watch")
	print("EDITED swimmer distance ", miss, " guard stops ", gaps)
	_expect(miss < 0.064, "Lyra passes through the moved knot")
	_expect(
		gaps.x < 0.12 and gaps.y < 0.12 and not watch.alert,
		"both edited stops and safe passage"
	)


func _brazier() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var room: WorldPiece = stage.wings.get_node("Skyways/Bridge_grove")
	var source: WallTorch = room.get_node("Левый факел")
	var front: WindProfile = stage.weather.wind
	var heading: Vector2 = Vector2.from_angle(deg_to_rad(-126.5))
	var expected_wind: Vector4 = Vector4(heading.x, heading.y, 0.68, -1)
	print("EDITED wind ", front.parameters())
	_expect(front.parameters().distance_to(expected_wind) < 0.0001, "wind resource across exports")
	var walker: Traveller = stage.traveller
	var site: Vector3 = room.to_global(Vector3(0, 0, -6.41))
	walker.place(SchoolPaths.flat(site), room.global_rotation.y)
	simulate(player, 1.31)
	var wick: Vector3 = source.target()
	var expected: Vector3 = room.to_global(Vector3(-1.28, 2.5881, -7.969))
	var old: Vector3 = room.to_global(Vector3(-1.28, 2.306, -8))
	print("EDITED torch error ", wick.distance_to(expected), " moved ", wick.distance_to(old))
	_expect(
		(
			wick.distance_to(expected) < 0.002
			and stage.lights.has_light_at(wick)
			and not stage.lights.has_bulb_at(old)
		),
		"only moved torch and target in the export"
	)
	_expect(
		(
			source.ash.multimesh.visible_instance_count == 31
			and absf(source.light.omni_range - 6.15) < 0.001
			and is_equal_approx(source.softness, 2.15)
		),
		"edited torch settings"
	)
	var eye: Camera3D = stage.camera
	eye.position = room.to_global(Vector3(-0.54, 2.3, -4.18))
	eye.look_at(wick)
	await _capture("edited_torch")
	var aim: WandAim = stage.pick(eye.unproject_position(wick), false)
	_expect(
		aim.kind == WandAim.Target.LAMP and stage.lights.lights[aim.index].fire == source,
		"target the relocated flame"
	)
	stage.cast_at(aim)
	simulate(player, 0.74)
	_expect(not source.burning and not source.light.visible, "charm at the moved flame")


func _counter() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var rail: RailJourney = player.world.rail
	rail.place = RailJourney.Place.TOWN
	rail.town = RailJourney.FLOWERS
	rail.visit.arrive(rail.town)
	simulate(player, 0.64)
	var arrived: bool = journey(player, "town/tea", 60)
	simulate(player, 0.48)
	var person: Neighbour = player.world.locals.nearest
	if not arrived or not person or not person.service:
		_expect(false, "meet at the edited counter")
		return
	var tray: TeaSet = person.service.set_piece
	_expect(
		(
			tray.position.distance_to(Vector3(-0.829, 1.06, 0.008)) < 0.001
			and absf(tray.rotation.y + 0.058) < 0.001
			and absf(tray.tilt - 20.6) < 0.001
		),
		"exported tray placement"
	)
	person.service.seconds = 8
	simulate(player, 1.13)
	_expect(
		not tray.drink.visible and tray.pot.art.transform.is_equal_approx(Transform3D.IDENTITY),
		"preview independent of service time"
	)
	person.service.seconds = 0
	simulate(player, 3.8)
	var gap: float = person.actor.joint(&"arm_0_hand").distance_to(tray.hand)
	var offset: Vector3 = tray.stream.get_shader_parameter("drop")
	var end: Vector3 = tray.drink.to_global(offset)
	_expect(
		(
			tray.drink.visible
			and gap < 0.035
			and end.distance_to(tray.stream_end.global_position) < 0.002
		),
		"grip and tea follow the moved set"
	)
	print("EDITED tea grip ", gap, " stream ", end.distance_to(tray.stream_end.global_position))
	var view: Camera3D = player.world.camera
	view.global_position = tray.to_global(Vector3(0.06, 0.81, 1.84))
	view.look_at(tray.to_global(Vector3(-0.15, 0.31, 0)))
	view.fov = 39
	await _capture("edited_tea")


func _tower_flight() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var path: SchoolPaths = stage.context.paths
	var old: Vector2 = Vector2(-15.46, 17.92)
	var tower: Vector2 = Vector2(43, 262)
	var copy: Vector2 = Vector2(58, 272)
	var air: float = path.altitude(tower)
	_expect(
		path.altitude(old) < 20 and air > 32.3 and path.altitude(copy) > 26.2,
		"two exported roofs and cleared original"
	)
	for point: Vector2 in [tower, copy]:
		_expect(
			(
				not path.can_step(point)
				and not path.takeoff(point)
				and path.lens_blocked(path.ground(point) + Vector3.UP * 5, 0)
			),
			"tower body and camera " + str(point)
		)
		var detour: PackedVector2Array = path.route(
			point - Vector2(3.75, 0), point + Vector2(3.75, 0)
		)
		_expect(detour.size() > 1, "guide around the copied tower")
	var pilot: Pilot = stage.flight
	var start: Vector2 = tower + Vector2.DOWN * 29
	stage.traveller.place(start, 0)
	simulate(player, 0.65)
	stage.camera.global_position = Vector3(38.1, 17.4, 291.7)
	stage.camera.look_at(Vector3(50.5, 14.4, 267))
	await _capture("edited_towers")
	player.press(&"griffin", true)
	simulate(player, 1.86)
	if not pilot.active:
		_expect(false, "take off by the relocated tower")
		return
	player.controls.keys[&"up"] = true
	player.controls.keys[&"cast"] = true
	player.controls.keys[&"sprint"] = true
	var closest: float = INF
	var over: float = INF
	for tick: int in range(265):
		player.tick(1.0 / 60)
		var gap: float = SchoolPaths.flat(pilot.at).distance_to(tower)
		if gap < closest:
			closest = gap
			over = pilot.at.y
		if tick == 57:
			await _capture("edited_approach")
		if pilot.at.z < tower.y - 5.0:
			break
	print(
		"EDITED flight ",
		path.altitude(old),
		" -> ",
		air,
		" twin ",
		path.altitude(copy),
		" offset ",
		closest,
		" crossed at ",
		over
	)
	_expect(closest < 0.38 and over >= air - 0.07, "fly over the new finial with descent held")
	player.controls.clear()


func _roads() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var path: SchoolPaths = stage.context.paths
	var rows: TrailVerge = stage.valley.get_node("Тракт") as TrailVerge
	await _lanes(player, rows)
	var main: EstateTrail = rows.get_node("Дальние луга") as EstateTrail
	var fork: EstateTrail = rows.get_node("Поворот к лесу") as EstateTrail
	var knot: Vector3 = main.curve.get_point_position(10)
	_expect(
		absf(main.width - 3.64) < 0.001 and fork.strip.dots[0].distance_to(knot) < 0.002,
		"exported fork follows meadow"
	)
	var goal: Vector2 = SchoolPaths.flat(School.point(path.site("forest")))
	var bend: Vector2 = Vector2(3.5, 174)
	var former: Vector2 = Vector2(-3.2, 174)
	var seen: float = INF
	var previous: float = INF
	for dot: Vector3 in main.strip.dots:
		seen = minf(seen, SchoolPaths.flat(dot).distance_to(bend))
		previous = minf(previous, SchoolPaths.flat(dot).distance_to(former))
	_expect(seen < 0.44 and previous > 5, "visible bend follows edit")
	var walker: Traveller = stage.traveller
	walker.place(Vector2(1.5, 151), PI)
	simulate(player, 0.48)
	player.command("to/forest")
	player.controls.keys[&"guide"] = true
	var closest: float = INF
	var junction: float = INF
	var shot: bool = false
	for i: int in range(720):
		player.tick(1.0 / 30)
		closest = minf(closest, bend.distance_to(walker.point))
		junction = minf(junction, SchoolPaths.flat(knot).distance_to(walker.point))
		if not shot and walker.point.y > 170:
			shot = true
			stage.camera.position = Vector3(18, 18, 184.8)
			stage.camera.look_at(Vector3(0, 0.8, 173))
			await _capture("edited_road")
		if walker.destination.is_empty():
			break
	player.controls.clear()
	print("EDITED road ", seen, " from old ", previous, " turn ", closest, " junction ", junction)
	_expect(
		closest < 0.13 and junction < 0.13 and goal.distance_to(walker.point) < 0.28,
		"walk on the changed paving through both bends"
	)


func _lanes(player: PlayerScreen, rows: TrailVerge) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var paths: SchoolPaths = stage.context.paths
	var avenue: EstateTrail = rows.get_node("Через ворота")
	var lane: EstateTrail = rows.get_node("К дому лесничего")
	var dust: DancingMotes = lane.get_node("Искры")
	var entry: Vector3 = Vector3(4.75, 0, 18.86)
	var turn: Vector2 = Vector2(-7.49, 36.08)
	_expect(
		(
			avenue.strip.dots[0].distance_to(entry) < 0.001
			and paths.trails.entrances["south"].distance_to(entry) < 0.001
		),
		"edited gate carries the far end of the road"
	)
	var count: int = ceili(lane.guide_curve(lane.global_transform).get_baked_length() / 0.48) + 1
	_expect(
		dust.stars.multimesh.instance_count == count and is_equal_approx(dust.spacing, 0.48),
		"local lane spacing in exported scene"
	)
	var old: Vector3 = Vector3(62.94421, -0.04, 35.40371)
	var next: Vector3 = Vector3(66.42, -0.04, 38.17)
	var shifted: int = 0
	var stale: int = 0
	for group: BatchedScenery in stage.valley.groups:
		if group.name != "Подлесок":
			continue
		for node: Node in group._batches.get_children():
			var patch: MultiMeshInstance3D = node as MultiMeshInstance3D
			for i: int in range(patch.multimesh.instance_count):
				var pose: Transform3D = (
					patch.global_transform * patch.multimesh.get_instance_transform(i)
				)
				if pose.origin.distance_to(next) < 0.001:
					if (
						absf(pose.basis.x.length() - 0.86) < 0.001
						and absf(pose.basis.get_euler().y - 1.07) < 0.001
					):
						shifted += 1
				elif pose.origin.distance_to(old) < 0.001:
					stale += 1
	_expect(shifted >= 2 and not stale, "ground cover moves with the scaled, rotated tree")
	_expect(
		paths.can_step(SchoolPaths.flat(old)) and not paths.can_step(SchoolPaths.flat(next)),
		"new trunk blocks only the new site"
	)
	walker.home()
	player.command("to/hut")
	_expect(
		walker.route.has(SchoolPaths.flat(entry)) and walker.route.has(turn),
		"the compass uses both edited sites"
	)
	player.controls.keys[&"guide"] = true
	var entered: float = INF
	var turned: float = INF
	for i: int in range(580):
		player.tick(1.0 / 60)
		entered = minf(entered, walker.point.distance_to(SchoolPaths.flat(entry)))
		turned = minf(turned, walker.point.distance_to(turn))
		if walker.destination.is_empty():
			break
	player.controls.clear()
	print("EDITED avenue ", entered, " turn ", turned, " sparks ", count, " plants ", shifted)
	_expect(
		entered < 0.16 and turned < 0.16 and walker.destination.is_empty(),
		"walk around the moved bench through the gate and down the lane"
	)
	stage.camera.position = Vector3(10.03, 9.82, 36.18)
	stage.camera.look_at(Vector3(1.48, 1.52, 23.33))
	await _capture("edited_avenue")


func _pond() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var lake: MoonLake = stage.lake
	player.save.change_day(42)
	stage.sync_season()
	stage.traveller.place(Vector2(27, 40.45), 0)
	simulate(player, 1.51)
	stage.camera.position = Vector3(30.44, 1.258, 43.89)
	stage.camera.look_at(Vector3(26.75, 0.91, 40.31))
	lake.update(stage, 0)
	await _capture("edited_pond")
	var depth: float = lake.water.surface.get_shader_parameter("optical_depth")
	var wave: float = lake.water.surface.get_shader_parameter("wave_strength")
	var gain: float = lake.water.surface.get_shader_parameter("reflection_level")
	print("EDITED pond ", Vector3(depth, wave, gain), " pad ", lake.lilies.position.y)
	_expect(
		Vector3(depth, wave, gain).distance_to(Vector3(0.57, 0.21, 0.89)) < 0.001,
		"reflection, depth and waves from the inspector"
	)
	_expect(absf(lake.lilies.position.y - 0.064) < 0.002, "floating at the authored height")
	player.save.change_day(21)
	stage.sync_season()
	simulate(player, 0.47)
	var lines: float = lake.water.surface.get_shader_parameter("etching")
	_expect(absf(lines - 0.71) < 0.001 and not lake.lilies.art, "seasonal ice from the inspector")


func _lesson_room() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var path: SchoolPaths = stage.traveller.paths
	var plan: Outing = stage._homes[6].get_parent() as Outing
	var nika: Pupil = stage.pupils.find(6)
	var stop: PupilPlaces.Spot = path.pupils.walks[6].stops[1]
	var expected: Vector3 = plan.to_global(Vector3(-2.58, 0, -3.46))
	for frame: int in range(900):
		player.tick(0.08)
		game.session.tick(0.08)
		if nika.place == stop and nika.resting():
			break
	var figure: SchoolActor = stage.people[6]
	_expect(
		(
			nika.missed == 0
			and stop.at.distance_to(SchoolPaths.flat(expected)) < 0.001
			and SchoolPaths.flat(figure.global_position).distance_to(stop.at) < 0.001
		),
		"Nika walks to the edited stop"
	)
	_expect(
		absf(stop.wait - 8.5) < 0.001 and stop.line == "Видишь огонёк над аркой?",
		"pause and dialogue from the changed stop"
	)
	if not journey(player, "school/0"):
		_expect(false, "reach the edited study")
		return
	simulate(player, 0.88)
	var room: SchoolSector = stage.academy.sector("class0")
	var desk: WorldPiece = room.get_node("Furniture/Student1")
	var former: Vector3 = room.to_global(Vector3(-3.683, 0, -4.272))
	var moved: Vector3 = room.to_global(Vector3(-2.82, 0, -2.14))
	var chest: Vector3 = Vector3.UP * 0.58
	_expect(
		path.can_step(SchoolPaths.flat(former)) and not path.lens_blocked(former + chest, 0),
		"old desk no longer blocks pupil or camera"
	)
	_expect(
		(
			desk.global_position.distance_to(moved) < 0.001
			and absf(desk.rotation.y + 0.29) < 0.001
			and not path.can_step(SchoolPaths.flat(moved))
			and path.lens_blocked(moved + chest, 0)
		),
		"desk, body and camera collision moved"
	)
	var mandrake: WorldPiece = desk.get_node("Mandrake")
	_expect(
		(
			mandrake.art
			and (
				mandrake.art.global_position.distance_to(desk.to_global(Vector3(-0.681, 0.94, 0)))
				< 0.001
			)
		),
		"desk accessory follows rotation"
	)
	var tutor: Vector3 = room.to_global(Vector3(-1.72, 0, -9.4))
	var previous: Vector3 = room.to_global(Vector3(1.72, 0, -9.4))
	_expect(
		(
			stage.target == 15
			and stage.people[15].global_position.distance_to(tutor) < 0.001
			and path.can_step(SchoolPaths.flat(previous))
			and not path.can_step(SchoolPaths.flat(tutor))
		),
		"professor, reach and collision at the new post"
	)
	stage.camera.position = room.to_global(Vector3(1.97, 3.28, -0.6))
	stage.camera.look_at(room.to_global(Vector3(-1.85, 1.02, -5.3)))
	await _capture("edited_herbology")
	player.press(&"use", true)
	_expect(player.menu.activity is LessonSheet, "begin a lesson with the moved professor")


func _secret_room() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	if not journey(player, "school/13"):
		_expect(false, "walk to the relocated lock")
		return
	simulate(player, 0.71)
	var walker: Traveller = stage.traveller
	var room: WorldPiece = stage.wings.get_node("West/WestSecret")
	var latch: WorldPiece = room.get_node("Secret/Latch")
	var address: Dictionary = walker.paths.waypoints["relic2"]
	var arrival: Vector2 = SchoolPaths.flat(School.point(address))
	var entrance: Vector2 = SchoolPaths.flat(room.to_global(Vector3(7, 0, 0.18)))
	var closed: int = walker.secret_mask
	_expect(
		(
			walker.point.distance_to(entrance) < 0.19
			and arrival.distance_to(SchoolPaths.flat(room.to_global(Vector3(0, 0, -2.32)))) < 0.001
		),
		"relocated lock and relic both on the compass"
	)
	var entry: SchoolTrigger = latch.get_node("Interaction")
	_expect(
		(
			entry.contains(walker.hero.position)
			and walker.paths.route(walker.point, arrival, closed).is_empty()
		),
		"trigger overlaps the outside but the passage is closed"
	)
	_expect(
		RiddleSolver.new(player).open(latch.get_node("Riddle") as SecretRiddle),
		"icicles moved with their passage"
	)
	simulate(player, 1.4)
	player.go_to("relic", str(address.title), address)
	if not follow(player):
		_expect(false, "go through the moved passage")
		return
	_expect(
		walker.secret_mask != closed and walker.paths.route(entrance, arrival, closed).is_empty(),
		"edited passage still private to one player"
	)
	var old: Vector2 = SchoolPaths.flat(room.to_global(Vector3(-2.6, 0, 0)))
	var at: Vector2 = SchoolPaths.flat(room.to_global(Vector3(-2.6, 0, -2.32)))
	_expect(
		(
			walker.paths.can_step(old, walker.secret_mask)
			and not walker.paths.can_step(at, walker.secret_mask)
		),
		"plinth collision only at the new position"
	)
	simulate(player, 0.9)
	await _capture("edited_workshop")
	player.press(&"use", true)
	var view: Pastime = player.menu.activity as Pastime
	_expect(view and view.id == 2, "start the snowflake puzzle by the moved relic")


func _conversation_radius() -> void:
	game._replace_player(0)
	await _frames(3)
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	player.command("travel_day/21")
	var spot: MeetingSpot = stage.friends.seat
	var pier: Node3D = spot.get_parent_node_3d()
	var former: Vector3 = pier.to_global(Vector3(3.425, 0, 3.55))
	var moved: Vector3 = pier.to_global(Vector3(1.71, 0, 4.59))
	stage.traveller.place(SchoolPaths.flat(former))
	simulate(player, 0.48)
	_expect(
		(
			stage.people[10].global_position.distance_to(moved) < 0.001
			and absf(spot.radius - 1.65) < 0.001
		),
		"Emma and her stool moved with the appointment"
	)
	_expect(
		stage.reachable.has(10) and stage.target != 10 and stage.friends.invitation() == -1,
		"previous seat is visible but outside the conversation ring"
	)
	var nearby: Vector3 = spot.to_global(Vector3(0, 0, -1.56))
	stage.traveller.place(SchoolPaths.flat(nearby), spot.global_rotation.y + PI)
	simulate(player, 0.63)
	_expect(
		stage.friends.invitation() == 10 and player.hint().contains("Эмма"),
		"new quest ring gives the correct invitation"
	)
	await _capture("edited_emma")
	player.press(&"use", true)
	_expect(player.menu.has_action("friend-accept"), "start quest in the edited ring")
	player.command("close")
