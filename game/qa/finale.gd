extends SchoolProbe


func exercise() -> void:
	var hero: PlayerScreen = with_fox()
	var other: PlayerScreen = with_fox(1) if game.players.size() > 1 else null
	_fixture(hero)
	hero.press(&"hero", true)
	hero.press(&"hero", true)
	_expect(hero.save.hero == 0, "only two travellers before the seventh medal")
	hero.command("journal")
	_expect(not hero.menu.has_action("finale"), "six lights do not unlock finale")
	hero.command("finale")
	hero.command("iva")
	_expect(hero.save.hero == 0 and not hero.world.finale.pending, "no early unlock")
	await _capture("six_lights")
	_expect(journey(hero, "to/garden"), "garden before finale")
	hero.press(&"cast", true)
	_expect(
		hero.menu.activity is ValleySpell and not hero.save.has_all(), "the rose is still asleep"
	)
	for bud: int in [2, 5, 7, 3, 1, 4, 6, 8]:
		hero.command("glass/%d" % bud)
		simulate(hero, 0.19)
	hero.command("close")
	simulate(hero, 0.65)
	_expect(hero.save.has_all() and "Семь наград" in hero.ui.message, "moon rose gives last award")
	hero.command("journal")
	await _capture("seven_medals")
	_expect(hero.menu.has_action("finale"), "invitation")
	hero.command("finale")
	_expect(
		hero.world.finale.pending and hero.world.traveller.destination == "yard", "return route"
	)
	hero.command("cancel_route")
	simulate(hero, 0.15)
	_expect(not hero.world.finale.active and not hero.world.finale.pending, "cancel invitation")
	if other:
		await _paired(hero, other)
		return
	await ending(hero)


func _fixture(hero: PlayerScreen) -> void:
	var save: Progress = hero.save
	save.caught.assign(range(9))
	save.seals.assign(School.TRIALS)
	save.beacons.assign([0, 1, 2])
	save.errands = true
	save.record = 17.36
	save.lake_best = 11.38
	save.race_best = 43.145
	save.aurora = true
	save.letter = true
	for award: String in School.AWARDS:
		if award != "letter":
			save.award(award)


func _to_court(hero: PlayerScreen) -> void:
	hero.press(&"journal", true)
	await _frames(3)
	_expect(hero.menu.has_action("finale") and hero.menu.focused == "finale", "default play action")
	hero.press(&"use", true)
	if hero.world.traveller.destination:
		_expect(follow(hero), "approach performers")
	else:
		simulate(hero, 0.1)
	_expect(hero.world.finale.active and not hero.menu.visible, "performance starts")


func ending(hero: PlayerScreen) -> void:
	var show: SevenLights = hero.world.finale
	var actor: SchoolActor = hero.world.traveller.hero
	await _to_court(hero)
	if not show.active:
		return
	_expect(
		show.cast.size() == 3 and not actor.visible and not hero.world.traveller.pet.visible,
		"only the cast"
	)
	var previous: int = hero.save.hero
	hero.press(&"hero", true)
	hero.press(&"map", true)
	hero.press(&"cast", true)
	_expect(previous == hero.save.hero and not hero.menu.visible, "cinematic input guard")
	var samples: Array[float] = [0.63, 2.38, 3.54, 5.23, 7.27, 10.43, 11.94, 13.71]
	for i: int in range(samples.size()):
		simulate(hero, samples[i] - show.elapsed)
		await _capture("seven_%d" % i)
		var count: int = 0
		for j: int in range(7):
			if samples[i] >= 3.15 + 0.238 * j:
				count += 1
		_expect(show.emitted == count, "sound and spark cues %d" % i)
		_expect(_tips(show), "three wand tips %d" % i)
		if i == 4:
			_expect(show._tail.count == 69 * 7, "all seven comets")
			_expect(show._leads.count == 10, "wand and star glow")
			_placements(show)
		if i == 7:
			_expect(show._tail.count == 0, "fading trails")
	_expect(show.active, "full length")
	simulate(hero, 14.73 - show.elapsed)
	_expect(show.active, "no premature end")
	hero.tick(0.03)
	await _capture("seven_prize")
	_check_portrait(hero)
	_expect(hero.menu.activity is NorthernStar and not show.active, "award page")
	_expect(
		actor.visible and hero.world.traveller.pet.visible and hero.world.effects.show_wand,
		"travellers restored"
	)
	_expect(
		(
			hero.world.camera.transform.is_equal_approx(show._view)
			and is_equal_approx(hero.world.camera.fov, show._field)
		),
		"restore exact camera"
	)
	hero.press(&"use", true)
	simulate(hero, 0.54)
	_expect(
		hero.save.hero == 2 and hero.save.hero_name() == "Ива" and not hero.menu.visible,
		"unlock Iva"
	)
	await _capture("seven_iva")
	var restored: Progress = Progress.decode(hero.save.encode(), hero.save.player)
	_expect(restored.hero == 2 and restored.has_all(), "third traveller survives reload")
	hero.press(&"pause", true)
	_expect(hero.menu.has_action("finale"), "replay in pause")
	hero.command("finale")
	simulate(hero, 0.47)
	await _frames(3)
	_expect(show.active, "play again in place")
	if not show.active:
		return
	var skip: Vector2 = hero.ui.hits.skip.get_center()
	hero.pointer_down(1, skip, true)
	hero.pointer_up(1, skip)
	_expect(
		not show.active and hero.menu.visible and hero.menu.page == "finale", "skip with finger"
	)
	hero.command("finale")
	simulate(hero, 2.19)
	hero.press(&"pause", true)
	_expect(not show.active and hero.menu.activity is NorthernStar, "replay then keyboard skip")
	hero.press(&"pause", true)
	hero.press(&"hero", true)
	_expect(hero.save.hero == 0 and not hero.menu.visible and actor.visible, "switch back")


func _placements(show: SevenLights) -> void:
	for index: int in range(show.cast.size()):
		var mark: Marker3D = show.set_design.actors[index]
		_expect(
			show.cast[index].global_position.is_equal_approx(mark.global_position),
			"mark %d" % index
		)
	var count: int = 0
	for index: int in range(7):
		var star: Vector3 = show._leads.multimesh.get_instance_transform(index + 3).origin
		if show._world.camera.is_position_in_frustum(star):
			count += 1
	_expect(count == 7, "seven lights fit view")


func _tips(show: SevenLights) -> bool:
	for i: int in range(show.cast.size()):
		var tip: Vector3 = show.cast[i].joint(&"arm_1_tip")
		if (
			show.tips[i].distance_to(tip) > 0.003
			or tip.distance_to(show.cast[i].global_position) < 0.6
		):
			return false
	return true


func _paired(hero: PlayerScreen, other: PlayerScreen) -> void:
	await _to_court(hero)
	if not hero.world.finale.active:
		return
	var initial: Vector2 = other.world.traveller.point
	other.controls.keys[&"up"] = true
	simulate(other, 1.1)
	other.controls.clear()
	simulate(hero, 6.45)
	await _capture("seven_and_walk")
	_expect(
		not other.world.finale.active and other.world.traveller.point.distance_to(initial) > 1,
		"walk during partner finale"
	)
	_fixture(other)
	other.save.award("letter")
	await _to_court(other)
	if not other.world.finale.active:
		return
	simulate(other, 1.05)
	await _capture("seven_together")
	_expect(
		absf(hero.world.finale.elapsed - other.world.finale.elapsed) > 4,
		"two independent timelines"
	)
	other.press(&"pause", true)
	await _capture("seven_selena")
	_check_portrait(other)
	other.command("iva")
	simulate(other, 0.3)
	_expect(other.save.hero == 2 and other.save.hero_name() == "Селена", "unlock Selena")
	_expect(hero.save.hero == 0 and hero.world.finale.active, "skip only one side")
	hero.press(&"pause", true)
	hero.command("close")
	_expect(not hero.menu.visible and hero.save.hero == 0, "award page may be dismissed")


func _check_portrait(hero: PlayerScreen) -> void:
	var ending: NorthernStar = hero.menu.activity as NorthernStar
	if not ending:
		_expect(false, "visible visitor")
		return
	var portrait: HeroMedallion = ending._portrait
	var pixels: Image = portrait.studio.get_texture().get_image()
	var samples: int = 0
	for x: int in range(48, 121, 12):
		for y: int in range(48, 121, 12):
			var pixel: Color = pixels.get_pixel(x, y)
			if pixel.a > 0.9 and pixel.r > 0.13:
				samples += 1
	print("Portrait rendered ", samples, "/49 in ", portrait.size)
	_expect(samples >= 30 and portrait.visible, "visitor portrait contains lit face")
	_expect(
		portrait.studio.render_target_update_mode == SubViewport.UPDATE_DISABLED,
		"portrait camera asleep"
	)
