extends SchoolProbe

## Every animal form of the hero on land, on the lake and in the dungeon.
## One chapter runs with --part=land, sky, lake, fish, cell, pair or scenes.


func exercise() -> void:
	var part: String = ""
	for flag: String in OS.get_cmdline_user_args():
		if flag.begins_with("--part="):
			part = flag.trim_prefix("--part=")
	var player: PlayerScreen = with_fox()
	simulate(player, 0.4)
	player.command("travel_day/28")
	simulate(player, 0.6)
	player.ui.toast("", 0)
	if part in ["", "land"]:
		await _land(player)
	if part in ["", "sky"]:
		await _sky(player)
	if part in ["", "lake"]:
		await _lake(player)
	if part in ["", "fish"]:
		await _fish_dive(player)
	if part in ["", "scenes"]:
		await _scenes(player)
	if game.players.size() > 1 and part in ["", "pair"]:
		await _pair(player, with_fox(1))
	if part in ["", "cell"]:
		await _cell(player)


## A camera beside the hero, for judging the pose rather than the framing.
func _beside(player: PlayerScreen, id: String, turn: float) -> void:
	var walker: Traveller = player.world.traveller
	var lens: Camera3D = player.world.camera
	var before: Transform3D = lens.global_transform
	var angle: float = lens.fov
	var size: Vector3 = HeroForm.SIZE.get(walker.hero.guise.shown, Vector3(1, 1.7, 1))
	var lift: float = walker.hero.guise.gait.lift if walker.hero.guise.gait else 0.0
	var centre: Vector3 = walker.hero.global_position + Vector3.UP * (size.y * 0.52 + lift)
	var span: float = maxf(size.y, size.z) * 2.3 + 0.12
	if walker.hero.guise.shown == "eagle" and lift > 0.3:
		span *= 1.25
	var way: Vector3 = Vector3(0, 0.24, -1).rotated(Vector3.UP, walker.hero.rotation.y + turn)
	lens.global_position = centre + way * span
	lens.look_at(centre)
	lens.fov = 40
	await _capture(id)
	lens.global_transform = before
	lens.fov = angle


func _land(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	_expect(walker.form == "" and walker.hero.rig.visible, "starts as a wizard")
	for id: String in HeroForm.IDS:
		walker.home()
		simulate(player, 0.3)
		walker.change_form(id)
		_expect(walker.form == id, "form is set at once: " + id)
		simulate(player, 0.16)
		if id == "fox":
			await _capture("forms_spark_a")
		simulate(player, 0.24)
		if id == "fox":
			await _capture("forms_spark_b")
		simulate(player, 0.5)
		_expect(walker.hero.guise.shown == id and not walker.hero.rig.visible, id + " is shown")
		simulate(player, 0.5)
		await _capture("forms_%s_stand" % id)
		await _beside(player, "forms_%s_face" % id, 0.55)
		player.controls.keys[&"up"] = true
		player.controls.analog = Vector2.ZERO
		simulate(player, 0.55)
		await _beside(player, "forms_%s_walk" % id, 1.45)
		player.controls.keys[&"sprint"] = true
		var steps: int = 0
		for step: int in range(50):
			player.tick(1.0 / 60)
			steps += 1 if walker.hero.guise.strike >= 0 else 0
		await _capture("forms_%s_run" % id)
		await _beside(player, "forms_%s_gallop" % id, 1.7)
		_expect(id in ["eagle", "fish"] or steps > 1, "%s paws touch the ground %d" % [id, steps])
		player.press(&"jump", true)
		simulate(player, 0.2)
		await _beside(player, "forms_%s_leap" % id, 1.7)
		player.controls.keys.clear()
		simulate(player, 5.2)
		_expect(walker.air_time == 0, id + " lands")
		await _beside(player, "forms_%s_rest" % id, 0.7)
		_framed(player, id)
	walker.change_form("")
	simulate(player, 1.0)
	_expect(walker.hero.rig.visible and walker.hero.guise.rig == null, "wizard again")
	_expect(walker.hero.rig.scale.is_equal_approx(Vector3.ONE), "wizard has the old size")
	await _capture("forms_wizard")


func _sky(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var pilot: Pilot = player.world.flight
	walker.home()
	player.save.learn("eagle")
	player.command("form/eagle")
	simulate(player, 1.15)
	_expect(walker.form == "eagle", "eagle selected from learned forms")
	var perch: Vector3 = pilot.mount.griffin.position
	await _capture("eagle_ready")
	if not player.ui.hits.has("jump"):
		_expect(false, "takeoff button available")
		return
	var button: Vector2 = player.ui.hits.jump.get_center()
	player.pointer_down(18, button, true)
	simulate(player, 2.2)
	player.pointer_up(18, button)
	_expect(pilot.active and pilot.eagle, "touch takes wing")
	if not pilot.eagle:
		return
	_expect(pilot.altitude() > 30, "continuous climb from one press")
	_expect(not walker.hero.rig.visible and walker.hero.riding == 0, "no rider")
	_expect(not walker.pet.visible, "pet waits below")
	_expect(pilot.mount.griffin.position == perch, "griffin stays on its perch")
	await _capture("eagle_wings")
	var high: float = pilot.at.y
	player.controls.keys[&"cast"] = true
	simulate(player, 1.35)
	player.controls.keys.clear()
	_expect(pilot.at.y < high - 4, "controlled descent")
	var start: Vector2 = walker.point
	player.controls.keys[&"up"] = true
	simulate(player, 2.0)
	player.controls.keys[&"left"] = true
	simulate(player, 0.6)
	player.controls.keys.clear()
	var flown: float = walker.point.distance_to(start)
	_expect(flown > 18, "flight covers %.2f m" % flown)
	_expect(pilot.bank > 0.3, "bank into turn %.2f" % pilot.bank)
	_expect(player.world.camera.is_position_in_frustum(walker.hero.joint(&"head")), "eagle in view")
	await _capture("eagle_bank")
	player.press(&"use", true)
	_expect(not pilot.race.active and pilot.landing.is_finite(), "land without a race")
	for step: int in range(1200):
		if not pilot.active:
			break
		player.tick(1.0 / 60)
	simulate(player, 1)
	_expect(not pilot.active and not pilot.eagle, "eagle touches down")
	_expect(walker.paths.landing(walker.point), "safe ground")
	_expect(walker.form == "eagle" and not walker.hero.guise.soaring, "wings fold on landing")
	_expect(walker.pet.visible and pilot.mount.griffin.position == perch, "mount undisturbed")
	await _capture("eagle_landed")
	player.command("form/eagle")
	simulate(player, 1)
	_expect(walker.hero.rig.visible and not walker.form, "back to wizard after landing")


## The animal must stay in the picture and not become a speck.
func _framed(player: PlayerScreen, id: String) -> void:
	var lens: Camera3D = player.world.camera
	var walker: Traveller = player.world.traveller
	var base: Vector3 = walker.hero.global_position
	var top: Vector3 = walker.hero.joint(&"head")
	var low: Vector2 = lens.unproject_position(base)
	var high: Vector2 = lens.unproject_position(top)
	var tall: float = absf(low.y - high.y) / player.size.y
	_expect(lens.is_position_in_frustum(top) and lens.is_position_in_frustum(base), id + " in view")
	_expect(tall > 0.045, "%s fills %.3f of the screen" % [id, tall])


func _lake(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	player.command("travel_day/44")
	simulate(player, 0.5)
	_expect(journey(player, "to/lake"), "walk to the pier")
	var middle: Vector2 = SchoolPaths.flat(player.world.lake.water.global_position)
	walker.guide("swim", "Озеро", middle, 0.75)
	_expect(follow(player), "enter the lake")
	var shore: Vector2 = walker.point
	for id: String in HeroForm.IDS:
		walker.place(shore, 0.75)
		walker.change_form(id)
		player.controls.keys[&"up"] = true
		simulate(player, 1.4)
		player.controls.keys.clear()
		_expect(walker.swimming > 0.7, "%s swims %.2f" % [id, walker.swimming])
		if id == "fish":
			_expect(walker.velocity.length() > 3.4, "fish outswims the wizard")
		if id == "mole":
			_expect(not MoleBurrow.available(player.world), "no digging under the lake")
		await _capture("forms_%s_lake" % id)
		await _beside(player, "forms_%s_swim" % id, 1.2)
	walker.change_form("")
	simulate(player, 0.9)


func _fish_dive(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var dive: LakeDive = player.world.depths
	player.command("travel_day/21")
	player.save.friendship = "dive"
	player.save.rescue = "return"
	player.world.friends.refresh()
	walker.place(SchoolPaths.flat(player.world.friends.pool.global_position), -1.86)
	player.save.learn("fish")
	player.command("form/fish")
	simulate(player, 1)
	_expect(walker.form == "fish" and dive.can_enter(), "reach the opening as a fish")
	player.press(&"use", true)
	simulate(player, 2.1)
	_expect(dive.below and walker.hero.guise.submerged, "fish dives to the reef")
	_expect(walker.form == "fish" and walker.swimming > 0.9, "fish floats even at rest")
	await _capture("forms_reef_fish")
	player.command("reef-exit")
	simulate(player, 2.1)
	_expect(not dive.active and not walker.hero.guise.submerged, "fish surfaces")
	_expect(walker.form == "fish", "keep the form at the waterline")
	player.command("spell/form")
	simulate(player, 1)
	_expect(not walker.form and walker.hero.rig.visible, "return to human on the lake")


## Scenes that need the wizard's hands take the form off, others keep it.
func _scenes(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	walker.home()
	simulate(player, 0.2)
	walker.change_form("cat")
	simulate(player, 1)
	player.world.fire(
		walker.hero.global_position + Vector3(0, 1.5, -5), Conjuring.AMBER, Callable()
	)
	simulate(player, 0.2)
	await _capture("forms_cat_spell")
	simulate(player, 1)
	_expect(walker.form == "cat" and walker.hero.spell <= 0, "a cat can finish a spell")
	walker.place(walker.point + Vector2(0.5, 0), walker.yaw)
	simulate(player, 0.3)
	_expect(walker.form == "cat", "moving to another spot keeps the form")
	var griffin: Vector3 = player.world.flight.mount.griffin.global_position
	walker.place(SchoolPaths.flat(griffin) + Vector2(1.4, 0), 0)
	simulate(player, 0.2)
	if player.world.flight.launch(false):
		_expect(walker.form == "" and walker.hero.rig.visible, "a wizard sits on the griffin")
		simulate(player, 1)
		await _capture("forms_flight")
		player.world.flight.land()
		for i: int in range(1500):
			if not player.world.flight.active:
				break
			player.tick(1.0 / 60)
		_expect(not player.world.flight.active, "land before the next dive")
	else:
		_expect(false, "take-off")


func _cell(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	player.command("travel_day/21")
	player.save.friendship = "dive"
	player.save.rescue = "return"
	player.world.friends.refresh()
	walker.place(SchoolPaths.flat(player.world.friends.pool.global_position), -1.86)
	simulate(player, 0.54)
	walker.change_form("fox")
	player.press(&"use", true)
	simulate(player, 1.6)
	var dive: LakeDive = player.world.depths
	_expect(dive.below and walker.form == "", "the dive washes the form away")
	walker.change_form("eagle")
	simulate(player, 1)
	await _capture("forms_reef_eagle")
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	simulate(player, 0.7)
	await _capture("forms_reef_soar")
	walker.change_form("dog")
	simulate(player, 1.2)
	await _capture("forms_reef_dog")
	await _beside(player, "forms_reef_paddle", 1.2)
	player.controls.keys.clear()
	dive.arrest.start()
	player.tick(1.0 / 60)
	_expect(walker.form == "" and walker.hero.rig.visible, "the king sees a wizard")
	_expect(walker.hero.rig.scale.is_equal_approx(Vector3.ONE), "in full size")
	simulate(player, 1)
	await _capture("forms_arrest")
	dive.arrest.skip()
	simulate(player, RoyalArrest.BLACK + 0.2)
	dive.arrest.skip()
	simulate(player, 0.5)
	_expect(dive.captive and not dive.staged, "in the cell")
	for id: String in ["cat", "dog", "eagle", "fox", "mouse"]:
		walker.change_form(id)
		simulate(player, 1.4)
		_expect(walker.form == id and walker.hero.guise.shown == id, id + " in the cell")
		await _capture("forms_cell_" + id)
	await _beside(player, "forms_cell_face", 0.6)
	player.controls.keys[&"up"] = true
	player.controls.keys[&"sprint"] = true
	simulate(player, 0.5)
	_expect(walker.hero.position.y - walker.floor_y < 0.05, "the mouse stays on the floor")
	await _capture("forms_cell_dash")
	player.controls.keys.clear()
	walker.place(SchoolPaths.flat(dive.captivity.scene.spawn.global_position), 0)
	dive.captivity.release_camera()
	simulate(player, 6)
	_expect(walker.form == "mouse", "the cell never takes the form off by itself")
	await _capture("forms_cell_rest")
	walker.change_form("")
	simulate(player, 1)
	_expect(walker.hero.rig.visible and dive.captive, "a wizard in the cell again")
	walker.change_form("mouse")
	simulate(player, 1)
	player.command("pause")
	player.command("reef-postpone")
	simulate(player, 1.8)
	_expect(not dive.active and walker.form == "", "the shore returns the wizard")
	_expect(not walker.hero.guise.submerged, "dry again")
	await _capture("forms_shore")


## Both halves of the screen must agree on the shape, size and moment.
func _pair(player: PlayerScreen, other: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	walker.home()
	other.world.traveller.home()
	other.command("travel_day/28")
	walker.change_form("eagle")
	for step: int in range(18):
		player.tick(1.0 / 60)
		other.tick(1.0 / 60)
	other.world.refresh_partner(player.world)
	var double: SchoolActor = other.world.partner
	_expect(double.guise != null and double.guise.changing, "partner sees the change begin")
	_expect(double.rig.scale.is_equal_approx(walker.hero.rig.scale), "at the same size")
	await _capture("forms_pair_spark")
	for step: int in range(90):
		player.tick(1.0 / 60)
		other.tick(1.0 / 60)
	other.world.refresh_partner(player.world)
	var seen: SchoolActor = other.world.partner
	_expect(seen.guise != null and seen.guise.shown == "eagle", "partner sees the eagle")
	_expect(not seen.rig.visible and seen.guise.rig.is_visible_in_tree(), "and no wizard beside it")
	await _capture("forms_pair")
	await _pair_sky(player, other)
	walker.change_form("fox")
	other.world.traveller.change_form("cat")
	for step: int in range(90):
		player.tick(1.0 / 60)
		other.tick(1.0 / 60)
	player.world.refresh_partner(other.world)
	other.world.refresh_partner(player.world)
	_expect(seen.guise.shown == "fox", "partner follows the next form")
	_expect(player.world.partner.guise.shown == "cat", "forms are independent")
	await _capture("forms_pair_two")
	walker.change_form("fish")
	for step: int in range(60):
		player.tick(1.0 / 60)
	other.world.refresh_partner(player.world)
	_expect(seen.guise.shown == "fish", "partner sees fish")
	var tail: int = seen.guise.rig.find_bone("veil")
	_expect(
		seen.guise.rig.get_bone_pose(tail).is_equal_approx(walker.hero.guise.rig.get_bone_pose(tail)),
		"partner sees the same tail stroke"
	)
	walker.change_form("")
	other.world.traveller.change_form("")
	for step: int in range(90):
		player.tick(1.0 / 60)
		other.tick(1.0 / 60)
	other.world.refresh_partner(player.world)
	_expect(seen.rig.visible and seen.guise.rig == null, "partner sees the wizard again")
	await _capture("forms_pair_back")


func _pair_sky(player: PlayerScreen, other: PlayerScreen) -> void:
	player.save.learn("eagle")
	var pilot: Pilot = player.world.flight
	var controls: Controls = player.controls
	controls.device = 0
	for down: bool in [true, false]:
		player.press(controls.pad_button(JOY_BUTTON_A, down, false), down)
	simulate(player, 1.7)
	other.world.refresh_partner(player.world)
	var bird: SchoolActor = other.world.partner
	_expect(pilot.active and pilot.eagle, "A takes wing")
	_expect(not other.world.flight.active, "the second pupil stays on the ground")
	_expect(bird.visible and bird.position.distance_to(pilot.at) < 0.1, "partner sees flight")
	_expect(not other.world.partner_mount.visible, "no partner griffin beside the eagle")
	await _capture("forms_pair_flight")
	for down: bool in [true, false]:
		player.press(controls.pad_button(JOY_BUTTON_X, down, false), down)
	controls.device = -1
	simulate(player, 5)
	_expect(not pilot.active and not pilot.race.active, "X brings the bird home")
