extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var second: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var staff: PlayerScreen = second if second else player
	if second:
		_city(staff, RailJourney.FLOWERS)
		_expect(journey(staff, "town/mill", 60), "second view at the mill")
	await _observe_road(player, second)
	if not second:
		_city(staff, RailJourney.FLOWERS)
		_expect(journey(staff, "town/mill", 60), "to the mill")
	await _watch_work(staff, 2, "mill")
	_expect(journey(staff, "town/tea", 60), "night cafe")
	await _watch_work(staff, 4, "tea")
	_expect(journey(staff, "town/wonders", 60), "night workshop")
	await _watch_work(staff, 5, "stars")
	_city(staff, RailJourney.HARBOUR)
	_expect(journey(staff, "town/promenade", 60), "harbour watch")
	await _watch_work(staff, 8, "quay")
	game.session.clock = 0
	simulate(staff, 1.3)
	var local: Neighbour = staff.world.locals.nearest
	_expect(local and not local.evening, "daytime routine restored")
	if local:
		staff.press(&"use", true)
		_expect(staff.menu.description in local.post.lines, "original reply after sleep")
		staff.command("close")


func _city(player: PlayerScreen, town: int) -> void:
	var rail: RailJourney = player.world.rail
	rail.place = RailJourney.Place.TOWN
	rail.town = town
	rail.visit.arrive(town)
	simulate(player, 0.67)


func _observe_road(player: PlayerScreen, other: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	stage.skyway.take_paths()
	var local: Neighbour
	for npc: Neighbour in stage.locals.residents:
		if npc.post.archive == "farmers" and npc.post.identity == 1:
			local = npc
			break
	if not local:
		_expect(false, "lantern keeper exists")
		return
	var plan: Outing = local.post.get_parent().get_parent() as Outing
	var end: WalkStop
	for stop: WalkStop in plan.stops(false):
		if stop.evening:
			end = stop
	if not end:
		_expect(false, "marked lantern stop")
		return
	var goal: Vector2 = SchoolPaths.flat(end.global_position)
	var road: CountryRoad = stage.skyway.paths.road
	var look: Vector2 = SchoolPaths.flat(road.at(goal.x + 6))
	game.session.clock = plan.curfew - 4
	walker.place(look, atan2(look.x - goal.x, look.y - goal.y))
	simulate(player, 0.38)
	if not local.walk:
		_expect(false, "approach the lamps")
		return
	var traveller: Stroll = local.walk
	var first: String = traveller.line()
	var far: float = 0
	var last: Vector2 = traveller.point
	var changed: bool = false
	for i: int in range(1450):
		game.session.clock = minf(School.DAY, game.session.clock + 1.0 / 30)
		player.tick(1.0 / 30)
		if other:
			other.tick(1.0 / 30)
		far = maxf(far, traveller.point.distance_to(last))
		last = traveller.point
		if i == 45:
			_expect(not traveller.at_night, "day before curfew")
		if traveller.at_night and not changed:
			changed = true
			_expect(
				absf(game.session.clock - plan.curfew) < 0.04, "departure time from the inspector"
			)
		if traveller.on_duty():
			break
	print(
		"CURFEW ", plan.name, " first ", first, " arrived ", traveller.point, " largest step ", far
	)
	_expect(
		(
			changed
			and traveller.on_duty()
			and traveller.point.distance_to(goal) < 0.03
			and far < 0.043
		),
		"walk to evening duty"
	)
	game.session.clock = School.DAY
	simulate(player, 2.1)
	_expect(
		local.actor.gesture == end.evening_gesture and traveller.line() == end.evening_line,
		"evening work and story"
	)
	if other:
		simulate(other, 0.51)
		_expect(
			other.world.locals.nearest and other.world.locals.nearest.evening,
			"shared dusk on two routes"
		)
	await _capture("duty")
	look = SchoolPaths.flat(road.at(goal.x + 1.85))
	walker.place(look, atan2(look.x - goal.x, look.y - goal.y))
	simulate(player, 0.61)
	_expect(stage.locals.nearest == local, "speak at the new stop")
	if stage.locals.nearest == local:
		player.press(&"use", true)
		simulate(player, 0.78)
		_expect(player.menu.description == end.evening_line, "lantern keeper after sundown")
		await _capture("lamp_keeper")
		player.command("local-next")
		_expect(player.menu.description == plan.reply, "preserve the follow-up")
		player.command("close")
		simulate(player, 0.54)
	game.session.clock = 0
	walker.place(SchoolPaths.flat(road.at(goal.x + 8)), PI / 2)
	simulate(player, 3.8)
	_expect(
		traveller.point.distance_to(goal) > 1.9 and not traveller.on_duty(),
		"return to road at dawn"
	)
	game.session.clock = School.DAY


func _watch_work(player: PlayerScreen, id: int, where: String) -> void:
	var stage: Stage = player.world
	simulate(player, 0.61)
	var local: Neighbour = stage.locals.nearest
	if not local or local.post.identity != id:
		_expect(false, "meet at " + where)
		return
	var post: ResidentPost = local.post
	var target: Vector3 = post.focus_point()
	_expect(
		target.is_finite() and local.evening and local.actor.gesture == post.evening_gesture,
		"job " + where
	)
	_expect(local.actor.target.is_finite(), "watch the visitor " + where)
	player.press(&"use", true)
	simulate(player, 0.79)
	_expect(player.menu.description == post.evening_line, "night reply " + where)
	await _capture("evening_" + where)
	player.command("local-next")
	_expect(player.menu.description in post.lines, "keep day lines " + where)
	player.command("close")
	simulate(player, 0.43)
	if id == 4:
		return
	var walker: Traveller = stage.traveller
	var old: Vector2 = walker.point
	var angle: float = walker.yaw
	for i: int in range(12):
		var spot: Vector2 = (
			SchoolPaths.flat(post.global_position) + Vector2.from_angle(i * PI / 6) * 5.7
		)
		if walker.paths.can_step(spot):
			walker.place(spot, angle)
			simulate(player, 1.08)
			_expect(local.actor.target.is_equal_approx(target), "look back at the task " + where)
			walker.place(old, angle)
			simulate(player, 0.47)
			return
	_expect(false, "view of work from a distance " + where)
