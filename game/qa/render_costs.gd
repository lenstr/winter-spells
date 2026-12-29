extends SchoolProbe

## Diagnostic only. Change one renderer input at a time in a frozen copy of
## the actual scene. These deltas illuminate large changes, not additive costs.
var _restore: Dictionary[Node3D,bool] = {}


func exercise() -> void:
	for i: int in range(game.players.size()):
		var player: PlayerScreen = pupil(i)
		simulate(player, 0.68)
	if game.players.size() == 2:
		pupil().world.refresh_partner(pupil(1).world)
		pupil(1).world.refresh_partner(pupil().world)
	await _frames(55)
	if "--torches" in OS.get_cmdline_user_args():
		await _first_use()
		return
	if "--layers" not in OS.get_cmdline_user_args():
		for task: String in [
			"rest", "all", "ui", "walk", "nearby", "stars", "partners", "effects", "all"
		]:
			await _simulate(task)
	if "--simulation" in OS.get_cmdline_user_args():
		return
	var layers: Array[String] = [
		"full",
		"shadow",
		"split",
		"light",
		"fx",
		"scene",
		"actors",
		"valley",
		"academy",
		"wings",
		"architecture",
		"decor",
		"full"
	]
	if "--layers" in OS.get_cmdline_user_args():
		layers.assign(
			[
				"full",
				"hud",
				"scene",
				"actors",
				"valley",
				"architecture",
				"decor",
				"halos",
				"sky",
				"panels",
				"static",
				"full"
			]
		)
	for label: String in layers:
		for player: PlayerScreen in game.players:
			_toggle(player, label, false)
		await _frames(11)
		var total: float = 0.0
		var calls: int = 0
		var count: int = 0
		var previous: int = Time.get_ticks_usec()
		var frames: int = 82
		for i: int in range(frames):
			await RenderingServer.frame_post_draw
			var stamp: int = Time.get_ticks_usec()
			total += (stamp - previous) * 0.001
			previous = stamp
			calls += int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
			count += int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
		print(
			"RENDER_COST ",
			label,
			(
				" %.3f ms · %d draws · %d primitives"
				% [total / frames, roundi(calls / float(frames)), roundi(count / float(frames))]
			)
		)
		for player: PlayerScreen in game.players:
			_toggle(player, label, true)
		for node: Node3D in _restore:
			node.visible = _restore[node]
		_restore.clear()


func _hide(node: Node3D) -> void:
	_restore[node] = node.visible
	node.hide()


func _toggle(player: PlayerScreen, label: String, reset: bool) -> void:
	var world: Stage = player.world
	match label:
		"hud":
			player.ui.visible = reset
		"halos":
			world.lights.halos.visible = reset
		"sky":
			world.ambiance.environment.background_mode = (
				Environment.BG_SKY if reset else Environment.BG_COLOR
			)
		"panels":
			player.viewport.render_target_update_mode = (
				SubViewport.UPDATE_ALWAYS if reset else SubViewport.UPDATE_DISABLED
			)
		"static":
			if not reset:
				for district: Campus in world.zones:
					_hide(district)
		"shadow":
			world.sun.shadow_enabled = reset
		"split":
			world.sun.directional_shadow_mode = (
				DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
				if reset
				else DirectionalLight3D.SHADOW_ORTHOGONAL
			)
		"light":
			world.lights.visible = reset
			world.rim.visible = reset
		"fx":
			world.ambiance.environment.glow_enabled = reset
		"scene":
			world.court.visible = reset
		"valley":
			world.valley.visible = reset
		"academy":
			world.academy.visible = reset
		"wings":
			world.wings.visible = reset
		"actors":
			if not reset:
				for person: SchoolActor in world.people:
					_hide(person)
		"architecture":
			var stone: Node3D = world.court.get_node("Architecture")
			stone.visible = reset
		"decor":
			if not reset:
				for child: Node in world.court.get_children():
					if child is Node3D and child.name != &"Architecture":
						var decoration: Node3D = child
						_hide(decoration)


func _simulate(task: String) -> void:
	var frames: int = 82
	var elapsed: int = 0
	var logic: int = 0
	for i: int in range(frames + 9):
		var start: int = Time.get_ticks_usec()
		var delta: float = 1.0 / 60
		if task == "all":
			game._process(delta)
		else:
			for player: PlayerScreen in game.players:
				var stage: Stage = player.world
				match task:
					"ui":
						player.ui.tick(delta)
					"walk":
						stage.traveller.walk(delta)
					"nearby":
						stage._crowd(delta)
					"stars":
						stage._update_stars()
					"partners":
						if game.players.size() == 2:
							stage.refresh_partner(game.players[1 - player.save.player].world)
					"effects":
						stage.lights.around(stage.camera.position, stage.time, false)
						stage.effects.advance(delta, stage.traveller.hero)
						stage.contact.update(stage)
						stage.errands.advance(delta)
						stage.buildings.update(delta)
						stage.lake.update(stage, delta)
		var total: int = Time.get_ticks_usec() - start
		await RenderingServer.frame_post_draw
		if i >= 9:
			elapsed += Time.get_ticks_usec() - start
			logic += total
	print(
		(
			"SIMULATION_COST %s %.3f ms · script %.3f ms"
			% [task, elapsed * 0.001 / frames, logic * 0.001 / frames]
		)
	)


## Split the first cast into the initial activation of each renderer
## feature. Never use these per-feature deltas as whole-frame profiling.
func _first_use() -> void:
	var player: PlayerScreen = game.players[0]
	var stage: Stage = player.world
	var actor: SchoolActor = stage.traveller.hero
	var effects: Conjuring = stage.effects
	var room: WorldPiece = stage.wings.get_node("Skyways/Bridge_grove")
	game.session.clock = 600
	var start: int = Time.get_ticks_usec()
	player.save.change_day(21)
	stage.sync_season()
	await _cost("season", start)
	start = Time.get_ticks_usec()
	stage.traveller.place(
		SchoolPaths.flat(room.to_global(Vector3(0, 0, -6.41))), room.global_rotation.y
	)
	stage.traveller.tilt = -0.08
	print("FIRST move script ", (Time.get_ticks_usec() - start) * 0.001)
	start = Time.get_ticks_usec()
	player.tick(1.0 / 60)
	await _cost("gallery", start)
	simulate(player, 1.22)
	await _frames(8)
	var point: Vector2 = Vector2(player.viewport.size) * Vector2(0.31, 0.49)
	for pass_index: int in range(2):
		var label: String = str(pass_index + 1)
		start = Time.get_ticks_usec()
		var hit: SpellImpact = stage.free_cast(point)
		print("IMPACT ", room.to_local(hit.point()), " normal ", hit.normal)
		effects.cast(actor, hit.hotspot(), Conjuring.BLUE, Callable(), 0.45, hit)
		player.tick(1.0 / 60)
		effects._torch.hide()
		effects.traces.hide()
		await _cost(label + "_motes", start)
		start = Time.get_ticks_usec()
		effects.traces.show()
		await _cost(label + "_ribbon", start)
		start = Time.get_ticks_usec()
		effects._torch.show()
		await _cost(label + "_light", start)
		start = Time.get_ticks_usec()
		effects.advance(0.335, actor)
		await _cost(label + "_wall", start)
		start = Time.get_ticks_usec()
		player.tick(0.114)
		await _cost(label + "_flash", start)
		simulate(player, 1.52)
		await _frames(7)


func _cost(label: String, start: int) -> void:
	var script_ms: float = 0.001 * (Time.get_ticks_usec() - start)
	var draw_ms: PackedFloat64Array = []
	for i: int in range(4):
		var since: int = Time.get_ticks_usec()
		await RenderingServer.frame_post_draw
		draw_ms.append(snappedf((Time.get_ticks_usec() - since) * 0.001, 0.01))
	print(
		"FIRST ",
		label,
		" script ",
		snappedf(script_ms, 0.01),
		" draw ",
		draw_ms,
		" calls ",
		Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),
		" programs ",
		Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_DRAW)
	)
