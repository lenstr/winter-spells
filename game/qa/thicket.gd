extends SchoolProbe

var _bag: Belongings = Belongings.new()


func exercise() -> void:
	novice = true
	var player: PlayerScreen = pupil()
	var world: Stage = player.world
	var quest: ThicketQuest = world.thicket
	var walker: Traveller = world.traveller
	player.command("travel_day/4")
	simulate(player, 0.1)
	_expect(not quest.trees and not world.airschool.can_summon("broom"), "before 6 September")
	player.command("travel_day/5")
	simulate(player, 0.1)
	_expect(quest.trees and quest.trees.get_child_count() == 22, "trees under the viaduct")
	player.command("journal")
	_expect(player.menu.has_action("thicket-guide"), "diary offers the new story")
	if not _expect_walk(player, "thicket-guide", "follow arrows from school to the arches"):
		return
	simulate(player, 1.24)
	_expect(quest.lada and quest.mark.visible and player.hint().contains("Лада"), "Lada runs up")
	await _capture("thicket_lada")
	if not await _lada(player):
		return
	if not await _fly(player):
		return
	if not await _woods(player):
		return
	_expect(walker.destination.is_empty() and not quest.mark.visible, "arrows stop at arches")
	_expect(not quest.hint() and quest.hat.visible, "search on foot without a marked item")
	await _capture("thicket_arches")
	walker.place(ThicketQuest.ROOTS + Vector2(1.11, -1.19), PI)
	walker.tilt = 0.38
	simulate(player, 0.81)
	_expect(player.hint().contains("шляпку"), "red hat at the roots")
	await _capture("thicket_hat")
	var cursor: Vector2 = world.camera.unproject_position(quest.hat.global_position)
	_expect(quest.tap(player, cursor), "tap the hat")
	_expect(_owns(player, "Шляпка гнома") and not quest.hat.visible, "hat in inventory")
	_check_save(player, "return")
	if not _expect_walk(player, "", "back to the gnome"):
		return
	player.press(&"use", true)
	simulate(player, 0.72)
	_expect(player.menu.has_action("thicket-secret") and quest.gnome.hat.visible, "put on hat")
	await _capture("thicket_thanks")
	player.command("thicket-secret")
	_expect(player.menu.description.contains("проболтался"), "hint about the underground world")
	player.command("close")
	simulate(player, 2.45)
	_expect(not quest.gnome.visible and not quest.trees, "gnome runs away and trees disappear")
	_expect(not _owns(player, "Шляпка гнома") and not _owns(player, "Метла Лады"), "items returned")
	_expect(not world.airschool.can_summon("broom"), "no flying skill earned from a loan")
	_expect(player.save.knows("mole"), "mole spell earned")
	_check_save(player, "done")
	await _glades(player)


func _glades(player: PlayerScreen) -> void:
	var forest: ForbiddenForest = player.world.forest
	var paths: SchoolPaths = player.world.context.paths
	var trail: Path3D = player.world.valley.get_node("ForbiddenForest/Восточный лес/Тропа светлячков")
	var open: bool = true
	for point: Vector3 in trail.curve.get_baked_points():
		if not paths.can_step(SchoolPaths.flat(trail.to_global(point))):
			open = false
			break
	_expect(open, "the entire new path winds clear of the trunks")
	player.command("journal")
	_expect(player.menu.has_action("forest-lights"), "three forest lights in the journal")
	for i: int in range(3):
		var key: String = "forest-lights" if i == 0 else ""
		if not _expect_walk(player, key, "follow path to clearing %d" % i):
			return
		_expect(forest.lights.nearby == i and player.hint() == ForestLights.ACTIONS[i], "glade action")
		_expect(paths.altitude(player.world.traveller.point) >= 28, "safe flight over the trees")
		player.press(&"use", true)
		simulate(player, 0.62)
		_expect(player.save.grove_lights.has(i), "awakened clearing %d" % i)
		await _capture("thicket_glade%d" % i)
	player.press(&"use", true)
	var saved: Progress = Progress.decode(player.save.encode(), 0)
	_expect(saved.grove_lights == [0, 1, 2], "three saved lights, no duplicates")


func _check_save(player: PlayerScreen, expected: String) -> void:
	var save: Progress = Progress.decode(player.save.encode(), 0)
	_expect(save.thicket == expected, "save stage " + expected)
	_expect(save.borrowed_broom == player.save.borrowed_broom, "save loan " + expected)
	_expect(save.knows("mole") == (expected == "done"), "spell only at the end")


func _owns(player: PlayerScreen, name_now: String) -> bool:
	_bag.refresh(player.save)
	for item: Belongings.Item in _bag.items:
		if item.title == name_now:
			return true
	return false


func _expect_walk(player: PlayerScreen, key: String, message: String) -> bool:
	if key:
		player.command(key)
	var ok: bool = follow(player, 86)
	_expect(ok, message)
	return ok


func _refuse(player: PlayerScreen, stage: String) -> void:
	_expect(player.menu.has_action("close"), "can decline " + stage)
	player.command("close")
	simulate(player, 0.65)
	_expect(player.save.thicket == stage and not player.menu.visible, "decline " + stage)
	player.press(&"use", true)


func _lada(player: PlayerScreen) -> bool:
	var quest: ThicketQuest = player.world.thicket
	if not quest.lada:
		return false
	player.press(&"use", true)
	simulate(player, 0.81)
	_expect(player.menu.description.contains(" одна "), "girl greeting")
	await _capture("thicket_question")
	player.command("thicket-ask")
	_expect(player.menu.description.contains("фиолетовую"), "loan offered")
	player.save.hero = 1
	player.save.broom = true
	_refuse(player, "canopy")
	_expect(player.menu.description.contains(" один "), "boy greeting")
	player.command("thicket-ask")
	_expect(not player.menu.description.contains("фиолетовую"), "already owns a broom")
	player.save.broom = false
	player.save.learn("griffin")
	_refuse(player, "canopy")
	player.command("thicket-ask")
	_expect(not player.menu.description.contains("фиолетовую"), "griffin can fly instead")
	player.save.hero = 0
	player.save.skills.erase("griffin")
	_refuse(player, "canopy")
	player.command("thicket-ask")
	player.command("thicket-accept")
	_expect(_owns(player, "Метла Лады") and not player.save.broom, "temporary broom only")
	_check_save(player, "flight")
	return _expect_walk(player, "", "walk out from beneath the bridge")


func _fly(player: PlayerScreen) -> bool:
	var pilot: Pilot = player.world.flight
	var walker: Traveller = player.world.traveller
	player.ui.spells.refresh(player.world)
	_expect("broom" in player.ui.spells.slots, "broom on the spell bar")
	player.command("broom")
	simulate(player, 1.3)
	_expect(pilot.active and pilot.mount.broom_id == "lada", "summon the violet broom")
	_expect(walker.destination == "thicket-scout", "arrows to the field")
	await _capture("thicket_broom")
	player.controls.keys[&"guide"] = true
	for frame: int in range(960):
		player.tick(1.0 / 60)
		if player.save.thicket == "centaur":
			break
	simulate(player, 0.5)
	_check_save(player, "centaur")
	_expect(walker.destination == "thicket-yar", "forest cry redirects the flight")
	await _capture("thicket_cry")
	return _expect_walk(player, "", "land near Yar and walk up to him")


func _woods(player: PlayerScreen) -> bool:
	var quest: ThicketQuest = player.world.thicket
	simulate(player, 0.63)
	_expect(quest.mark.visible and player.hint().contains("Яр"), "Yar is marked")
	await _capture("thicket_yar")
	player.press(&"use", true)
	_refuse(player, "centaur")
	if not _expect_walk(player, "thicket-accept", "walk off the trail to the gnome"):
		return false
	simulate(player, 0.71)
	_check_save(player, "gnome")
	_expect(quest.mark.visible and not quest.gnome.hat.visible, "bareheaded gnome")
	await _capture("thicket_gnome")
	player.press(&"use", true)
	simulate(player, 0.85)
	_expect(player.menu.description.contains("А-а-а"), "gnome panics")
	await _capture("thicket_panic")
	player.command("thicket-gasp")
	simulate(player, 0.87)
	await _capture("thicket_gasp")
	_refuse(player, "gnome")
	_expect(player.menu.has_action("thicket-gasp"), "same scene after refusal")
	player.command("thicket-gasp")
	player.command("thicket-accept")
	_check_save(player, "hat")
	return _expect_walk(player, "", "arrows back to the arches")
