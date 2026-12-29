extends "res://game/qa/kingdom.gd"

## The whole village is played with the same input as a visitor would use.
## Every home is entered and left with the camera watched frame by frame.
const HOMES: Array[String] = [
	"tea", "stargazer", "snail", "nautilus", "boat", "workshop", "garden", "bell"
]
var _dive: LakeDive
var _hero: Traveller
var _player: PlayerScreen


func exercise() -> void:
	_player = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	_enter(_player, true)
	simulate(_player, 1.75)
	_dive = _player.world.depths
	_hero = _player.world.traveller
	_expect(_dive.below and _dive.depth == 1, "dive")
	if not _dive.below:
		return
	_expect(_dive.village.residents.size() == 11, "villagers at home")
	await _capture("village_square")
	if other:
		await _together(other)
		return
	# The parts are independent and can run side by side, --part=homes0.
	var part: String = ""
	for flag: String in OS.get_cmdline_user_args():
		if flag.begins_with("--part="):
			part = flag.trim_prefix("--part=")
	for i: int in range(HOMES.size()):
		if part.is_empty() or part == "homes%d" % (i / 2):
			await _tour(HOMES[i])
	for i: int in range(11):
		if part.is_empty() or part == "talks%d" % (i / 4):
			await _talk_with(i as VillageResident.Villager)
	if part == "cost":
		_cost()
	if part in ["", "calm"]:
		await _garden()
		await _bells()
		await _fit()
	if part in ["", "hide"]:
		await _hide()
	if part in ["", "post"]:
		await _post()
	if part in ["", "tea"]:
		await _tea()
		await _stars()
	if part in ["", "lamps"]:
		await _lamps()
	if part in ["", "feast"]:
		await _feast()
		await _return()


## Best of several batches, in microseconds per frame. Not a pass or fail.
func _cost() -> void:
	for spot: String in ["landing", "snail", "garden", "steps"]:
		_hero.place(_spot(spot), 0)
		simulate(_player, 0.5)
		var parts: Dictionary[String, Callable] = {
			"village": _village().advance.bind(1.0 / 60, false),
			"residents": _dive._people.bind(1.0 / 60),
			"shoals": _dive._shoals.animate.bind(4.0),
			"lens": _dive._camera.follow.bind(1.0 / 60, null),
			"whole": _player.tick.bind(1.0 / 60)
		}
		var line: String = "COST " + spot
		for key: String in parts:
			var best: float = INF
			for batch: int in range(8):
				var began: int = Time.get_ticks_usec()
				for i: int in range(60):
					parts[key].call()
				best = minf(best, (Time.get_ticks_usec() - began) / 60.0)
			line += " · %s %.0f" % [key, best]
		print(line)


func _village() -> VillageLife:
	return _dive.village


func _spot(key: String) -> Vector2:
	return SchoolPaths.flat(School.point(_dive.paths.waypoints[key]))


func _who_is(neighbour: VillageResident.Villager) -> VillageResident:
	return _village().who(neighbour)


# ------------------------------------------------------------------ homes


## Follow the compass while measuring the lens. A cut to another angle or a
## wall between the camera and the hero is what makes a doorway unpleasant.
func _glide(goal: Vector2, label: String, photo: Vector2 = Vector2.INF) -> bool:
	if not _hero.guide("test", "К цели", goal, _hero.yaw):
		_expect(false, "route " + label)
		return false
	var lens: Camera3D = _hero.camera
	var eye: Vector3 = lens.global_position
	var aim: Basis = lens.global_basis
	var body: Vector3 = _hero.hero.position
	var jump: float = 0
	var swing: float = 0
	var hidden: int = 0
	_player.controls.keys[&"guide"] = true
	for i: int in range(60 * 30):
		_player.tick(1.0 / 60)
		# The first second belongs to the turn towards the route.
		if i == 40:
			jump = 0
			swing = 0
		var moved: float = body.distance_to(_hero.hero.position)
		jump = maxf(jump, eye.distance_to(lens.global_position) - moved)
		swing = maxf(swing, aim.get_rotation_quaternion().angle_to(lens.global_basis.get_rotation_quaternion()))
		var face: Vector3 = _hero.hero.position + Vector3.UP * 1.3
		hidden += int(
			_dive.paths.layout.crosses(lens.global_position, face, SceneLayout.LENS, 1, -0.18)
		)
		eye = lens.global_position
		aim = lens.global_basis
		body = _hero.hero.position
		if photo.is_finite() and _hero.point.distance_to(photo) < 0.35:
			photo = Vector2.INF
			_player.controls.keys.clear()
			await _capture("door_" + label.replace(" ", "_"))
			_player.controls.keys[&"guide"] = true
		if _hero.destination.is_empty():
			break
	_player.controls.keys.clear()
	print("LENS %s jump %.3f swing %.3f hidden %d" % [label, jump, swing, hidden])
	_expect(jump < 0.42, "gentle camera " + label)
	_expect(swing < 0.16, "steady view " + label)
	_expect(hidden < 6, "nothing hides the hero " + label)
	simulate(_player, 0.3)
	return _hero.point.distance_to(goal) < 0.6


func _outside(key: String) -> Vector2:
	var guest: Dictionary = _dive.paths.waypoints[key]
	var front: Vector2 = Vector2(0, 1).rotated(-School.number(guest.angle))
	return _spot(key) + front * 6.2


func _tour(key: String) -> void:
	var yard: Vector2 = _outside(key)
	if not _dive.paths.can_step(yard, 1):
		yard = _spot(key).lerp(yard, 0.8)
	_expect(_walk(_player, yard), "yard of " + key)
	_hero.yaw = School.number(_dive.paths.waypoints[key].angle)
	simulate(_player, 0.6)
	await _capture("home_%s_out" % key)
	var door: Vector2 = _spot(key).lerp(yard, 0.42)
	_expect(await _glide(_spot(key), key + " in", door), "enter " + key)
	_expect(_dive.paths.zone(_hero.point) == key, "inside " + key)
	_expect(_hero.location == str(_dive.paths.waypoints[key].title), "caption of " + key)
	simulate(_player, 0.5)
	var local: VillageResident = _dive.nearest as VillageResident
	_expect(local and local.home == key, "host welcomes the visitor in " + key)
	_expect(_player.hint() != "Всплыть", "action inside " + key + " keeps the player underwater")
	await _capture("home_%s_in" % key)
	# Look all the way around the room, as a curious visitor would do.
	var eye: Vector3 = _hero.camera.global_position
	var worst: float = 0
	for i: int in range(150):
		_player.controls.camera = Vector2(0.62, 0)
		_player.tick(1.0 / 60)
		var hop: float = eye.distance_to(_hero.camera.global_position)
		if hop > 0.4:
			var home: Vector2 = _spot(key)
			print(
				"HOP %s %.2f at yaw %.2f from %s to %s" % [
					key, hop, _hero.yaw,
					SchoolPaths.flat(eye) - home, SchoolPaths.flat(_hero.camera.global_position) - home
				], " y ", _hero.camera.global_position.y
			)
		worst = maxf(worst, hop)
		eye = _hero.camera.global_position
		if i == 74:
			_player.controls.camera = Vector2.ZERO
			await _capture("home_%s_back" % key)
	_player.controls.camera = Vector2.ZERO
	print("ORBIT %s %.3f" % [key, worst])
	_expect(worst < 0.45, "look around " + key)
	_expect(await _glide(yard, key + " out"), "leave " + key)
	_expect(_dive.paths.zone(_hero.point) == "basin", "outside " + key)


# ------------------------------------------------------------ conversations


func _meet(neighbour: VillageResident.Villager) -> bool:
	var person: VillageResident = _who_is(neighbour)
	_player.command("close")
	var at: Vector2 = SchoolPaths.flat(person.position_now())
	if person.home and person.home != "snail" and _dive.paths.zone(at) == person.home:
		_walk(_player, _spot(person.home))
	for i: int in range(24):
		if _dive.nearest == person and _player.hint().ends_with(person.call_name):
			break
		at = SchoolPaths.flat(person.position_now())
		var stop: Vector2 = at + Vector2.from_angle(i * 2.4) * 1.35
		if _dive.paths.can_step(stop, 1) and _dive.paths.zone(stop) == _dive.paths.zone(at):
			_walk(_player, stop)
	_hero.cancel()
	simulate(_player, 0.2)
	if _dive.nearest != person:
		_expect(false, "come up to " + person.call_name)
		return false
	_expect(_player.hint() == "Поговорить · " + person.call_name, "hint of " + person.call_name)
	_player.press(&"use", true)
	simulate(_player, 0.75)
	_expect(_dive.speaker == person, "talk to " + person.call_name)
	return _dive.speaker == person


func _talk_with(neighbour: VillageResident.Villager) -> void:
	if not await _greet(neighbour):
		return
	var person: VillageResident = _who_is(neighbour)
	_player.command("reef-v/ask/0")
	_expect(_player.menu.description == person.answer, "answer of " + person.call_name)
	_expect(not _player.menu.has_action("reef-v/ask/0"), "question is not repeated")
	for topic: int in range(1, 3):
		_expect(_player.menu.has_action("reef-v/ask/%d" % topic), "next topic")
	_player.command("reef-v/ask/2")
	_expect(_player.menu.description == person.replies[1], "reply of " + person.call_name)
	_player.command("close")
	simulate(_player, 0.5)


func _greet(neighbour: VillageResident.Villager) -> bool:
	if not _meet(neighbour):
		return false
	await _capture("talk_" + VillageResident.PUPPETS[neighbour])
	return true


# ------------------------------------------------------------------- deeds


func _garden() -> void:
	_expect(_walk(_player, _spot("garden")), "garden")
	simulate(_player, 2.2)
	var shy: ReefCritter
	for critter: ReefCritter in _village().critters:
		if critter.species != SeaFigure.Kind.ANEMONE:
			continue
		var gap: float = critter.position_now().distance_to(_hero.hero.position)
		if not shy or gap < shy.position_now().distance_to(_hero.hero.position):
			shy = critter
	_expect(shy.figure.startled < 0.1, "open beside a calm guest")
	await _capture("anemones_open")
	var target: Vector2 = SchoolPaths.flat(shy.global_position)
	var toward: Vector2 = (target - _hero.point).normalized().rotated(_hero.yaw)
	_player.controls.stick = toward
	var folded: float = 0
	for i: int in range(40):
		_player.tick(1.0 / 60)
		folded = maxf(folded, shy.figure.startled)
	_player.controls.stick = Vector2.ZERO
	await _capture("anemones_shy")
	_expect(folded > 0.4, "fold in front of a hasty one %.2f" % folded)
	simulate(_player, 3.4)
	_expect(shy.figure.startled < 0.15, "open again")


func _bells() -> void:
	_expect(_walk(_player, _spot("workshop")), "workshop")
	var frame: Vector2
	for spot: WorldAnchor in _village().actions:
		if spot.key == "village_bells":
			frame = SchoolPaths.flat(spot.global_position)
	_walk(_player, frame)
	simulate(_player, 0.2)
	_expect(_village().near_action != null, "bells within reach")
	if _dive.nearest == null:
		_player.press(&"use", true)
	else:
		_village().use(_player)
	simulate(_player, 0.2)
	var ringing: int = 0
	for bell: ReefChime in _village().chimes:
		ringing += int(absf(bell.swing) > 0.05)
	_expect(ringing > 0, "ring the shells")
	await _capture("bells")


func _hide() -> void:
	var game_now: HideAndSeek = _village()._deed("hide") as HideAndSeek
	if not _meet(VillageResident.Villager.BUSINKA):
		return
	_player.command("reef-v/hide/start")
	_expect(game_now.active, "count to ten")
	await _capture("deed_hide")
	_player.command("close")
	simulate(_player, 0.5)
	for i: int in range(3):
		var place: HidingPlace = game_now._places[i]
		var found: bool = false
		for angle: int in range(12):
			var stop: Vector2 = (
				SchoolPaths.flat(place.global_position) + Vector2.from_angle(angle * 0.55) * 1.3
			)
			if not _dive.paths.can_step(stop, 1) or not _walk(_player, stop):
				continue
			simulate(_player, 0.1)
			if game_now.hint():
				if i == 0:
					await _capture("deed_seek")
				_player.press(&"use", true)
				simulate(_player, 0.2)
				found = true
				break
		_expect(found and game_now.count() == i + 1, "found at " + str(place.name))
	if _meet(VillageResident.Villager.BUSINKA):
		await _capture("deed_found")
		_player.command("reef-v/hide/home")
		simulate(_player, 0.8)
	_expect(game_now.done and "hide" in _player.save.village, "seahorses are home")


func _fit() -> void:
	var fitting: ShellFitting = _village()._deed("shell") as ShellFitting
	if not _meet(VillageResident.Villager.PROSHKA):
		return
	_player.command("reef-v/shell/start")
	_player.command("close")
	simulate(_player, 0.4)
	_expect(fitting.active, "choose a shell")
	var order: Array[ShellStand] = _village().stands.duplicate()
	order.sort_custom(func(a: ShellStand, b: ShellStand) -> bool: return int(a.suitable) < int(b.suitable))
	for stand: ShellStand in order:
		_walk(_player, _spot("nautilus"))
		var middle: Vector2 = SchoolPaths.flat(stand.global_position)
		_walk(_player, middle + middle.direction_to(_spot("nautilus")) * 1.05)
		simulate(_player, 0.2)
		_expect(fitting._near == stand, "at " + stand.call_name)
		_player.press(&"use", true)
		simulate(_player, 1.0)
		_expect(not stand.offer.visible, "try on " + stand.call_name)
		await _capture("fit_" + stand.shell)
		simulate(_player, 3.0)
		_expect(fitting.done == stand.suitable, "judge " + stand.call_name)
	if _meet(VillageResident.Villager.PROSHKA):
		await _capture("fit_done")
		_player.command("close")


func _post() -> void:
	var post: BottlePost = _village()._deed("post") as BottlePost
	if not _meet(VillageResident.Villager.PANZIR):
		return
	_player.command("reef-v/post/start")
	_expect(post.active and post.left() == 3, "three letters")
	await _capture("deed_post")
	_player.command("close")
	if _meet(VillageResident.Villager.MIRTA):
		_player.command("reef-v/post/bag")
		await _capture("deed_letters")
		_player.command("reef-v/post/give/0")
		_expect(post.left() == 3, "a wrong reader returns the letter")
		_player.command("close")
	for letter: int in range(3):
		var reader: WaterResident
		for person: WaterResident in _dive.inhabitants:
			if person.call_name == post._bag[letter].reader:
				reader = person
		_expect(reader != null, "reader of letter %d" % letter)
		_approach(reader)
		_talk(_player, reader)
		_expect(_player.menu.has_action("reef-v/post/bag"), "letter for " + reader.call_name)
		_player.command("reef-v/post/bag")
		_player.command("reef-v/post/give/%d" % letter)
		_expect(post.left() == 2 - letter, "delivered to " + reader.call_name)
		if letter == 0:
			await _capture("deed_delivered")
		_player.command("close")
		simulate(_player, 0.5)
	if _meet(VillageResident.Villager.PANZIR):
		_player.command("reef-v/post/report")
		simulate(_player, 0.5)
	_expect(post.done, "the post is done")


func _approach(person: WaterResident) -> void:
	for i: int in range(20):
		if person in _dive.contacts:
			return
		var at: Vector2 = SchoolPaths.flat(person.position_now())
		var stop: Vector2 = at + Vector2.from_angle(i * 1.9) * 2.1
		if _dive.paths.can_step(stop, 1):
			_walk(_player, stop)


func _tea() -> void:
	var tea: TeaErrand = _village()._deed("tea") as TeaErrand
	if not _meet(VillageResident.Villager.MARTA):
		return
	_player.command("reef-v/tea/menu")
	_player.command("reef-v/tea/sip/mint")
	_player.command("close")
	simulate(_player, 1.0)
	await _capture("deed_bubbles")
	_expect(_village().glow.count > 0, "mint bubbles")
	if not _meet(VillageResident.Villager.MARTA):
		return
	_player.command("reef-v/tea/carry")
	simulate(_player, 0.5)
	_expect(tea.active and tea._tray.visible, "carry the cup")
	_expect(_hero.destination == "reef_stargazer", "compass to Aster")
	await _capture("deed_tray")
	# A child in a hurry ends up with an empty cup and simply goes back.
	_player.controls.keys[&"sprint"] = true
	for i: int in range(900):
		var turn: float = i * 0.09
		_player.controls.stick = Vector2(cos(turn), sin(turn))
		_player.tick(1.0 / 60)
		if tea._spilt:
			break
	_player.controls.keys.clear()
	_player.controls.stick = Vector2.ZERO
	_expect(tea._spilt, "a rush spills the tea")
	_expect(_hero.destination == "reef_tea", "the way back for another cup")
	if not _meet(VillageResident.Villager.MARTA):
		return
	_player.command("reef-v/tea/fill")
	simulate(_player, 0.3)
	_expect(follow(_player, 25), "to Aster with the cup")
	print("TEA ", tea._full)
	_expect(tea._full > 0.3, "the compass is gentle enough")
	if _meet(VillageResident.Villager.ASTER):
		_player.command("reef-v/tea/serve")
		await _capture("deed_tea")
		_player.command("close")
	_expect(tea.done, "Aster has his tea")


func _stars() -> void:
	var stars: LakeStars = _village()._deed("stars") as LakeStars
	if not _meet(VillageResident.Villager.ASTER):
		return
	_player.command("reef-v/stars/start")
	_player.command("close")
	simulate(_player, 0.4)
	var eyepiece: Vector2
	for spot: WorldAnchor in _village().actions:
		if spot.key == "village_telescope":
			eyepiece = SchoolPaths.flat(spot.global_position)
	_walk(_player, eyepiece)
	simulate(_player, 0.2)
	_expect(_player.hint() == "Посмотреть в телескоп", "eyepiece")
	_player.press(&"use", true)
	simulate(_player, 0.3)
	var sky: LakeTelescope = _player.menu.activity as LakeTelescope
	_expect(sky != null, "telescope")
	if not sky:
		return
	for figure: PackedVector2Array in LakeTelescope.FIGURES:
		_expect(figure.size() > 6, "drawn constellation")
	await _capture("telescope")
	for i: int in range(3):
		for step: int in range(700):
			var away: Vector2 = LakeTelescope.HOMES[i] - sky.aim
			_player.controls.stick = (away * 2.4).limit_length(1) if away.length() > 0.05 else Vector2.ZERO
			_player.tick(1.0 / 60)
			if sky.found[i]:
				break
		_player.controls.stick = Vector2.ZERO
		_expect(sky.found[i], "constellation " + LakeTelescope.NAMES[i])
		await _capture("telescope%d" % i)
	_expect(stars.done, "atlas complete")
	_player.command("close")
	simulate(_player, 0.3)


func _lamps() -> void:
	var relay: LampRelay = _village()._deed("lamps") as LampRelay
	if not _meet(VillageResident.Villager.FITIL):
		return
	_player.command("reef-v/lamps/start")
	simulate(_player, 0.4)
	_expect(relay.active and _hero.destination == "reef_lamp", "carry the light")
	for i: int in range(_village().lanterns.size()):
		var lit: bool = false
		_player.controls.keys[&"guide"] = true
		for step: int in range(60 * 22):
			_player.tick(1.0 / 60)
			if relay.hint():
				_player.controls.keys.clear()
				if i in [0, 4]:
					await _capture("deed_lamp%d" % i)
				_player.press(&"use", true)
				simulate(_player, 1.2)
				lit = relay._next == i + 1
				break
		_player.controls.keys.clear()
		print("LAMP %d flame %.2f waiting %s" % [i, relay._flame, relay._waiting])
		_expect(lit, "light lamp %d" % (i + 1))
	_expect(relay.done, "the whole street is lit")


func _feast() -> void:
	for deed: VillageDeed in _village().deeds:
		if not deed.done:
			_player.save.village.append(deed.key)
	_village().restore()
	_expect(_village().finished() == 6, "six deeds %d" % _village().finished())
	var lyra: WaterResident = _who(_dive, 0)
	_approach(lyra)
	_talk(_player, lyra)
	_expect(_player.menu.has_action("reef-v/feast"), "an invitation")
	_player.command("reef-v/feast")
	_walk(_player, _spot("landing") + Vector2(0, 1.6))
	_hero.yaw = 0
	simulate(_player, 4)
	_expect(_village().feast.active, "the village dances")
	await _capture("feast")
	simulate(_player, 9)
	await _capture("feast_dance")
	simulate(_player, 45)
	_expect(not _village().feast.active, "everybody goes home")
	_expect("feast" in _player.save.village, "remember the feast")


func _return() -> void:
	_dive.leave()
	simulate(_player, 1.8)
	_expect(not _dive.active and _dive.can_enter(), "surface")
	_player.press(&"use", true)
	simulate(_player, 1.8)
	_expect(_dive.below, "second visit")
	var lights: int = 0
	for lamp: ReefLantern in _village().garland + _village().lanterns:
		lights += int(lamp.lit)
	_expect(lights == 16, "the lights are still on")
	await _capture("village_lit")
	_expect(_walk(_player, _spot("landing") + Vector2(-8.4, -1.4)), "walk under the lamps")
	_hero.yaw = 0.9
	simulate(_player, 0.6)
	await _capture("street_lit")


# --------------------------------------------------------------- two players


func _together(other: PlayerScreen) -> void:
	_enter(other, false)
	simulate(other, 1.6)
	var second: LakeDive = other.world.depths
	_expect(second.below, "second visitor")
	_expect(_walk(_player, _spot("nautilus")), "first inside the shell")
	for i: int in range(240):
		_player.tick(1.0 / 60)
		other.tick(1.0 / 60)
	_player.world.refresh_partner(other.world)
	other.world.refresh_partner(_player.world)
	await _capture("pair_apart")
	var home: Vector2 = SchoolPaths.flat(School.point(second.paths.waypoints.nautilus))
	_expect(_walk(other, home + Vector2(-0.8, 0.9)), "second inside the shell")
	_player.world.refresh_partner(other.world)
	other.world.refresh_partner(_player.world)
	simulate(_player, 0.3)
	simulate(other, 0.3)
	await _capture("pair_inside")
	_player.save.village.append("shell")
	_village().restore()
	_expect("shell" not in other.save.village, "separate good deeds")
	_expect(
		_village().garland[1].lit and not second.village.garland[1].lit, "separate garlands"
	)
	_player.command("reef-v/board")
	other.command("reef-v/board")
	await _capture("pair_board")
	_expect(_player.menu.has_action("reef-v/home/snail"), "notice board")
	_player.command("close")
	other.command("close")
