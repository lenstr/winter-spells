extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = with_fox()
	var other: PlayerScreen = with_fox(1) if game.players.size() == 2 else null
	var rail: RailJourney = player.world.rail
	var walker: Traveller = player.world.traveller
	if other:
		other.command("travel_day/21")
		if not _gate(other):
			return
	if not _gate(player):
		return
	simulate(player, 1.9)
	await _capture("station" + str(game.players.size()))
	if not other:
		await _passing(player)
	player.press(&"use", true)
	simulate(player, 0.68)
	_expect(rail.door.amount > 0.97 and rail.in_station(), "slide open station doors")
	if not rail.in_station():
		return
	await _capture("station_open" + str(game.players.size()))
	player.controls.keys[&"guide"] = true
	for i: int in range(250):
		player.tick(1.0 / 60)
		if walker.floor_y >= 8:
			break
	player.controls.keys.clear()
	_expect(walker.floor_y > 7 and walker.floor_y < 10, "halfway upstairs")
	await _capture("station_steps" + str(game.players.size()))
	_expect(follow(player, 16), "climb the stair flights")
	_expect(absf(walker.floor_y - 18.75) < 0.05 and walker.room.is_empty(), "reach high platform")
	if not other:
		_expect(not rail.train.docked(), "reach after departure")
		await _capture("station_wait")
	if not await _board(player):
		return
	if other:
		await _duo(player, other)
		return
	await _capture("coach")
	for number: int in [1, 3, 2]:
		if not _sit(player, number):
			return
		await _capture("seat%d" % number)
		simulate(player, 0.52)
		_expect(
			player.menu.page == "train" and not player.menu.has_action("rail-home"),
			"choose a destination"
		)
		if number == 2:
			break
		player.command("rail-stand")
		_expect(not rail.seated() and player.world.traveller.hero.seated == 0, "stand in the aisle")
	await _capture("tickets")
	player.command("rail-0")
	simulate(player, 2.4)
	_expect(rail.coach.destination == 0 and rail.coach.motion() > 0.98, "cruise speed")
	var distance: float = rail.coach.window.distance
	await _capture("rail_trip")
	player.command("pause")
	simulate(player, 1.9)
	_expect(rail.coach.window.distance == distance, "pause the journey")
	player.command("close")
	simulate(player, 4.7)
	_expect(rail.coach.arrived and rail.town == 0 and not rail.seated(), "ordinary arrival")
	_expect(
		rail.coach.window.distance > distance + 22 and player.hint().contains("Цветогорье"),
		"landscape and announcement"
	)
	if not _alight(player, 0):
		return
	await _capture("flowers_train")
	player.command("map")
	_expect(player.menu.has_action("town/platform"), "town return route")
	_expect(journey(player, "town/platform"), "walk to return train")
	player.press(&"use", true)
	simulate(player, 0.21)
	if not _sit(player, 1):
		return
	player.press(&"use", true)
	_expect(
		player.menu.has_action("rail-1") and not player.menu.has_action("rail-0"),
		"other stops only"
	)
	player.command("rail-1")
	simulate(player, 0.4)
	player.press(&"use", true)
	_expect(rail.town == 1 and rail.coach.elapsed < 1 and rail.coach.arrived, "skip ride")
	if not _alight(player, 1):
		return
	await _capture("harbour_train")
	player.press(&"use", true)
	simulate(player, 0.15)
	if not _sit(player, 3):
		return
	player.press(&"use", true)
	player.command("rail-home")
	simulate(player, 0.55)
	player.press(&"use", true)
	_expect(rail.coach.arrived and rail.train.docked(), "train at home")
	player.press(&"use", true)
	_expect(rail.in_station() and not rail.coach.room.visible, "return to platform")
	simulate(player, 0.64)
	await _capture("station_return")
	_descend(player)
	_expect(journey(player, "to/yard", 57), "walk back to school")


func _gate(player: PlayerScreen) -> bool:
	simulate(player, 0.4)
	player.command("map")
	_expect(player.menu.has_action("rail-map"), "rail section on map")
	player.command("rail-map")
	_expect(player.menu.has_action("to/station"), "Star Bridge station")
	_expect(journey(player, "to/station", 61), "walk to station entrance")
	var open: bool = player.hint().contains("дверь станции")
	_expect(open, "station door")
	if not open:
		print("Station arrival ", player.world.traveller.point, " ", player.hint())
	return open


func _board(player: PlayerScreen) -> bool:
	var rail: RailJourney = player.world.rail
	if not rail.train.docked():
		_expect(player.hint() == "Дождаться поезда", "wait for express")
		player.press(&"use", true)
		_expect(rail.train.express, "accelerate arrival")
		for i: int in range(450):
			if rail.train.docked():
				break
			player.tick(1.0 / 60)
	_expect(rail.train.docked(), "stationary train")
	var ready: bool = player.hint() == "Войти в поезд"
	_expect(ready, "board by the lit step")
	if not ready:
		print("Queue ", player.world.traveller.point, " ", player.hint(), " ", rail.train.lead)
		return false
	if not player.save.player:
		await _capture("train_arrived" + str(game.players.size()))
	player.press(&"use", true)
	simulate(player, 0.41)
	_expect(rail.riding() and not rail.door.held_open, "inside the express")
	return rail.riding()


func _sit(player: PlayerScreen, number: int) -> bool:
	var rail: RailJourney = player.world.rail
	player.command("map")
	_expect(player.menu.has_action("coach-seat/%d" % number), "compartment on map")
	player.command("coach-seat/%d" % number)
	if player.world.traveller.destination:
		_expect(follow(player, 9), "walk to compartment")
	var label: String = player.hint()
	_expect(label.ends_with("№%d" % number), "seat prompt")
	if not label.ends_with("№%d" % number):
		print("Aisle ", player.world.traveller.point, " ", label)
		return false
	player.press(&"use", true)
	simulate(player, 0.79)
	_expect(rail.seated() and rail.coach.seat.number == number, "sit in correct compartment")
	return rail.seated()


func _alight(player: PlayerScreen, expected: int) -> bool:
	player.press(&"use", true)
	simulate(player, 0.45)
	var rail: RailJourney = player.world.rail
	_expect(rail.place == RailJourney.Place.TOWN and rail.town == expected, "alight at chosen stop")
	_expect(rail.visit.hint() == "Войти в поезд", "return boarding")
	return rail.place == RailJourney.Place.TOWN


func _descend(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var rail: RailJourney = player.world.rail
	player.controls.keys[&"guide"] = true
	for i: int in range(920):
		player.tick(1.0 / 60)
		if not rail.in_station():
			break
	player.controls.keys.clear()
	simulate(player, 1.0)
	_expect(
		rail.place == RailJourney.Place.GROUNDS and walker.paths == game.session.paths, "descend"
	)
	_expect(rail.door.amount == 0 and walker.floor_y < 0.02, "door closed behind")


func _duo(left: PlayerScreen, right: PlayerScreen) -> void:
	var first: RailJourney = left.world.rail
	var second: RailJourney = right.world.rail
	_expect(first.riding() and not second.door.held_open, "independent doors")
	right.press(&"use", true)
	simulate(right, 1.01)
	if not _sit(left, 2):
		return
	right.controls.keys[&"guide"] = true
	simulate(right, 2.05)
	right.controls.keys.clear()
	await _capture("train_duo_steps")
	_expect(follow(right, 16), "second climbs")
	if not await _board(right) or not _sit(right, 2):
		return
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	var spacing: float = left.world.traveller.hero.position.distance_to(
		right.world.traveller.hero.position
	)
	_expect(spacing > 3.5 and spacing < 3.8, "opposite sofas")
	_expect(left.world.partner.visible and right.world.partner_pet.visible, "partner and pet")
	await _capture("train_together")
	simulate(left, 0.6)
	simulate(right, 0.6)
	left.command("rail-0")
	right.command("rail-1")
	simulate(left, 2)
	simulate(right, 2)
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	_expect(
		not left.world.partner.visible and not right.world.partner.visible,
		"no phantom in another departing train"
	)
	await _capture("different_trains")
	left.press(&"use", true)
	_expect(first.coach.arrived and second.coach.motion() > 0.98, "one player skips")
	if not _alight(left, 0):
		return
	simulate(right, 5.1)
	_expect(second.coach.arrived, "other player rides to arrival")
	if not _alight(right, 1):
		return
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	_expect(not left.world.partner.visible and not right.world.partner.visible, "separate towns")
	await _capture("train_two_towns")


func _passing(player: PlayerScreen) -> void:
	var train: RailService = player.world.rail.train
	var camera: Camera3D = player.world.camera
	var saved: Transform3D = camera.transform
	for frame: int in range(2400):
		player.tick(1.0 / 60)
		if train.lead > train.bridge.stop + 6:
			break
	camera.global_position = train.bridge.to_global(Vector3(61, 27, -32))
	var focus: Vector3 = train.engine.vehicles[1].global_position
	camera.look_at(focus + Vector3.UP * 2)
	await _capture("viaduct")
	camera.transform = saved
