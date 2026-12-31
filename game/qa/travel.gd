extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = with_fox()
	if game.players.size() > 1:
		await _partners(player, with_fox(1))
		return
	await _hike(player)
	await _flight(player, -1, "homecoming")
	await _flight(player, 0, "overland")
	await _flight(player, 1, "portflight")
	await _intercept(player)


func _choose(player: PlayerScreen, stop: int, air: bool) -> void:
	player.command("map")
	var tab: String = "sky-map" if air else "walk-map"
	_expect(player.menu.has_action(tab), "open " + tab)
	player.command(tab)
	var key: String = ("fly/" if air else "walk/") + str(stop)
	_expect(player.menu.has_action(key), "choose " + key)
	player.command(key)


func _hike(player: PlayerScreen) -> void:
	_choose(player, 1, false)
	var walker: Traveller = player.world.traveller
	_expect(walker.destination == "walk_1" and walker.route.size() > 720, "compass to harbour")
	if not walker.destination:
		return
	var before: Vector2 = walker.point
	simulate(player, 0.35)
	_expect(before.distance_to(walker.point) < 0.02, "wait for guide button")
	var routes: PackedFloat32Array = [
		65, 89, 140, 231, 300, 434, 603, 884, 1118, 1176, 1202, 1256, 1530, 1723, 1768
	]
	var seen: int = 0
	var road: CountryRoad = player.world.skyway.paths.road
	var bridges: Dictionary[CountryRoad.Span,bool] = {}
	var on_road: float = 0
	var in_town: float = 0
	var wrong_speed: int = 0
	var step: float = 0.08
	var largest_height: float = 0
	var last_height: float = walker.floor_y
	var pet_gap: float = 0
	var still: int = 0
	var crossed: Array[int] = []
	player.controls.keys[&"guide"] = true
	for i: int in range(5100):
		var leaving: int = road.region(before)
		player.tick(step)
		var gap: float = walker.point.distance_to(before)
		var speed: float = gap / step
		if leaving == 1 or leaving == 3:
			on_road = maxf(on_road, speed)
			if speed > 11.01:
				wrong_speed += 1
		else:
			in_town = maxf(in_town, speed)
			if speed > 8.51:
				wrong_speed += 1
		largest_height = maxf(largest_height, absf(last_height - walker.floor_y))
		if walker.pet.position.distance_to(walker.hero.position) > maxf(4, pet_gap):
			print("FOLLOWER ", walker.pet.position, " -> ", walker.hero.position)
		pet_gap = maxf(pet_gap, walker.pet.position.distance_to(walker.hero.position))
		last_height = walker.floor_y
		var part: int = road.region(walker.point)
		if crossed.is_empty() or crossed[-1] != part:
			crossed.append(part)
		if walker.location == "Мост через реку":
			var deck: CountryRoad.Span = road.span_at(walker.point.x)
			if (
				deck
				and deck.bridge
				and absf(walker.point.y - deck.sample(walker.point.x).z) < deck.width
			):
				bridges[deck] = true
		if seen < routes.size() and walker.point.x > routes[seen]:
			if seen == 3:
				var patch: CountryTerrain.Patch = player.world.skyway.paths.terrain.patch_at(
					walker.point
				)
				_expect(
					patch and patch.parcel.grove and patch.parcel.grove.tree_count > 0,
					"visible orchard with trunks"
				)
				if not OS.has_feature("editor") and patch and patch.parcel.grove:
					_expect(patch.parcel.grove.cached, "packed seasonal canopy")
			await _capture("walk" + str(roundi(routes[seen])))
			seen += 1
		if not walker.destination:
			break
		still = still + 1 if gap < 0.0001 else 0
		if still > 60:
			print("HIKER STUCK ", walker.point, " path ", walker.route.slice(0, 4))
			break
		before = walker.point
	player.controls.keys.clear()
	print(
		"HIKE regions ",
		crossed,
		" end ",
		walker.point,
		" m/s road ",
		on_road,
		" campus ",
		in_town,
		" overspeed ",
		wrong_speed,
		" distinct bridges ",
		bridges.size(),
		" rise ",
		largest_height,
		" pet ",
		pet_gap
	)
	_expect(crossed == [0, 1, 2, 3, 4], "cross the four gates in order")
	_expect(bridges.size() == 7 and seen == routes.size(), "cross all seven bridges")
	_expect(
		on_road >= 10.99 and in_town >= 8.49 and wrong_speed == 0,
		"original walking speeds across four gates"
	)
	_expect(
		walker.point.distance_to(walker.goal) < 0.4 and not walker.destination,
		"walk from castle to harbour"
	)
	_expect(
		wrong_speed == 0 and largest_height < 0.32 and pet_gap < 4,
		"continuous travel and companion"
	)
	simulate(player, 0.48)
	await _capture("hike_end")


func _flight(player: PlayerScreen, stop: int, label: String) -> void:
	_choose(player, stop, true)
	var pilot: Pilot = player.world.flight
	var walker: Traveller = pilot.walker
	_expect(pilot.active and pilot.voyage == stop, "start flight " + label)
	if not pilot.active:
		return
	var distance: float = walker.point.distance_to(pilot.landing)
	var destination: Vector2 = pilot.landing
	var peak: float = 0
	var time: float = 0
	var shots: int = 0
	var previous: Vector3 = pilot.at
	var gap: float = 0
	for i: int in range(1700):
		player.tick(0.05)
		time += 0.05
		peak = maxf(peak, pilot.at.y)
		gap = maxf(gap, previous.distance_to(pilot.at))
		previous = pilot.at
		var fraction: float = 1 - walker.point.distance_to(destination) / distance
		if fraction > 0.14 + shots * 0.26 and shots < 4:
			shots += 1
			await _capture(label + str(shots))
		if not pilot.active:
			break
	simulate(player, 0.82)
	print("FLIGHT ", label, " at ", walker.point, " alt ", peak, " seconds ", time, " step ", gap)
	_expect(
		not pilot.active and pilot.voyage == -2 and destination.distance_to(walker.point) < 3.8,
		"touchdown " + label
	)
	_expect(peak > 53 and gap < 3.23, "cruise and smooth descent")
	_expect(walker.paths.can_step(walker.point) and walker.pet.visible, "safe arrival")
	await _capture(label + "_end")


func _intercept(player: PlayerScreen) -> void:
	var rider: Pilot = player.world.flight
	_choose(player, -1, true)
	simulate(player, 4.2)
	_expect(rider.hint() == "Взять управление", "airborne context button")
	player.press(&"use", true)
	_expect(
		rider.active and rider.voyage == -2 and not rider.landing.is_finite(),
		"button takes control"
	)
	_choose(player, -1, true)
	simulate(player, 1.9)
	player.controls.keys[&"up"] = true
	simulate(player, 0.2)
	player.controls.keys.clear()
	_expect(rider.active and rider.voyage == -2 and not rider.landing.is_finite(), "take the reins")
	if not rider.active:
		return
	var before: Vector2 = rider.walker.point
	player.press(&"use", true)
	print("CLEARING ", before, " to ", rider.landing)
	_expect(
		rider.landing.is_finite() and rider.landing.distance_to(before) < 120,
		"pick a field to land"
	)
	simulate(player, 12)
	_expect(
		not rider.active and player.world.rail.place == RailJourney.Place.ROAD,
		"walk in the open fields"
	)
	await _capture("intercept")
	_choose(player, 0, false)
	_expect(rider.walker.destination and not rider.walker.route.is_empty(), "return from the field")


func _partners(left: PlayerScreen, right: PlayerScreen) -> void:
	right.command("travel_day/21")
	_choose(left, 1, true)
	_choose(right, 0, false)
	right.controls.keys[&"guide"] = true
	var prepared: int = 0
	var exposed: bool = false
	var first_band: bool = false
	for i: int in range(850):
		left.tick(0.05)
		right.tick(0.05)
		left.world.refresh_partner(right.world)
		right.world.refresh_partner(left.world)
		var queue: SceneryQueue = left.world.rail.visit.pending
		if queue and queue.ready():
			prepared |= 1 << queue.destination
			exposed = exposed or queue.street.is_visible_in_tree()
		var valley: Campus = left.world.skyway.landscape
		if valley and not valley.visible and left.world.traveller.point.x < Skyway.WARM_X:
			first_band = first_band or valley.sector("cliff0").cursor > 0
		if i in [125, 251, 487, 759]:
			await _capture("crossing" + str(i))
	right.controls.keys.clear()
	_expect(first_band, "first fields staged during ascent")
	_expect(prepared == 3 and not exposed, "two hidden towns ready ahead of the travelling camera")
	_expect(not left.world.flight.active and left.world.rail.town == 1, "left arrives by air")
	_expect(
		(
			right.world.rail.place == RailJourney.Place.ROAD
			and right.world.traveller.destination == "walk_0"
		),
		"right continues on foot"
	)
	_expect(not right.world.partner.visible, "no partner across a mountain")
	await _capture("arrival_pair")
