extends "res://game/qa/towns.gd"


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var left: Neighbour = _arrive(player)
	if not left:
		return
	if game.players.size() == 2:
		var second: PlayerScreen = pupil(1)
		second.save.change_day(24)
		second.world.sync_season()
		var right: Neighbour = _arrive(second)
		if right:
			await _two_counters(player, second, left, right)
		return
	await _cycle(player, left)
	await _interrupt(player, left)
	await _clearance(player, left)


func _arrive(player: PlayerScreen) -> Neighbour:
	_city(player, RailJourney.FLOWERS)
	var ok: bool = journey(player, "town/tea", 60)
	simulate(player, 0.61)
	var master: Neighbour = player.world.locals.nearest
	_expect(
		ok and master and master.service and master.service.set_piece.available(),
		"tea set at the counter"
	)
	if not master or not master.service:
		return null
	master.service.seconds = 8
	simulate(player, 0.99)
	master.service.seconds = 0
	return master


func _gap(master: Neighbour) -> float:
	var rig: Skeleton3D = master.actor.rig
	var palm: Transform3D = rig.get_bone_global_pose(rig.find_bone("arm_0_hand"))
	var service: TeaSet = master.service.set_piece
	return rig.to_global(palm.origin).distance_to(service.hand)


func _closeup(player: PlayerScreen, master: Neighbour, tag: String) -> void:
	var tray: TeaSet = master.service.set_piece
	var view: Camera3D = player.world.camera
	var before: Transform3D = view.global_transform
	var fov: float = view.fov
	view.global_position = tray.to_global(Vector3(0.86, 0.92, 1.98))
	view.look_at(tray.to_global(Vector3(-0.15, 0.32, 0)))
	view.fov = 36
	await _capture(tag)
	view.global_transform = before
	view.fov = fov


func _cycle(player: PlayerScreen, master: Neighbour) -> void:
	var tea: TeaSet = master.service.set_piece
	var peak: float = 0
	var held: int = 0
	var running: int = 0
	var stream_error: float = 0
	var max_speed: float = 0
	var counter: Node3D = master.post.get_parent_node_3d()
	var border: float = -INF
	var accessible: bool = true
	for i: int in range(482):
		var before: Vector3 = master.actor.global_position
		player.tick(1.0 / 60)
		var after: Vector3 = master.actor.global_position
		max_speed = maxf(before.distance_to(after) * 60, max_speed)
		border = maxf(counter.to_local(after).z, border)
		accessible = accessible and player.world.locals.nearest == master
		if tea.lifted > 0:
			peak = maxf(_gap(master), peak)
			held += 1
		if tea.drink.visible:
			var drop: Vector3 = tea.stream.get_shader_parameter("drop")
			stream_error = maxf(
				tea.drink.to_global(drop).distance_to(tea.stream_end.global_position), stream_error
			)
			stream_error = maxf(tea.drink.global_position.distance_to(tea.nozzle), stream_error)
			running += 1
		match i:
			20:
				await _capture("tea_stand")
			123:
				await _closeup(player, master, "tea_grasp")
			161:
				await _closeup(player, master, "tea_lift")
			222:
				await _capture("tea_counter")
				await _closeup(player, master, "tea_pour")
			346:
				await _closeup(player, master, "tea_lower")
			454:
				await _capture("tea_finished")
	print(
		"TEA hand ",
		peak,
		" stream ",
		stream_error,
		" ticks ",
		held,
		"/",
		running,
		" speed ",
		max_speed,
		" border ",
		border
	)
	_expect(accessible, "can speak throughout service")
	_expect(peak < 0.035 and held > 200, "palm at the moving handle")
	_expect(running > 72 and stream_error < 0.002, "tea from the spout into the same cup")
	_expect(border < -0.39 and max_speed < 1.8, "stay behind the counter")
	_expect(
		tea.pot.art.transform.is_equal_approx(Transform3D.IDENTITY) and not tea.drink.visible,
		"put pot down"
	)


func _interrupt(player: PlayerScreen, master: Neighbour) -> void:
	var tea: TeaSet = master.service.set_piece
	master.service.seconds = 0
	simulate(player, 3.8)
	_expect(tea.drink.visible, "pour before conversation")
	player.press(&"use", true)
	simulate(player, 0.145)
	_expect(
		tea.lifted > 0.95 and master.actor.grasp > 0.98 and not tea.drink.visible,
		"stop pouring before releasing"
	)
	simulate(player, 0.59)
	await _capture("tea_greeting")
	_expect(
		player.world.in_dialogue() and master.actor.grasp == 0 and tea.lifted == 0,
		"serve a visitor"
	)
	player.command("close")
	simulate(player, 1.48)
	_expect(
		(
			master.actor.global_position.distance_to(master.post.global_position) < 0.04
			and not tea.drink.visible
		),
		"return to work"
	)
	master.service.seconds = 0
	simulate(player, 3.86)
	player.press(&"use", true)
	simulate(player, 0.09)
	player.command("close")
	simulate(player, 0.73)
	_expect(
		tea.lifted == 0 and master.actor.grasp == 0 and not tea.drink.visible,
		"finish lowering on early exit"
	)


func _two_counters(left: PlayerScreen, right: PlayerScreen, a: Neighbour, b: Neighbour) -> void:
	simulate(left, 3.87)
	simulate(right, 1.07)
	var one: TeaSet = a.service.set_piece
	var two: TeaSet = b.service.set_piece
	_expect(
		one.drink.visible and not two.drink.visible and a.actor.grasp == 1 and b.actor.grasp == 0,
		"distinct work cycles"
	)
	await _capture("tea_pair")
	left.press(&"use", true)
	simulate(left, 0.92)
	simulate(right, 2.77)
	_expect(
		not one.drink.visible and two.drink.visible and a.actor.grasp == 0 and b.actor.grasp == 1,
		"only the speaker stops pouring"
	)
	_expect(_gap(b) < 0.035, "second visitor sees the same hand contact")
	await _capture("tea_pair_speaking")


func _clearance(player: PlayerScreen, master: Neighbour) -> void:
	var tea: TeaSet = master.service.set_piece
	var body: MeshInstance3D = tea.pot.art.get_child(0) as MeshInstance3D
	var faces: PackedVector3Array = body.mesh.get_faces()
	for time: float in [0.12, 0.56, 0.74, 0.93, 1.12, 1.38, 1.94, 2.4, 3.8, 5.6, 6.85]:
		master.service.seconds = 8
		simulate(player, 1.4)
		master.service.seconds = 0
		simulate(player, time)
		player.press(&"use", true)
		var clear: bool = player.world.in_dialogue()
		var grip: float = 0
		for i: int in range(42):
			player.tick(1.0 / 60)
			if tea.lifted > 0.0:
				grip = maxf(grip, _gap(master))
			if i in [28, 35, 41]:
				var eye: Vector3 = body.to_local(player.world.camera.global_position)
				for key: StringName in [&"mouth", &"eyes"]:
					for offset: Vector3 in [
						Vector3.ZERO,
						Vector3(0.084, -0.047, -0.023),
						Vector3(-0.084, -0.047, -0.023)
					]:
						var face: Vector3 = body.to_local(master.actor.joint(key, offset))
						for j: int in range(0, faces.size(), 3):
							if (
								Geometry3D.segment_intersects_triangle(
									eye, face, faces[j], faces[j + 1], faces[j + 2]
								)
								!= null
							):
								clear = false
								break
		_expect(grip < 0.035 and clear, "unobstructed portrait at %.2f (gap %.3f)" % [time, grip])
		if not clear or time in [0.74, 0.93, 1.12, 3.8]:
			await _capture("greeting_%03d" % roundi(100 * time))
		player.command("close")
		simulate(player, 0.96)
