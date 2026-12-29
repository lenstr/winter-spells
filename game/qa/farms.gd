extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	player.world.skyway.take_paths()
	if game.players.size() == 2:
		await _split(player, pupil(1))
		return
	if "--river-bank" in OS.get_cmdline_user_args():
		player.command("travel_day/21")
		var way: Skyway = player.world.skyway
		way.come_ashore()
		simulate(player, 0.9)
		var hero: Traveller = player.world.traveller
		_expect(hero.highroad and way.paths.can_step(hero.point), "dry river bank")
		_expect(not TrailApproach.find(hero.point, way.paths.road, way.paths).is_empty(), "path to road")
		await _capture("farm_shore")
		_expect(way.hike(Skyway.START), "directions back to school")
		return
	var route: Skyway = player.world.skyway
	var met: int = 0
	for person: Neighbour in player.world.locals.residents:
		if person.post.archive != "farmers" or not route.landscape.is_ancestor_of(person.post):
			continue
		if not _near(player, person):
			_expect(false, "meet " + person.post.full_name)
			continue
		met += 1
		await _chat(player, person)
	_expect(met == 21, "passers on both long roads")
	for i: int in range(9):
		var yard: SchoolSector = route.landscape.sector("farm" + str(i))
		await _look(player, yard, i)
	await _broom(player)


func _place(player: PlayerScreen, at: Vector2, angle: float) -> void:
	var stage: Stage = player.world
	stage.skyway.take_paths()
	stage.traveller.place(at, angle)
	simulate(player, 0.28)


func _near(player: PlayerScreen, person: Neighbour) -> bool:
	var paths: CountryPaths = player.world.skyway.paths
	var origin: Vector2 = SchoolPaths.flat(person.post.global_position)
	_place(player, origin, -PI / 2)
	if not person.walk:
		return false
	for i: int in range(8):
		var anchor: Vector2 = person.walk.point
		var point: Vector2 = anchor + Vector2.from_angle(i * PI * 0.25) * 2.1
		if (
			paths.clear_segment(anchor, point)
			and absf(paths.height(anchor) - paths.height(point)) < 0.7
		):
			_place(player, point, atan2(point.x - anchor.x, point.y - anchor.y))
			if player.world.locals.nearest == person:
				return true
	return false


func _chat(player: PlayerScreen, person: Neighbour) -> void:
	var walker: Traveller = player.world.traveller
	var id: int = person.post.identity
	var line: String = person.walk.line()
	var destination: Vector2 = SchoolPaths.flat(
		player.world.skyway.paths.road.at(walker.point.x + 2)
	)
	walker.guide("walk_1", "Лунная Гавань", destination, -PI / 2)
	simulate(player, 0.13)
	if id == 4:
		await _capture("farmer_icon")
		if player.ui.hits.has("use"):
			var button: Vector2 = player.ui.hits.use.get_center()
			player.pointer_down(23, button, true)
			player.pointer_up(23, button)
		else:
			_expect(false, "talk marker")
	else:
		player.press(&"use", true)
	simulate(player, 0.56)
	_expect(
		(
			player.world.in_dialogue()
			and player.menu.page == "local"
			and player.menu.description == line
		),
		"first line " + person.post.full_name
	)
	if id in [0, 2, 4, 13, 20]:
		await _capture("farmer" + str(id))
	player.command("local-next")
	simulate(player, 0.26)
	_expect(
		(
			player.menu.description == person.walk.plan.reply
			and not player.menu.has_action("local-next")
		),
		"follow-up " + person.post.full_name
	)
	player.command("close")
	_expect(walker.destination == "walk_1", "keep hiking after conversation")
	walker.cancel()
	simulate(player, 0.43)


func _look(player: PlayerScreen, yard: SchoolSector, index: int) -> void:
	var walker: Traveller = player.world.traveller
	var field: Pasture = yard.get_node("Загон") as Pasture
	var before: Vector3 = field.to_global(Vector3(0, 0, -9.6))
	var orientation: float = field.global_rotation.y + PI
	var position_now: Vector2 = SchoolPaths.flat(before)
	_place(player, position_now, orientation)
	_expect(
		walker.paths.can_step(position_now) and field.is_visible_in_tree(),
		"visible farm " + str(index)
	)
	if not field.bodies:
		_expect(false, "herd rendering")
		return
	var head: Transform3D = field.heads.get_instance_transform(0)
	var leg: Transform3D = field.legs.get_instance_transform(0)
	var moving: bool = false
	for i: int in range(12):
		simulate(player, 0.43)
		moving = moving or not leg.is_equal_approx(field.legs.get_instance_transform(0))
	_expect(
		moving and not head.is_equal_approx(field.heads.get_instance_transform(0)),
		"animated legs and head " + str(index)
	)
	if index in [0, 1, 6]:
		await _capture("pasture" + str(index))
	if index == 0:
		var wheel: TownMotion = yard.get_node("Мельница/Паруса")
		var angle: float = wheel.art.rotation.z
		simulate(player, 0.83)
		_expect(absf(angle_difference(angle, wheel.art.rotation.z)) > 0.4, "spinning mill")
		_place(player, SchoolPaths.flat(yard.to_global(Vector3(0, 0, 0))), yard.global_rotation.y)
		await _capture("farmhouse")
		player.command("travel_day/21")
		simulate(player, 0.4)
		_expect(field.art.name.ends_with("_winter"), "snow on the pasture")
		await _capture("farmhouse_winter")


func _broom(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var trail: CountryPaths = player.world.skyway.paths
	var near: Vector2 = SchoolPaths.flat(trail.road.at(247))
	_place(player, near, -PI * 0.5)
	player.command("broom")
	var pilot: Pilot = player.world.flight
	_expect(pilot.active and pilot.broom, "take off from a field")
	if not pilot.active:
		return
	player.controls.keys[&"up"] = true
	simulate(player, 4.2)
	player.controls.keys.clear()
	_expect(walker.point.x > near.x + 30, "manual broom heading")
	await _capture("broom_valley")
	player.command("broom")
	simulate(player, 9)
	_expect(not pilot.active and walker.paths.can_step(walker.point), "broom landing on dry ground")


func _split(left: PlayerScreen, right: PlayerScreen) -> void:
	right.command("travel_day/21")
	right.world.skyway.take_paths()
	var local: Neighbour
	var remote: Neighbour
	for npc: Neighbour in left.world.locals.residents:
		if npc.post.archive == "farmers" and npc.post.identity == 2:
			local = npc
	for npc: Neighbour in right.world.locals.residents:
		if npc.post.archive == "farmers" and npc.post.identity == 17:
			remote = npc
	_expect(local and remote and _near(left, local) and _near(right, remote), "two farm roads")
	left.world.refresh_partner(right.world)
	right.world.refresh_partner(left.world)
	await _capture("fields_pair")
	left.press(&"use", true)
	right.press(&"use", true)
	simulate(left, 0.6)
	simulate(right, 0.6)
	_expect(
		(
			left.world.in_dialogue()
			and right.world.in_dialogue()
			and left.menu.title != right.menu.title
		),
		"two farm conversations"
	)
	await _capture("farmers_pair")
	left.command("close")
	right.command("close")
	var a: Pasture = left.world.skyway.herds[0]
	var b: Pasture = right.world.skyway.herds[6]
	_expect(a.art and b.art and a.art.name != b.art.name, "independent pastures")
