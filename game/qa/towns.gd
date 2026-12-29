extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() == 2:
		await _duo(player, pupil(1))
		return
	await _neighbours(player)
	_city(player, RailJourney.FLOWERS)
	var visit: TownVisit = player.world.rail.visit
	_expect(
		visit.street.doors.size() == 2 and visit.street.posts.size() == 6,
		"six residents and two shops"
	)
	await _stop(player, "fountain", 0)
	await _shop(player, "tea", 4)
	await _shop(player, "wonders", 5)
	await _stop(player, "market", 1)
	await _stop(player, "garden", 3)
	var wings: int = 0
	for flock: Butterflies in visit.butterflies:
		wings += flock.flock.multimesh.instance_count
	_expect(wings == 76, "38 butterflies")
	await _stop(player, "mill", 2)
	await _stop(player, "lanterns")
	await _stop(player, "balloons")
	await _tour(player, false)
	await _stop(player, "platform")
	_city(player, RailJourney.HARBOUR)
	_expect(visit.street.posts.size() == 3, "three seafront residents")
	await _stop(player, "moon")
	await _stop(player, "shells", 6)
	await _stop(player, "coral", 7)
	await _stop(player, "promenade", 8)
	await _stop(player, "beacon")
	_expect(visit.sea and visit.sea.water, "harbour tide")
	var mirror: PlanarReflection = player.world.reflections
	if PhoneGraphics.enabled and player.save.economy:
		_expect(
			not mirror.view or mirror.view.render_target_update_mode == SubViewport.UPDATE_DISABLED,
			"mobile exterior uses a single view"
		)
	else:
		_expect(mirror.view != null, "separate harbour reflection")
	_mirror(visit.sea, player.world.camera, mirror)
	await _stop(player, "pier")
	await _tour(player, true)
	await _stop(player, "platform")


func _mirror(sea: Tide, camera: Camera3D, mirror: PlanarReflection) -> void:
	var original: Transform3D = camera.global_transform
	var shore: Vector3 = sea.to_global(Vector3(0, -0.5, 0))
	camera.global_position = shore + Vector3(0, 2, 7)
	camera.look_at(sea.global_position)
	_expect(
		is_equal_approx(sea.mirror_gain(camera), sea.reflection), "full reflection by the harbour"
	)
	# Check the full reflection even when the walk uses the mobile preset.
	mirror.draw_view(camera, sea, sea.mirror_gain(camera), false, true)
	_expect(
		mirror.view and mirror.view.render_target_update_mode == SubViewport.UPDATE_ALWAYS,
		"high quality renders the sea reflection"
	)
	mirror.invalidate()
	camera.rotate_object_local(Vector3.UP, PI)
	_expect(sea.mirror_gain(camera) == 0.0, "no sea behind the lens")
	camera.global_position = shore + Vector3(0, 26, sea.reflection_distance)
	camera.look_at(sea.global_position)
	_expect(sea.mirror_gain(camera) == 0.0, "distant water merges with the horizon")
	camera.global_position = shore + Vector3(0, sea.reflection_height + 0.5, 0)
	camera.look_at(sea.global_position)
	_expect(sea.mirror_gain(camera) == 0.0, "sky glints in flight above the harbour")
	camera.global_transform = original


func _city(player: PlayerScreen, number: int) -> void:
	var rail: RailJourney = player.world.rail
	rail.place = RailJourney.Place.TOWN
	rail.town = number
	rail.visit.arrive(number)
	simulate(player, 0.64)
	_expect(rail.visit.hint() == "Войти в поезд", "station in " + rail.stop_name())


func _stop(player: PlayerScreen, key: String, person: int = -1) -> void:
	player.command("map")
	_expect(player.menu.has_action("town/" + key), "map of " + key)
	var success: bool = journey(player, "town/" + key, 60)
	_expect(success, "reachable " + key)
	simulate(player, 0.83)
	if not success:
		print(
			"TOWN ",
			key,
			" ",
			player.world.traveller.point,
			" route ",
			player.world.traveller.route.slice(0, 4)
		)
		return
	if key != "platform":
		await _capture("town_" + key)
	if person >= 0:
		await _talk(player, person)


func _talk(player: PlayerScreen, id: int) -> void:
	var people: Neighbourhood = player.world.locals
	if not people.nearest:
		print("Missing invitation ", id, " ", player.world.traveller.point, " ", player.hint())
		_expect(false, "resident " + str(id))
		return
	var npc: Neighbour = people.nearest
	_expect(npc.post.identity == id, "meet " + npc.post.full_name)
	player.press(&"use", true)
	simulate(player, 0.76)
	_expect(
		player.world.in_dialogue() and player.menu.page == "local", "portrait " + npc.post.full_name
	)
	if player.menu.page != "local":
		return
	var mouth: int = npc.actor.rig.find_bone("mouth")
	_expect(mouth >= 0, "mouth joint")
	if mouth >= 0:
		var before: Vector3 = npc.actor.rig.get_bone_pose_position(mouth)
		simulate(player, 0.072)
		var frame: Vector3 = npc.actor.rig.get_bone_pose_position(mouth)
		_expect(before.distance_to(frame) > 0.001, "speaking movement for " + npc.post.full_name)
	var seen: Array[String] = []
	for i: int in range(3):
		seen.append(player.menu.description)
		_expect(
			not player.menu.description.is_empty() and player.menu.description == npc.post.lines[i],
			"dialogue line"
		)
		player.command("local-next")
		simulate(player, 0.38)
	_expect(player.menu.description == seen[0], "cyclic conversation")
	await _capture("neighbour%d" % id)
	player.command("close")
	simulate(player, 0.52)
	_expect(not player.world.in_dialogue() and npc.actor.speech < 0, "release portrait")


func _neighbours(player: PlayerScreen) -> void:
	for origin: ResidentPost in player.world.valley.posts:
		var at: Vector2 = SchoolPaths.flat(origin.global_position)
		var offset: Vector2 = Vector2.UP.rotated(-origin.rotation.y) * 1.98
		var goal: Vector2 = player.world.context.paths.nearest(at + offset, 3)
		player.world.traveller.place(goal, origin.rotation.y + PI)
		simulate(player, 0.54)
		await _talk(player, origin.identity)


func _shop(player: PlayerScreen, key: String, person: int) -> void:
	var street: Campus = player.world.rail.visit.street
	var shop: SchoolDoor
	for door: SchoolDoor in street.doors:
		if door.model.begins_with("tea" if key == "tea" else "wonder"):
			shop = door
	_expect(shop and shop.amount == 0, "closed " + key)
	await _stop(player, key, person)
	_expect(shop and shop.amount > 0.95, "open " + key)
	var seller: ResidentPost
	for origin: ResidentPost in street.posts:
		if origin.identity == person:
			seller = origin
	if seller:
		_expect(
			not seller.can_serve(shop.to_global(Vector3(0, 0, 1.1))), "no service through a wall"
		)
		_expect(seller.can_serve(player.world.traveller.hero.position), "service inside")
	var exit: bool = journey(player, "town/fountain")
	_expect(exit and shop and shop.amount < 0.05, "closed after leaving " + key)


func _duo(left: PlayerScreen, right: PlayerScreen) -> void:
	right.save.change_day(24)
	right.world.sync_season()
	_city(left, RailJourney.FLOWERS)
	_city(right, RailJourney.HARBOUR)
	_expect(journey(left, "town/tea"), "tea in left view")
	_expect(journey(right, "town/shells"), "crafts in right view")
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	simulate(left, 1)
	simulate(right, 1)
	await _capture("shops_pair")
	left.press(&"use", true)
	right.press(&"use", true)
	simulate(left, 0.8)
	simulate(right, 0.8)
	_expect(
		(
			left.world.in_dialogue()
			and right.world.in_dialogue()
			and left.menu.title != right.menu.title
		),
		"two local conversations"
	)
	await _capture("speakers_pair")
	left.command("close")
	right.command("local-next")
	simulate(left, 0.51)
	simulate(right, 0.71)
	_expect(not left.world.in_dialogue() and right.world.in_dialogue(), "independent lines")
	right.command("close")
	_expect(journey(left, "town/lanterns"), "leave the shop")
	_expect(journey(right, "town/pier"), "pier in winter")
	await _capture("towns_pair")
	_expect(journey(left, "town/balloons"), "basket in autumn")
	left.press(&"use", true)
	right.press(&"use", true)
	simulate(left, 6.6)
	simulate(right, 6.6)
	var ship: TownTrip = right.world.rail.visit.trip
	var basket: TownTrip = left.world.rail.visit.trip
	_expect(basket and basket.active and ship and ship.active, "two excursions")
	if basket and ship:
		_expect(ship.route.travelled != basket.route.travelled, "independent courses")
		await _capture("tours_pair")
		left.press(&"use", true)
		simulate(right, 6.3)
		_expect(ship.active and not basket.active, "leave just the balloon")
		right.press(&"use", true)
		_expect(not ship.active, "back to the pier")


func _tour(player: PlayerScreen, cruise: bool) -> void:
	var visit: TownVisit = player.world.rail.visit
	var trip: TownTrip = visit.trip
	var walker: Traveller = player.world.traveller
	if not trip or trip.hint().is_empty():
		_expect(false, "boarding invitation")
		return
	var route: TourRoute = trip.route
	var name_now: String = "cruise" if cruise else "balloon"
	_expect(route.hero and route.pet and route.length > 100, "editable " + name_now)
	var at: Vector2 = walker.point
	player.press(&"use", true)
	_expect(trip.active and trip.hint() == route.leave_text, "board " + name_now)
	simulate(player, 0.87)
	await _capture(name_now + "_start")
	player.command("pause")
	var paused: float = trip.elapsed
	simulate(player, 0.45)
	_expect(player.menu.visible and is_equal_approx(paused, trip.elapsed), "tour pauses")
	player.command("close")
	player.command("map")
	_expect(not player.menu.visible and trip.active, "protect route while aboard")
	var top: float = 0
	var seen: Dictionary[DolphinJump,bool] = {}
	var captured: int = 0
	var last: float = 0
	var reversal: bool = false
	var peak_step: float = 0
	var last_point: Vector3 = walker.hero.position
	var wake: bool = false
	for i: int in range(780):
		player.tick(1.0 / 30)
		if not trip.active:
			break
		peak_step = maxf(peak_step, walker.hero.position.distance_to(last_point))
		last_point = walker.hero.position
		top = maxf(top, walker.hero.position.y)
		reversal = reversal or route.travelled < last
		last = route.travelled
		if cruise and trip.wake:
			wake = wake or trip.wake.mist.count > 160
			for dolphin: Dolphin in trip.wake.swimmers:
				if dolphin.jump and dolphin.body.global_position.y > 0:
					seen[dolphin.jump] = true
		var shot: bool = false
		if cruise:
			shot = (
				(captured == 0 and route.travelled > 35)
				or (captured == 1 and route.travelled > 74)
				or (captured == 2 and route.travelled > 97)
				or (captured == 3 and route.travelled > 144)
			)
		else:
			shot = (
				(captured == 0 and trip.elapsed > 5)
				or (captured == 1 and trip.elapsed > 10)
				or (captured == 2 and trip.elapsed > 15)
			)
		if shot:
			captured += 1
			_expect(
				(
					walker.hero.position.distance_to(route.hero.global_position) < 0.02
					and walker.pet.position.distance_to(route.pet.global_position) < 0.02
				),
				"passengers follow " + name_now
			)
			await _capture(name_now + str(captured))
	print("TRIP ", name_now, " top ", top, " peak step ", peak_step, " length ", route.length)
	_expect(not reversal and peak_step < 0.92, "smooth travel")
	_expect(not trip.active and at.distance_to(walker.point) < 0.4, "return after " + name_now)
	if cruise:
		_expect(wake and seen.size() == 10, "separate wakes and ten dolphin leaps")
	else:
		_expect(top > 23, "panorama over the city")
	player.press(&"use", true)
	simulate(player, 2.1)
	_expect(trip.active, "repeat " + name_now)
	player.press(&"use", true)
	_expect(not trip.active and walker.point.distance_to(at) < 0.4, "early return")
