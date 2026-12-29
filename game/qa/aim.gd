extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	for hero: PlayerScreen in game.players:
		simulate(hero, 0.65)
	await _capture("ready")
	await _lights(player, other)
	await _stars(player, other)
	await _props(player)


func _lights(player: PlayerScreen, other: PlayerScreen) -> void:
	var stage: Stage = player.world
	var available: Array[Lanterns.Lamp] = []
	var cold: int = -1
	var seen: Dictionary[WorldPiece,bool] = {}
	for lamp: Lanterns.Lamp in stage.lights.lights:
		if not lamp.piece or seen.has(lamp.piece):
			continue
		var point: Vector2 = stage.project(lamp.at, player.size)
		if not Rect2(Vector2(15, 100), player.size - Vector2(30, 180)).has_point(point):
			continue
		if not player.ui.action_at(point).is_empty():
			continue
		var start: int = Time.get_ticks_usec()
		var hit: WandAim = stage.pick(stage.camera.unproject_position(lamp.at), false)
		cold = maxi(cold, Time.get_ticks_usec() - start)
		if hit.kind != WandAim.Target.LAMP or stage.lights.lights[hit.index] != lamp:
			continue
		seen[lamp.piece] = true
		available.append(lamp)
		if available.size() <= 12:
			print("VISIBLE ", lamp.piece.name, " ", point, " radius=", hit.size)
	_expect(available.size() >= 3, "three visible lamps")
	if available.is_empty():
		return
	var targets: Array[Lanterns.Lamp] = []
	for name: String in ["West1", "Staircase", "LanternTree"]:
		for candidate: Lanterns.Lamp in available:
			if candidate.piece.name == name:
				targets.append(candidate)
				break
	for lamp: Lanterns.Lamp in available:
		if targets.size() < 3 and lamp not in targets:
			targets.append(lamp)
	print("LAMPS ", available.size(), " available in the viewport")
	_profile_aim(stage, targets, cold)
	for lamp: Lanterns.Lamp in targets:
		var point: Vector2 = stage.project(lamp.at, player.size)
		var aim: WandAim = _hover(player, point)
		_expect(aim and aim.kind == WandAim.Target.LAMP, "gold corners on " + lamp.piece.name)
		if lamp == targets[0]:
			await _capture("point")
			await _block(player, lamp)
		player.pointer_down(-1, point, false)
		_expect(not player.ui.reticle.target, "press hides reticle")
		player.pointer_up(-1, point)
		_expect(lamp.active, "light stays on before arrival")
		simulate(player, 0.77)
		_expect(not lamp.active, "extinguish " + lamp.piece.name)
		if other:
			_expect(_same_state(other, lamp, false), "partner sees extinguished light")
		print("HIT ", lamp.piece.name, " screen ", point)
	await _capture("dark")
	var first: Lanterns.Lamp = targets[0]
	var tapped: Vector2 = stage.project(first.at, player.size)
	player.pointer_down(6, tapped, true)
	player.pointer_up(6, tapped)
	simulate(player, 1.31)
	await _capture("relight")
	_expect(first.active and player.save.caught.is_empty(), "tap relights only the lamp")
	for lamp: Lanterns.Lamp in targets.slice(1):
		_expect(not lamp.active, "neighbour stays dark")
		game.session.toggle_lamp(lamp.key)
	if other:
		_expect(_same_state(other, first, true), "other screen sees touch")


func _profile_aim(stage: Stage, targets: Array[Lanterns.Lamp], cold: int) -> void:
	var durations: Array[int] = []
	for i: int in range(240):
		var index: int = i % targets.size()
		var point: Vector2 = stage.camera.unproject_position(targets[index].at)
		var offset: Vector2 = Vector2.from_angle(i * 0.213) * float(i % 24)
		var instant: int = Time.get_ticks_usec()
		stage.pick(point + offset, i % 4 == 0)
		durations.append(Time.get_ticks_usec() - instant)
	durations.sort()
	print(
		"AIM_US lamps=",
		stage.lights.lights.size(),
		" cold=",
		cold,
		" median=",
		durations[120],
		" p95=",
		durations[227],
		" max=",
		durations[-1]
	)


func _same_state(player: PlayerScreen, source: Lanterns.Lamp, on: bool) -> bool:
	for lamp: Lanterns.Lamp in player.world.lights.lights:
		if lamp.key.is_equal_approx(source.key):
			return lamp.active == on
	return false


func _block(player: PlayerScreen, lamp: Lanterns.Lamp) -> void:
	var stage: Stage = player.world
	var wall: StaticBody3D = StaticBody3D.new()
	wall.collision_layer = 2
	wall.collision_mask = 0
	var volume: CollisionShape3D = CollisionShape3D.new()
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = Vector3.ONE * 0.71
	volume.shape = shape
	wall.add_child(volume)
	stage.add_child(wall)
	wall.position = stage.camera.position.lerp(lamp.at, 0.54)
	await game.get_tree().physics_frame
	await game.get_tree().physics_frame
	var point: Vector2 = stage.camera.unproject_position(lamp.at)
	_expect(stage.lights.pick(stage.camera, point, false) != lamp, "wall blocks bulb")
	wall.queue_free()
	await game.get_tree().physics_frame
	await game.get_tree().physics_frame
	_expect(stage.lights.pick(stage.camera, point, false) == lamp, "clear view restores bulb")


func _hover(player: PlayerScreen, point: Vector2) -> WandAim:
	game._pointer(-1, player.position + point, false, true)
	simulate(player, 0.08)
	return player.ui.reticle.target


func _stars(player: PlayerScreen, other: PlayerScreen) -> void:
	var stage: Stage = player.world
	var spot: Vector2 = Vector2.INF
	var index: int = -1
	var delta: float = INF
	for i: int in range(stage.stars.size()):
		var point: Vector2 = stage.project(stage.stars[i].position, player.size)
		var distance: float = point.distance_to(player.size * 0.5)
		if (
			not Rect2(Vector2.ZERO, player.size).has_point(point)
			or player.ui.action_at(point)
			or distance >= delta
		):
			continue
		spot = point
		delta = distance
		index = i
	_expect(index >= 0, "star in view")
	if index < 0:
		return
	var hit: WandAim = _hover(player, spot)
	_expect(hit and hit.kind == WandAim.Target.STAR and hit.index == index, "precise target")
	await _capture("star_aim")
	if other:
		_hover(other, other.size * 0.5)
		_expect(not player.ui.reticle.target, "leave other half")
		_hover(player, spot)
		_expect(not other.ui.reticle.target, "move back to first")
	player.pointer_down(-1, spot, false)
	player.pointer_up(-1, spot)
	simulate(player, 0.86)
	_expect(index in player.save.caught and not player.ui.reticle.target, "accurate cast")
	if other:
		_expect(other.save.caught.is_empty(), "only first catches star")
	await _capture("caught_star")


func _props(player: PlayerScreen) -> void:
	for room: String in ["bells", "hall", "stars"]:
		_expect(journey(player, "to/" + room), "reach " + room)
		simulate(player, 0.47)
		await _frames(3)
		var stage: Stage = player.world
		var closest: float = INF
		var spot: Vector2 = Vector2.INF
		for prop: EnchantedProp in stage.clock.room.targets:
			var projected: Vector2 = stage.project(prop.aim(), player.size)
			if not Rect2(Vector2.ZERO, player.size).has_point(projected):
				continue
			var distance: float = projected.distance_to(player.size * 0.5)
			if distance < closest and player.ui.action_at(projected).is_empty():
				closest = distance
				spot = projected
		_expect(spot.is_finite(), "visible " + room)
		if not spot.is_finite():
			continue
		var hit: WandAim = _hover(player, spot)
		_expect(hit and hit.kind == WandAim.Target.PROP, "hover " + room)
		if not hit:
			continue
		await _capture("aim_" + room)
		var prop: EnchantedProp = stage.clock.room.targets[hit.index]
		var current: Vector2 = stage.project(prop.aim(), player.size)
		if room == "bells":
			var yaw: float = stage.traveller.yaw
			player.pointer_down(-1, current, false)
			player.pointer_move(-1, current + Vector2(75, 24))
			player.pointer_up(-1, current + Vector2(75, 24))
			_expect(
				not player.ui.reticle.target and absf(stage.traveller.yaw - yaw) > 0.21,
				"orbit without cast"
			)
			_expect(prop.impulse > 1.0, "no accidental note")
		elif room == "hall":
			player.pointer_down(-1, current, false)
			player.pointer_up(-1, current)
			_expect(prop.impulse < 0.01, "moving book flies on click")
		else:
			player.command("pause")
			simulate(player, 0.08)
			_expect(not player.ui.reticle.target, "hidden during pause")
			player.command("close")
