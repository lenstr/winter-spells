extends SchoolProbe


## Reuse the live cave, skinning, light and hit tests for close-ups that
## are otherwise visible only briefly during an incoming strike.
func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	player.command("travel_day/21")
	player.save.friendship = "dive"
	player.save.rescue = "crabs"
	stage.friends.refresh()
	stage.traveller.place(SchoolPaths.flat(stage.friends.pool.global_position), -1.86)
	simulate(player, 0.55)
	player.press(&"use", true)
	simulate(player, 1.55)
	var dive: LakeDive = stage.depths
	_expect(dive.below, "enter lake")
	var grotto: MoonGrotto = dive.mission.scene
	player.ui.hide()
	stage.traveller.hero.hide()
	grotto.show()
	for creature: ReefFoe in grotto.crab_area.actors:
		creature.show()
		await _pose(stage, creature, 0.8, 0, "shell_" + str(creature.species))
		await _pose(stage, creature, 1.27, 1, "claws_" + str(creature.species))
		creature.hide()
	var shark: ReefFoe = grotto.shark_area.actors[0]
	shark.show()
	await _pose(stage, shark, 0.63, 0, "reef_shark")
	await _pose(stage, shark, 1.24, 1, "teeth")


func _pose(stage: Stage, creature: ReefFoe, time: float, attack: float, id: String) -> void:
	var lens: Camera3D = stage.camera
	creature.animate(time, attack, 0.0)
	var shark: bool = creature.species == 3
	var front: Vector3 = Vector3(0.39, 0.47, 3.2)
	if shark:
		front = Vector3(4.5, 1.1, 5.2) if attack == 0 else Vector3(0.5, 0.4, 5.45)
	var centre: Vector3 = creature.aim()
	lens.global_position = centre + creature.global_basis * front
	lens.look_at(centre + Vector3.UP * 0.12)
	lens.fov = 43 if lens.get_viewport().get_visible_rect().size.aspect() > 1 else 82
	_expect(creature.is_visible_in_tree() and lens.is_position_in_frustum(centre), "visible " + id)
	var ray: Vector3 = lens.global_position.direction_to(centre)
	_expect(creature.intersect(lens.global_position, ray).is_finite(), "hit " + id)
	await _capture(id)
