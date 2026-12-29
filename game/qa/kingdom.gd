extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	_enter(player, true)
	simulate(player, 0.44)
	await _capture("descending")
	simulate(player, 1.31)
	var dive: LakeDive = player.world.depths
	var hero: Traveller = player.world.traveller
	_expect(dive.below and dive.depth == 1 and hero.location == "Жемчужная тропа", "dive")
	var hosts: int = 0
	for person: WaterResident in dive.inhabitants:
		hosts += int(not person is VillageResident)
	_expect(hosts == 6 and dive.trial.gates.size() == 10, "six residents and ten doors")
	_expect(hero.swimming < 0.01 and absf(hero.hero.position.y + 10.44) < 0.01, "stand on sand")
	await _capture("kingdom" + str(game.players.size()))
	_check_picture(player, "pearl trail")
	if other:
		await _split(player, other)
		return
	var lyra: WaterResident = _who(dive, 0)
	var lyra_key: String = "reef-person/%d" % dive.inhabitants.find(lyra)
	if player.ui.hits.has(lyra_key):
		var badge: Vector2 = player.ui.hits[lyra_key].get_center()
		player.pointer_down(1, badge, true)
		player.pointer_up(1, badge)
		simulate(player, 0.46)
		_expect(dive.speaker == lyra, "talk by moving marker")
		player.command("close")
		simulate(player, 0.42)
	else:
		_expect(false, "moving Lyra marker")
	player.controls.keys[&"up"] = true
	simulate(player, 1.22)
	player.controls.keys.clear()
	simulate(player, 0.38)
	_expect(dive.nearest and dive.nearest.role == 0, "Lyra")
	await _capture("trail")
	if dive.nearest:
		player.press(&"use", true)
		simulate(player, 0.79)
		_expect(player.menu.has_action("reef-ask"), "Lyra dialogue")
		await _capture("lyra")
		player.command("reef-ask")
		_expect(player.menu.description == dive.speaker.answer, "Lyra reply")
		player.command("close")
		simulate(player, 0.56)
	if "--dive-frames" in OS.get_cmdline_user_args():
		dive.leave()
		simulate(player, 1.8)
		_expect(not dive.active and dive.can_enter(), "back at the opening")
		await _capture("surface")
		_check_picture(player, "lake")
		player.press(&"use", true)
		simulate(player, 1.8)
		_expect(dive.below and dive.depth == 1, "second dive")
		await _capture("return_reef")
		_check_picture(player, "return to pearl trail")
		return
	for spot: String in ["tea", "stargazer"]:
		var seat: Dictionary = dive.paths.waypoints[spot]
		_expect(_walk(player, SchoolPaths.flat(School.point(seat))), "walk into " + spot)
		await _capture("depths_" + spot)
	for i: int in [1, 2]:
		var dweller: WaterResident = _who(dive, i)
		var aim: Vector2 = SchoolPaths.flat(dweller.global_position)
		# A swimmer can pause right at the end of her route. Approach the
		# open visitor side instead of aiming at her occupied position.
		var stop: Vector2 = aim + Vector2(1.43 if i == 1 else -1.43, 0.65)
		_expect(_walk(player, stop), "to arch %d" % i)
		var near: Vector2 = SchoolPaths.flat(dweller.position_now())
		if near.distance_to(hero.point) > 3.15:
			_walk(player, near.lerp(hero.point, 0.29))
		_talk(player, dweller)
		await _capture("arch_portrait%d" % i)
		player.command("close")
		simulate(player, 0.57)
	_expect(
		_walk(player, SchoolPaths.flat(School.point(dive.paths.waypoints.steps))), "foot of steps"
	)
	await _capture("entrance")
	_expect(_walk(player, _at(dive, 0, 9.94)), "front landing")
	await _capture("gate_open")
	for i: int in [4, 5]:
		_talk(player, _who(dive, i))
		await _capture("sentinel%d" % i)
		player.command("close")
		simulate(player, 0.64)
	_expect(_walk(player, _at(dive, 0, 2.4)), "inside palace")
	await _capture("gallery")
	_expect(
		dive.paths.route(hero.point, _at(dive, 0, -8), dive.trial.access()).is_empty(),
		"cannot reach throne without both stars"
	)
	for key: String in ["harp", "books", "whale", "gems", "coral", "waltz"]:
		var star: SchoolTrigger
		for option: SchoolTrigger in dive.trial.mosaics:
			if option.key == key:
				star = option
		if not star:
			_expect(false, "missing " + key)
			continue
		if key == "whale":
			await _catch(player)
		if key in ["whale", "waltz"]:
			await _passage(player, 1 if key == "waltz" else -1)
		if not _walk(player, SchoolPaths.flat(star.global_position)):
			_expect(false, "reach " + key)
			continue
		_expect(dive.trial.active == star, "activate " + key)
		if key in ["harp", "coral"]:
			player.press(&"use", true)
		if key == "harp":
			_expect(player.menu.activity is Recital, "play the harp")
			player.press(&"1", true)
			await _capture("pearl_harp")
			player.press(&"1", false)
			player.command("close")
		simulate(player, 1.68 if key in ["whale", "coral", "harp"] else 0.75)
		_expect(dive.magic.key == key and dive.magic.sparks.count > 0, "magic " + key)
		if key == "coral":
			_expect(player.hint().is_empty(), "fish performance")
		await _capture("stone_" + key)
		if key == "waltz":
			var music: Vector2 = SchoolPaths.flat(dive.organ.global_position)
			var stop: Vector2 = music + music.direction_to(hero.point) * 2.3
			_expect(_walk(player, stop) and dive.at_organ(), "walk to organ")
			player.press(&"use", true)
			_expect(player.menu.activity is Recital, "play the organ")
			player.press(&"2", true)
			await _capture("pearl_organ")
			player.press(&"2", false)
			player.command("close")
	_expect(dive.trial.lights == 3, "unlock")
	if not _walk(player, SchoolPaths.flat(School.point(dive.paths.waypoints.king))):
		_expect(false, "walk to Nereus")
		return
	await _capture("audience")
	_talk(player, dive.king)
	await _capture("nereus")
	player.command("reef-bracelet")
	_expect(player.menu.has_action("reef-accept"), "king's offer")
	player.command("close")
	simulate(player, 0.68)
	_expect(not player.save.rescue, "can refuse")
	player.press(&"use", true)
	player.command("reef-exit")
	simulate(player, 1.25)
	_expect(
		not dive.active and hero.swimming > 0.86 and player.hint() == "Нырнуть", "back in opening"
	)
	player.press(&"use", true)
	simulate(player, 1.58)
	_expect(dive.trial.lights == 3 and dive.below, "both stars remembered")
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	simulate(player, 0.74)
	_expect(
		hero.swimming > 0.95 and hero.hero.position.y > hero.floor_y + 1.67, "sprint underwater"
	)
	player.controls.keys.clear()
	simulate(player, 0.88)
	_expect(
		hero.swimming < 0.01 and is_equal_approx(hero.hero.position.y, hero.floor_y),
		"settle gently"
	)
	# The lamplighter lives right behind the landing, so go around the house.
	_expect(_walk(player, _at(dive, -5.9, 36.6)), "behind the bell house")
	hero.yaw = 0
	player.controls.stick = Vector2.DOWN
	simulate(player, 2.4)
	player.controls.stick = Vector2.ZERO
	var shore: float = hero.point.distance_to(_at(dive, 0, 0))
	_expect(dive.below and shore > 40.7 and shore <= 41.0, "stop at lake edge")
	player.press(&"use", true)
	simulate(player, 1.2)
	_expect(not dive.active, "free ascent")


func _check_picture(player: PlayerScreen, label: String) -> void:
	# A working HUD can hide a stalled 3D viewport. Sample only the world.
	var frame: Image = player.viewport.get_texture().get_image()
	var lightest: float = 0.0
	var darkest: float = 1.0
	for x: int in range(2, 19):
		for y: int in range(2, 19):
			var pixel: Color = frame.get_pixel(
				roundi(frame.get_width() * x / 20.0), roundi(frame.get_height() * y / 20.0)
			)
			var value: float = pixel.get_luminance()
			lightest = maxf(lightest, value)
			darkest = minf(darkest, value)
	_expect(lightest - darkest > 0.12, "visible 3D image " + label)


func _enter(player: PlayerScreen, winter: bool) -> void:
	player.command("travel_day/21" if winter else "travel_day/47")
	player.ui.toast("", 0)
	var story: FriendshipStory = player.world.friends
	var walker: Traveller = player.world.traveller
	player.save.friendship = "dive"
	story.refresh()
	var point: Vector2 = SchoolPaths.flat(story.pool.global_position)
	walker.place(point, -1.86)
	simulate(player, 0.55)
	_expect(player.hint() == "Нырнуть" and walker.swimming > 0.8, "available at depth")
	player.press(&"use", true)


func _at(dive: LakeDive, x: float, z: float) -> Vector2:
	return SchoolPaths.flat(dive.level.to_global(Vector3(x, 0, z)))


func _who(dive: LakeDive, index: int) -> WaterResident:
	for npc: WaterResident in dive.inhabitants:
		if npc.role == index:
			return npc
	return null


func _walk(player: PlayerScreen, goal: Vector2) -> bool:
	var hero: Traveller = player.world.traveller
	if hero.point.distance_to(goal) < 0.25:
		return true
	if not hero.guide("test", "К цели", goal, 0):
		print("NO PATH ", hero.point, " to ", goal)
		return false
	return follow(player, 23)


func _talk(player: PlayerScreen, who: WaterResident) -> void:
	player.command("reef-person/%d" % player.world.depths.inhabitants.find(who))
	simulate(player, 0.57)
	_expect(player.world.depths.speaker == who, "conversation " + who.call_name)


func _split(player: PlayerScreen, other: PlayerScreen) -> void:
	_expect(not other.world.depths.active, "independent dive")
	_enter(other, false)
	simulate(other, 1.22)
	_expect(other.world.depths.below and other.world.traveller.season == "spring", "spring dive")
	player.world.refresh_partner(other.world)
	other.world.refresh_partner(player.world)
	_expect(
		player.world.partner.visible and not player.world.partner_pet.visible,
		"together without pets"
	)
	await _capture("kingdom_pair")
	player.press(&"use", true)
	simulate(player, 1.12)
	_expect(not player.world.depths.active and other.world.depths.active, "surface separately")
	player.world.refresh_partner(other.world)
	other.world.refresh_partner(player.world)
	_expect(
		not player.world.partner.visible and not other.world.partner.visible, "no phantom partner"
	)
	await _capture("opening_pair")


func _catch(player: PlayerScreen) -> void:
	var dive: LakeDive = player.world.depths
	var hero: Traveller = player.world.traveller
	# Walk straight at the first bend of the patrol, in the middle of its near side.
	var centre: Vector2 = _at(dive, -12.6, -6.65)
	_expect(hero.guide("test", "В галерею", centre, 0), "approach patrol")
	player.controls.keys[&"guide"] = true
	var alerted: bool = false
	for i: int in range(1500):
		player.tick(1.0 / 60)
		if dive.trial.caught > 0:
			break
		for watch: PalacePatrol in dive.trial.guards:
			if watch.alert and not alerted:
				alerted = true
				await _capture("watch_lantern")
	player.controls.keys.clear()
	_expect(alerted and dive.trial.caught > 0, "patrol sees and catches")
	simulate(player, 0.28)
	await _capture("watch_return")
	simulate(player, 0.71)
	_expect(
		hero.point.distance_to(_at(dive, -11.1, 1.2)) < 0.12 and hero.destination.is_empty(),
		"return to library"
	)
	await _capture("watch_escaped")


## The hidden way starts upstairs and ends beside the star.
func _passage(player: PlayerScreen, side: int) -> void:
	var dive: LakeDive = player.world.depths
	var hero: Traveller = player.world.traveller
	var x: float = 9.9 * side
	var tag: String = "west" if side < 0 else "east"
	var door: Vector2 = _at(dive, x, -2.6)
	dive.paths.aim(door, 1)
	_expect(_walk(player, door) and dive.trial.storey == 1, "climb to the shell " + tag)
	var gallery: Vector2 = _at(dive, x, -8.4)
	_expect(_walk(player, gallery), "cross hidden panel " + tag)
	simulate(player, 0.4)
	await _capture("passage_" + tag)
	_expect(
		dive.paths.zone(hero.point, dive.trial.access()) == tag + "_passage",
		"secret corridor " + tag
	)
	var landing: Vector2 = _at(dive, 10.35 * side, -16.5)
	dive.paths.aim(landing, 0)
	_expect(_walk(player, landing) and dive.trial.storey == 0, "ride down to the star " + tag)
