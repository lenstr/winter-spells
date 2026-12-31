extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var page: SchoolMenu = player.menu
	if "--bakery-route" in OS.get_cmdline_user_args():
		await _bakery_route(player, other)
		return
	if other:
		other.press(&"map", true)
		other.command("atlas/castle")
		other.command("atlas/wings")
	player.press(&"map", true)
	await _sheet(player, "valley", 18)
	if other:
		_expect(
			(
				other.menu.activity is WorldAtlas
				and (other.menu.activity as WorldAtlas).section == "wings"
			),
			"second page stays independent"
		)
		other.command("close")
	_expect(page.focused == "to/yard", "first focus at yard")
	for target: String in ["stars", "yard", "bells"]:
		var direction: StringName = &"right" if target == "stars" else &"left"
		player.press(direction, true)
		var focus: String = "to/" + target
		_expect(page.focused == focus, "direction " + String(direction) + " selects " + focus)
	_expect(page.focused == "to/bells", "cross courtyard with arrows")
	page.focus_action("to/hall")
	player.press(&"up", true)
	_expect(page.focused == "atlas/castle", "top of map to castle tab")
	player.press(&"down", true)
	_expect(page.focused == "to/hall", "return to Great Hall")
	player.press(&"up", true)
	player.press(&"right", true)
	player.press(&"use", true)
	await _sheet(player, "rail", 3)
	player.press(&"down", true)
	_expect(page.focused == "to/station", "station from railway tab")
	player.press(&"down", true)
	_expect(page.focused == "rail-route/0", "flower route from station")
	player.press(&"up", true)
	player.press(&"up", true)
	player.press(&"left", true)
	player.press(&"use", true)
	await _sheet(player, "castle", 8)
	await _tap(player, "atlas/wings")
	await _sheet(player, "wings", 10)
	await _tap(player, "atlas/castle")
	await _tap(player, "atlas/upper")
	await _sheet(player, "upper", 4)
	await _tap(player, "sky-map")
	await _sheet(player, "sky", 3)
	await _tap(player, "walk-map")
	await _sheet(player, "walk", 3)
	await _tap(player, "atlas/castle")
	await _tap(player, "schedule")
	_expect(page.page == "schedule" and page.has_action("school/3"), "timetable from castle")
	player.press(&"map", true)
	await _frames(2)
	await _tap(player, "rail-map")
	await _tap(player, "rail-route/1")
	_expect(
		player.world.traveller.destination == "station", "railway sends a walker to the station"
	)
	await _guidance(player)
	await _campus(player)
	await _visit(player, 0, "flowers", 9)
	await _visit(player, 1, "harbour", 7)


## The same command as the last paw print and the quest notebook.
func _bakery_route(player: PlayerScreen, other: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var trail: RouteHud = player.ui.route_hud
	player.ui.touch_mode = PhoneGraphics.enabled
	player.save.friendship = "bakery"
	player.world.friends.refresh()
	player.command("friend-guide")
	simulate(player, 0.25)
	_expect(walker.destination == "school/12" and not walker.route.is_empty(), "Sonya's route")
	if walker.route.is_empty():
		return
	var initial: Vector2 = walker.point
	var turn: Vector2 = walker.route[0] - walker.point
	var yaw: float = atan2(-turn.x, -turn.y)
	walker.yaw = yaw + PI
	walker.follow(0)
	player.ui.queue_redraw()
	await _capture("bakery_turn")
	_expect(trail.edge.is_finite(), "turn around when the route starts behind the camera")
	walker.yaw = yaw
	walker.follow(0)
	player.ui.queue_redraw()
	await _capture("bakery_footsteps")
	_expect(not trail.marks.is_empty(), "floor arrows before holding guide")
	_expect(player.ui.hits.has("guide") and player.ui.hits.has("cancel_route"), "compass buttons")
	_expect(walker.point.is_equal_approx(initial), "the trail never moves the pupil")
	if other:
		var second: RouteHud = other.ui.route_hud
		_expect(second.marks.is_empty() and not second.edge.is_finite(), "separate routes")
	player.controls.keys[&"up"] = true
	simulate(player, 0.23)
	player.controls.keys.clear()
	await _capture("bakery_walk")
	_expect(not trail.marks.is_empty() or trail.edge.is_finite(), "manual directions")
	player.controls.keys[&"guide"] = true
	var climbing: bool = false
	var seen: int = 0
	for step: int in range(1400):
		simulate(player, 0.1)
		if not walker.destination:
			break
		var tile: SceneLayout.Shape = walker.paths.surface(walker.point, walker.secret_mask)
		if not climbing and tile and tile.treads:
			climbing = true
			await _capture("bakery_steps")
		elif step % 8 == 0:
			await _frames(1)
		else:
			continue
		seen += 1
		_expect(not trail.marks.is_empty() or trail.edge.is_finite(), "route at " + str(walker.point))
	player.controls.keys.clear()
	simulate(player, 0.6)
	await _capture("bakery_finish")
	_expect(seen > 1 and player.world.friends.bakery.inside(), "reach the baker")
	_expect(trail.marks.is_empty() and not trail.edge.is_finite(), "arriving clears arrows")


func _guidance(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var initial: Vector2 = walker.point
	simulate(player, 0.42)
	_expect(initial.distance_to(walker.point) < 0.02, "a selected route waits")
	await _capture("compass")
	var at: Vector2 = player.ui.guide_area.get_center()
	player.pointer_down(9, at, true)
	simulate(player, 1.3)
	player.pointer_up(9, at)
	simulate(player, 0.47)
	var paused: Vector2 = walker.point
	_expect(initial.distance_to(walker.point) > 5, "hold to follow")
	simulate(player, 0.61)
	_expect(
		paused.distance_to(walker.point) < 0.03 and walker.destination == "station",
		"release without losing the route"
	)
	await _frames(2)
	if player.ui.hits.has("cancel_route"):
		var close: Vector2 = player.ui.hits.cancel_route.get_center()
		player.pointer_down(11, close, true)
		player.pointer_up(11, close)
	_expect(not walker.destination and walker.route.is_empty(), "cancel at arrow")
	simulate(player, 0.2)
	await _frames(2)
	_expect(player.ui.route_hud.marks.is_empty() and not player.ui.route_hud.edge.is_finite(), "no arrows after cancellation")


func _campus(player: PlayerScreen) -> void:
	player.press(&"map", true)
	await _frames(2)
	await _tap(player, "atlas/castle")
	await _tap(player, "atlas/wings")
	await _tap(player, "school/5")
	_expect(follow(player, 40), "walk from the map to the owl post")
	player.press(&"map", true)
	await _frames(2)
	var map: WorldAtlas = player.menu.activity as WorldAtlas
	_expect(
		map and map.section == "wings" and map.here == "school/5",
		"local wing opens on the correct floor"
	)
	await _capture("you_are_here")
	player.press(&"pause", true)
	_expect(journey(player, "to/yard", 40), "return to courtyard")
	player.save.seals.assign(["hall", "bells"])
	player.save.beacons.assign([1])
	player.save.medals.assign(["brew"])
	player.command("travel_day/28")
	player.press(&"map", true)
	await _frames(2)
	map = player.menu.activity as WorldAtlas
	var done: int = 0
	var ice: bool = false
	for stop: SchoolMenu.Option in map.stops:
		if stop.completed:
			done += 1
		if stop.key == "to/lake":
			ice = stop.symbol == "snow"
	_expect(done == 4 and ice, "two seals, a beacon, brewing and a frozen lake")
	await _capture("winter_ledger")
	player.command("close")


func _visit(player: PlayerScreen, town: int, region: String, count: int) -> void:
	var rail: RailJourney = player.world.rail
	rail.place = RailJourney.Place.TOWN
	rail.town = town
	rail.visit.arrive(town)
	simulate(player, 0.57)
	player.press(&"map", true)
	await _sheet(player, "town", count, region)
	await _tap(player, "rail-map")
	await _tap(player, "rail-route/" + str(town))
	var chart: WorldAtlas = player.menu.activity as WorldAtlas
	_expect(chart and chart.section == "town", "current rail stop opens its local map")
	await _tap(player, "town/moon" if town else "town/fountain")
	_expect(follow(player, 22), "arrive in the square")
	player.press(&"map", true)
	await _frames(2)
	await _tap(player, "rail-map")
	await _tap(player, "to/station")
	_expect(player.world.traveller.destination == "platform", "local route to platform")
	_expect(follow(player, 22), "back to the train")


func _sheet(player: PlayerScreen, id: String, count: int, label: String = "") -> void:
	var page: SchoolMenu = player.menu
	await _capture("atlas_" + (label if label else id))
	var chart: WorldAtlas = page.activity as WorldAtlas
	_expect(chart and chart.section == id, "map " + id)
	if not chart:
		return
	_expect(chart.stops.size() == count, "all %d stops on %s" % [count, id])
	var ok: bool = true
	for button: SchoolMenu.Option in page.entries:
		var box: Rect2 = page.hits.get(button.key, Rect2())
		if (
			not box.has_area()
			or page.action_at(box.get_center()) != button.key
			or not Rect2(Vector2.ZERO, page.size).encloses(box)
		):
			ok = false
			print(
				"Not clickable ",
				id,
				" ",
				button.key,
				" ",
				box,
				" got ",
				page.action_at(box.get_center())
			)
	_expect(ok, "visible and tappable " + id)
	for i: int in range(page.hits.size()):
		page.focus_next(1)
		_expect_focus(page)


func _expect_focus(page: SchoolMenu) -> void:
	if not page.hits.has(page.focused):
		_expect(false, "focus order " + page.focused)


func _tap(player: PlayerScreen, key: String) -> void:
	var page: SchoolMenu = player.menu
	if not page.hits.has(key):
		_expect(false, "no control " + key)
		return
	var point: Vector2 = page.hits[key].get_center()
	player.pointer_down(4, point, true)
	player.pointer_up(4, point)
	await _frames(2)
