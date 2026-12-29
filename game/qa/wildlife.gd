extends SchoolProbe


func exercise() -> void:
	for slot: int in range(game.players.size()):
		var player: PlayerScreen = pupil(slot)
		var stage: Stage = player.world
		player.ui.hide()
		var hare: HareWalk = stage.wildlife.hares[2]
		player.save.change_day(0 if not slot else 21)
		stage.sync_season()
		var visitor: Vector2 = hare.home + Vector2(-1.4, 1.45)
		stage.traveller.place(visitor)
		simulate(player, 0.2)
		_expect(hare.startled and hare.jumping and hare.site.leap > 0.94, "react and leap")
		_expect(
			hare.point.distance_to(visitor) > hare.home.distance_to(visitor),
			"increase escape distance"
		)
		_expect(hare.site.season == School.season(player.save.day), "independent coat")
		_focus_hare(stage, hare)
	await _capture("hare_leap" + str(game.players.size()))
	for player: PlayerScreen in game.players:
		var stage: Stage = player.world
		var hare: HareWalk = stage.wildlife.hares[2]
		var rig: Skeleton3D = hare.site.joints.rig
		var before: Vector3 = rig.global_position
		var body: MeshInstance3D = rig.get_child(0)
		var mesh: Mesh = body.mesh
		var foot: Transform3D = rig.get_bone_pose(hare.site.joints.bones[&"leg_0_front"])
		var coat: String = "winter" if hare.site.season == "autumn" else "summer"
		hare.advance(stage.time, 0, stage.traveller.hero.position, coat)
		_expect(
			rig == hare.site.joints.rig and before == rig.global_position, "same skeleton mid-leap"
		)
		_expect(
			(
				mesh != body.mesh
				and foot.is_equal_approx(rig.get_bone_pose(hare.site.joints.bones[&"leg_0_front"]))
			),
			"keep pose while changing colour"
		)
		player.save.change_day(21 if not player.save.player else 63)
		stage.sync_season()
		simulate(player, 0.22)
		_expect(not hare.jumping and hare.site.leap == 0, "land on paws")
		_focus_hare(stage, hare)
	await _capture("hare_ground" + str(game.players.size()))
	for player: PlayerScreen in game.players:
		var world: Stage = player.world
		var path: OwlPatrol = world.wildlife.patrols[0]
		var focus: Vector3 = path.curve.get_point_position(7)
		var time: float = path.curve.get_closest_offset(focus) / path.speed
		path.fly(time, world.traveller.hero.position)
		var bird: Joints = path.flock[0]
		var previous: Quaternion = bird.rotation(&"wing_0_tip")
		var at: Vector3 = bird.rig.global_position
		path.fly(time + 0.16, world.traveller.hero.position)
		_expect(bird.rig.global_position.distance_to(at) > 1.4, "fly a patrol")
		_expect(not previous.is_equal_approx(bird.rotation(&"wing_0_tip")), "flex the feather tips")
		_expect(path.flock[1].rig.visible and path.flock[2].rig.visible, "two companions")
		var side: float = -1 if player.save.player else 1
		var center: Vector3 = bird.rig.to_global(Vector3(0, 0.27, 0.78))
		world.camera.global_position = bird.rig.to_global(Vector3(2.45 * side, 0.63, -3.86))
		world.camera.look_at(center)
	await _capture("owls" + str(game.players.size()))
	for player: PlayerScreen in game.players:
		var world: Stage = player.world
		var pitch: Dictionary = game.session.paths.site("pitch")
		world.traveller.place(SchoolPaths.flat(School.point(pitch)))
		simulate(player, 0.2)
		_expect(not world.wildlife.hares[2].site.joints.rig.visible, "distant hares hidden")
		_expect(not world.wildlife.patrols[0].flock[0].rig.visible, "distant owls hidden")


func _focus_hare(world: Stage, hare: HareWalk) -> void:
	var rabbit: Skeleton3D = hare.site.joints.rig
	var point: Vector3 = rabbit.global_position + Vector3.UP * (0.39 + 0.26 * hare.site.leap)
	world.camera.global_position = rabbit.to_global(
		Vector3(0.94, 0.64 + 0.33 * hare.site.leap, -1.05)
	)
	world.camera.look_at(point)
