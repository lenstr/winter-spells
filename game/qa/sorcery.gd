extends SchoolProbe

## Snow outside the arches, soft local shadows, an actual wand strike on a
## stone face and a pair of torches that can be extinguished independently.
var player: PlayerScreen
var other: PlayerScreen
var stage: Stage
var walker: Traveller
var camera: Camera3D
var gallery: WorldPiece
var sconce: WallTorch
var far_lamp: WallTorch
var view_angle: float


func exercise() -> void:
	player = pupil()
	player.ui.hide()
	stage = player.world
	walker = stage.traveller
	camera = stage.camera
	gallery = stage.wings.get_node("Skyways/Bridge_grove")
	sconce = gallery.get_node("Левый факел")
	far_lamp = gallery.get_node("Правый факел")
	player.save.change_day(21)
	stage.sync_season()
	game.session.clock = 600
	view_angle = 65 if player.viewport.size.x < 1.17 * player.viewport.size.y else 56
	if "--reel" in OS.get_cmdline_user_args() and not Engine.get_write_movie_path().is_empty():
		await _winter_reel()
		return
	if game.players.size() == 2:
		other = pupil(1)
		other.ui.hide()
		other.save.change_day(21)
		other.world.sync_season()
		_cross(other, "star", -6.4)
	_cross(player, "grove", -6.41)
	if PhoneGraphics.enabled and player.save.economy:
		_expect(
			sconce.burning and not sconce.light.shadow_enabled and not stage.penumbra.visible,
			"handheld preset keeps the flames without projection passes"
		)
		# The silhouette comparison below needs the full shadow passes.
		# Enable them through the same quality switch as the pause menu.
		player.save.economy = false
		player.resize_game()
		simulate(player, 0.6)
	await _capture("night")
	_expect(stage.weather.storm > 0.42, "squall over the valley")
	_expect(sconce.burning and far_lamp.burning, "opposite columns")
	_expect(stage.wings.torches.size() == 6, "three pairs in the wings")
	var near: int = 0
	for fire: WallTorch in stage.wings.torches:
		if fire.light.visible and fire.light.shadow_enabled:
			near += 1
	print(
		"BRAZIER active shadows ",
		near,
		" atlas ",
		player.viewport.positional_shadow_atlas_size,
		" clock ",
		game.session.clock
	)
	_expect(near == 2, "shadows only on the current crossing")
	_rays()
	await _view_fire()
	await _toggle()
	await _shadows()
	await _flash()
	await _quality()
	await _passages()


func _cross(person: PlayerScreen, key: String, z: float) -> void:
	var hall: Node3D = person.world.wings.get_node("Skyways/Bridge_" + key)
	var trail: Traveller = person.world.traveller
	var point: Vector3 = hall.to_global(Vector3(0, 0, z))
	trail.place(SchoolPaths.flat(point), hall.global_rotation.y)
	trail.tilt = -0.08
	simulate(person, 1.52)


func _aim(eye: Vector3, target: Vector3, fov: float = 0) -> void:
	camera.position = gallery.to_global(eye)
	camera.look_at(gallery.to_global(target))
	camera.fov = fov if fov > 0 else view_angle


func _image() -> Image:
	return camera.get_viewport().get_texture().get_image()


func _rays() -> void:
	# The protective boundary around the camera must not close a clear
	# aperture for magic. At the same height the next column stops it.
	var x_axis: Vector3 = gallery.global_basis.x
	for side: float in [-1, 1]:
		var shift: Vector3 = x_axis * side * 6.0
		var point: Vector3 = gallery.to_global(Vector3(0, 1.8, -6.01))
		var limit: float = Sightline.impact(stage, point, point + shift)
		var sky: SpellImpact = Sightline.spell(stage, point, point + shift)
		_expect(
			limit < 0.39 and not sky.has_surface(), "clear opening, constrained camera " + str(side)
		)
		var occupied: float = -8.0 if side < 0 else -4.0
		point = gallery.to_global(Vector3(0, 1.18, occupied))
		var handle: SpellImpact = Sightline.spell(stage, point, point + shift)
		var behind: Vector3 = gallery.to_local(handle.point())
		_expect(
			handle.has_surface() and absf(absf(behind.x) - 1.286) < 0.02,
			"wood handle closer than pier " + str(side)
		)
		point = gallery.to_global(Vector3(0, 1.18, -12 - occupied))
		var stone: SpellImpact = Sightline.spell(stage, point, point + shift)
		var hit: Vector3 = gallery.to_local(stone.point())
		print("IMPACT pillar ", hit, " normal ", stone.normal)
		_expect(
			(
				stone.has_surface()
				and absf(absf(hit.x) - 1.735) < 0.02
				and stone.normal.dot(shift.normalized()) < -0.98
			),
			"physical pier " + str(side)
		)
		point = gallery.to_global(Vector3(0, 0.44, -6))
		var rail: SpellImpact = Sightline.spell(stage, point, point + shift)
		var post: Vector3 = gallery.to_local(rail.point())
		_expect(
			rail.has_surface() and absf(absf(post.x) - 1.545) < 0.04,
			"lower balustrade " + str(side)
		)
	var top: Vector3 = gallery.to_global(Vector3(0, 3, -6))
	var ground: SpellImpact = Sightline.spell(stage, top, top - Vector3.UP * 5)
	var local: Vector3 = gallery.to_local(ground.point())
	_expect(
		ground.normal.y > 0.99 and absf(local.y - 0.017) < 0.01, "rug receives a downward spell"
	)

	var overhead: SpellImpact = Sightline.spell(stage, top, top + Vector3.UP * 4)
	var peak: Vector3 = overhead.point() - Vector3.UP * 0.48
	var run: Vector3 = gallery.global_basis.z * 4.4
	var room: float = Sightline.arc_limit(stage, top - run, top + run)
	var allowed: float = Sightline.arc_limit(stage, peak - run, peak + run)
	print("VAULT y ", gallery.to_local(peak).y + 0.48, " arches ", room, " limit ", allowed)
	_expect(
		overhead.has_surface() and room > 0.67 and allowed < 0.48, "curve stays under the vault"
	)


func _view_fire() -> void:
	_aim(Vector3(0.1, 2.12, -6.98), Vector3(-1.32, 1.95, -8), 55)
	await _capture("cup")
	var before: float = sconce.light.light_energy
	var lowest: float = before
	var highest: float = before
	for i: int in range(84):
		player.tick(1.0 / 60)
		lowest = minf(lowest, sconce.light.light_energy)
		highest = maxf(highest, sconce.light.light_energy)
	_expect(highest - lowest > 0.21 and lowest > 0.36, "fire varies without going black")
	print("BRAZIER energy ", lowest, "..", highest)
	_aim(Vector3(0.1, 2.12, -6.98), Vector3(-1.32, 1.95, -8), 55)
	await _capture("cup_next")


func _toggle() -> void:
	_aim(Vector3(-0.69, 2.13, -3.3), Vector3(-0.71, 1.85, -7.2))
	var point: Vector2 = camera.unproject_position(sconce.target())
	var aim: WandAim = stage.pick(point, false)
	_expect(
		aim.kind == WandAim.Target.LAMP and stage.lights.lights[aim.index].fire == sconce,
		"fire is a precise target"
	)
	if aim.kind != WandAim.Target.LAMP:
		return
	var both: float = player.sound.hearth
	_expect(
		player.sound.room == "gallery" and both > 0.47 and player.sound._echo.wet > 0.08,
		"wind, echo and burning torches"
	)
	stage.cast_at(aim)
	simulate(player, 0.37)
	_expect(sconce.burning, "fire holds until impact")
	simulate(player, 1.15)
	_aim(Vector3(-0.69, 2.13, -3.3), Vector3(-0.71, 1.85, -7.2))
	await _capture("extinguished")
	print("CRACKLE pair ", both, " one ", player.sound.hearth)
	_expect(
		player.sound.hearth > 0.1 and player.sound.hearth < both * 0.76,
		"extinguished torch goes quiet"
	)
	_expect(
		(
			not sconce.burning
			and not sconce.wick.visible
			and not sconce.light.shadow_enabled
			and far_lamp.burning
		),
		"only the selected torch goes out"
	)
	if other:
		var twin: WallTorch = other.world.wings.get_node("Skyways/Bridge_grove/Левый факел")
		_expect(not twin.burning, "shared extinguished torch")
	stage.cast(camera.unproject_position(sconce.target()), false)
	simulate(player, 1.21)
	_expect(sconce.burning and sconce.light.is_visible_in_tree(), "relight at the same wick")
	_expect(absf(player.sound.hearth - both) < 0.001, "relit torch crackles")
	_aim(Vector3(-0.69, 2.13, -3.3), Vector3(-0.71, 1.85, -7.2))
	await _capture("relit")


func _shadows() -> void:
	if player.viewport.size.x < 1.42 * player.viewport.size.y:
		_aim(Vector3(-0.02, 3.85, -4.36), Vector3(0.84, 0.27, -5.96))
	else:
		_aim(Vector3(-0.61, 2.95, -5.24), Vector3(0.18, 0.24, -7.07))
	stage.weather.hide()
	stage.effects.hide()
	stage.lights.hide()
	var fires: Array[WallTorch] = [sconce, far_lamp]
	for fire: WallTorch in fires:
		fire.fire.hide()
		fire.ash.hide()
		fire.haze.hide()
	_expect(stage.penumbra.visible and stage.penumbra.sources.size() == 2, "two flame projections")
	for source: Penumbra.Silhouette in stage.penumbra.sources:
		var texture: Image = source.view.get_texture().get_image()
		var amount: int = 0
		for v: int in range(0, texture.get_height(), 2):
			for u: int in range(0, texture.get_width(), 2):
				if texture.get_pixel(u, v).a > 0.5:
					amount += 1
		print("SHADOW silhouette ", source.name, " ", amount)
		_expect(amount > 340 and amount < 8100, "only the moving caster")
		var folder: String = OS.get_environment("WINTER_RESULTS")
		if folder and not OS.has_feature("web"):
			texture.save_png(folder.path_join("mask_" + source.name + ".png"))
	await _capture("soft")
	var soft: Image = _image()
	await _frames(4)
	var still: Image = _image()
	stage.penumbra.ink.set_shader_parameter("softness", 0)
	await _capture("sharp")
	var sharp: Image = _image()
	stage.penumbra.hide()
	await _compare_shadows(fires, sharp, soft)
	for fire: WallTorch in fires:
		fire.light.shadow_enabled = false
	await _capture("without_shadows")
	var flat: Image = _image()
	var count: int = 0
	var edges: int = 0
	var drift: int = 0
	var changed: int = 0
	var energy: float = 0
	var strength: float = 0
	for y: int in range(0, soft.get_height(), 2):
		for x: int in range(0, soft.get_width(), 2):
			var value: float = soft.get_pixel(x, y).get_luminance()
			var shade: float = flat.get_pixel(x, y).get_luminance() - value
			if shade > 0.016:
				count += 1
				energy += shade
				strength = maxf(strength, shade)
			var baseline: float = absf(value - still.get_pixel(x, y).get_luminance())
			if baseline > 0.008:
				drift += 1
			var edge: float = absf(value - sharp.get_pixel(x, y).get_luminance())
			if edge > baseline + 0.006:
				changed += 1
				if shade > 0.011:
					edges += 1
	print(
		"SHADE samples ",
		count,
		" changed by blur ",
		edges,
		" total ",
		changed,
		" noise ",
		drift,
		" peak ",
		strength,
		" sum ",
		energy
	)
	_expect(count > 150 and strength > 0.06, "visible shadow on geometry")
	_expect(edges > 128, "filtered penumbra on the GPU")
	stage.penumbra.ink.set_shader_parameter("softness", 1)
	stage.penumbra.show()
	stage.weather.show()
	stage.effects.show()
	stage.lights.show()
	for fire: WallTorch in fires:
		fire.fire.show()
		fire.ash.show()
		fire.haze.show()
		fire.light.shadow_blur = fire.softness
	simulate(player, 0.17)


## Use an ordinary shadow map as an independent positional reference.
## Remove the hero from the two omni maps and read the guide directly.
func _compare_shadows(fires: Array[WallTorch], sharp: Image, soft: Image) -> void:
	await _capture("physical")
	var physical: Image = _image()
	for fire: WallTorch in fires:
		fire.light.shadow_caster_mask &= ~Penumbra.LAYER
	await _capture("geometry")
	var plain: Image = _image()
	stage.penumbra.ink.set_shader_parameter("guide_only", true)
	stage.penumbra.show()
	await _capture("projection")
	var projected: Image = _image()
	stage.penumbra.hide()
	stage.penumbra.ink.set_shader_parameter("guide_only", false)
	for fire: WallTorch in fires:
		fire.light.shadow_caster_mask |= Penumbra.LAYER
	var total: float = 0
	var mismatch: float = 0
	var softening: float = 0
	var expected: int = 0
	var actual: int = 0
	var common: int = 0
	for y: int in range(0, plain.get_height(), 2):
		for x: int in range(0, plain.get_width(), 2):
			var base: float = plain.get_pixel(x, y).get_luminance()
			var target: float = base - physical.get_pixel(x, y).get_luminance()
			var sample: float = base - projected.get_pixel(x, y).get_luminance()
			var anchor: float = physical.get_pixel(x, y).get_luminance()
			total += absf(target)
			mismatch += absf(anchor - sharp.get_pixel(x, y).get_luminance())
			softening += absf(anchor - soft.get_pixel(x, y).get_luminance())
			if target > 0.015:
				expected += 1
				if sample > 0.012:
					common += 1
			if sample > 0.012:
				actual += 1
	print("PROJECTION engine ", expected, " projected ", actual, " shared ", common)
	print("FILTER light ", total, " hard error ", mismatch, " soft error ", softening)
	_expect(
		mismatch < total * 0.093 and softening < total * 0.45,
		"hard shadows preserved outside moving contours"
	)
	_expect(
		expected > 350 and common > expected * 0.8, "projection follows the hardware silhouette"
	)


func _action() -> void:
	var bias: float = 1.28 if player.viewport.size.x < 0.7 * player.viewport.size.y else 0.23
	_aim(Vector3(-0.14, 1.98, -5.54), Vector3(bias, 1.88, -10.51))


func _flash() -> void:
	_cross(player, "grove", -8.42)
	_action()
	# Aim above the moth lantern. Its brass frame now covers the lower block.
	var mark: Vector3 = gallery.to_global(Vector3(2.79, 2.85, -11.84))
	var point: Vector2 = camera.unproject_position(mark)
	_expect(Rect2(Vector2.ZERO, player.viewport.size).has_point(point), "chosen stone in frame")
	var aim: WandAim = stage.pick(point, false)
	_expect(not aim.has_target(), "free aim at blank masonry")
	var strike: SpellImpact = stage.free_cast(point)
	print("IMPACT wall ", gallery.to_local(strike.point()), " normal ", strike.normal)
	_expect(
		strike.has_surface() and strike.point().distance_to(mark) < 0.085,
		"impact at sighted point of masonry"
	)
	await _capture("still")
	stage.effects.wand_color = Conjuring.BLUE
	stage.cast_at(aim)
	simulate(player, 0.17)
	_action()
	await _capture("midflight")
	var effects: Conjuring = stage.effects
	_expect(effects.traces.count == 1 and effects._spells.size() == 1, "one trace follows the arc")
	simulate(player, 0.16)
	_action()
	await _capture("approach")
	var trail: Image = _image()
	effects.traces.hide()
	await _frames(3)
	var clear: Image = _image()
	effects.traces.show()
	var pixels: int = 0
	for y: int in range(0, trail.get_height(), 2):
		for x: int in range(0, trail.get_width(), 2):
			var difference: Color = trail.get_pixel(x, y) - clear.get_pixel(x, y)
			if difference.b > 0.073 and difference.g > 0.039:
				pixels += 1
	print("SPELL trail ", pixels)
	_expect(pixels > 12, "luminous ribbon in flight")
	simulate(player, 0.14)
	_action()
	await _capture("flash")
	_expect(effects._spells.is_empty() and effects._sparks.size() >= 36, "burst at the stone")
	_expect(
		(
			effects.pulse.visible
			and effects.pulse.global_position.distance_to(mark) < 0.085
			and effects.pulse.normal.dot(strike.normal) > 0.99
		),
		"pulse aligned with actual stone"
	)
	var lit: Image = _image()
	effects.pulse.hide()
	await _frames(4)
	var off: Image = _image()
	effects.pulse.show()
	var gain: float = 0
	var samples: int = 0
	for i: int in range(24):
		for step: float in [0.27, 0.45, 0.63]:
			var around: Vector2 = Vector2.from_angle(i * TAU / 24) * step
			var sample: Vector3 = mark + gallery.global_basis.x * around.x + Vector3.UP * around.y
			var at: Vector2i = Vector2i(camera.unproject_position(sample))
			if not Rect2i(Vector2i.ZERO, lit.get_size()).has_point(at):
				continue
			gain += lit.get_pixelv(at).b - off.get_pixelv(at).b
			samples += 1
	print("SPELL wall blue ", gain / maxi(1, samples), " probes ", samples)
	_expect(samples > 36 and gain / samples > 0.08, "measured cyan flash across the wall")
	var nearest: float = INF
	for tick: int in range(62):
		player.tick(1.0 / 60)
		for spark: Conjuring.Spark in effects._sparks:
			if spark.surface:
				nearest = minf(
					nearest, (spark.at - spark.surface.point()).dot(spark.surface.normal)
				)
		if tick == 8 or tick == 19:
			_action()
			await _capture("embers_" + str(tick))
	print("SPELL min spark clearance ", nearest)
	_expect(nearest > 0.009 and nearest < 0.4, "sparks stay in front of the surface")
	_expect(
		not effects._torch.visible and not effects.pulse.visible, "no stale light after the flash"
	)
	_action()
	await _capture("after")
	await _volley()


func _volley() -> void:
	var effects: Conjuring = stage.effects
	for i: int in range(5):
		_action()
		var lane: float = 2.03 + 0.22 * i
		var point: Vector3 = gallery.to_global(Vector3(lane, 1.88, -11.84))
		var face: SpellImpact = stage.free_cast(camera.unproject_position(point))
		_expect(face.has_surface(), "stone reached " + str(i))
		effects.cast(walker.hero, face.hotspot(), Conjuring.COLORS[i % 3], Callable(), 0.45, face)
		simulate(player, 0.07)
	simulate(player, 0.08)
	_action()
	_expect(effects.traces.count == 5, "overlapping trails")
	await _capture("traces")
	simulate(player, 0.32)
	_action()
	await _capture("volley")
	_expect(effects._flashes.size() == Conjuring.MAX_FLASHES, "bounded flash pool")
	var active: int = 0
	for wave: SurfaceFlash in effects._flashes:
		if wave.visible:
			active += 1
	_expect(active == 3 and effects._spells.is_empty(), "three overlapping pulses")
	simulate(player, 1.22)
	var faded: bool = true
	for wave: SurfaceFlash in effects._flashes:
		faded = faded and not wave.visible
	_expect(faded and effects.traces.count == 0, "pulses and ribbons retired")


func _quality() -> void:
	player.save.economy = true
	stage.quality()
	simulate(player, 0.13)
	_expect(
		(
			sconce.burning
			and sconce.light.visible
			and not sconce.light.shadow_enabled
			and sconce.ash.multimesh.visible_instance_count < sconce.embers
		),
		"low power keeps both torches"
	)
	await _capture("economy")
	player.save.economy = false
	stage.quality()


func _passages() -> void:
	for key: String in ["tide", "star", "grove"]:
		_cross(player, key, -6.41)
		var current: Node3D = stage.wings.get_node("Skyways/Bridge_" + key)
		var fire: WallTorch = current.get_node("Левый факел")
		_expect(fire.light.is_visible_in_tree() and fire.light.shadow_enabled, "active " + key)
		_expect(fire == sconce or not sconce.light.visible, "previous flames culled " + key)
		await _capture(key)
	walker.home()
	simulate(player, 1.7)
	var retired: bool = true
	for flame: WallTorch in stage.wings.torches:
		retired = retired and not flame.wick.visible and not flame.light.shadow_enabled
	_expect(retired, "all gallery flames out of range")


## A continuous 60 Hz simulation. Only the viewpoint and the player's
## controls are scripted. The movie writer receives the in-game mix too.
func _winter_reel() -> void:
	_cross(player, "grove", -1.41)
	player.sound.stop_all()
	await _frames(8)
	player.sound.unlock()
	var first: int = Engine.get_frames_drawn()
	print("REEL_START ", first)
	for i: int in range(900):
		var t: float = float(i) / 60
		player.controls.keys[&"up"] = i >= 17 and i < 90 or i >= 510 and i < 539
		player.tick(1.0 / 60)
		var feet: Vector3 = gallery.to_local(walker.hero.global_position)
		_direct(t, feet)
		if i == 213 or i == 342:
			var wick: Vector2 = camera.unproject_position(sconce.target())
			var hit: WandAim = stage.pick(wick, false)
			_expect(
				hit.kind == WandAim.Target.LAMP and stage.lights.lights[hit.index].fire == sconce,
				"visible flame before charm"
			)
			stage.cast_at(hit)
		if i == 279 or i == 409:
			_expect(sconce.burning == (i == 409), "flame reacts to charm")
		if i == 588 or i == 694:
			var cx: float = 2.79 if i == 588 else -2.57
			var goal: Vector3 = gallery.to_global(Vector3(cx, 1.88, -11.84))
			var cursor: Vector2 = camera.unproject_position(goal)
			var strike: SpellImpact = stage.free_cast(cursor)
			_expect(strike.point().distance_to(goal) < 0.085, "wall in range")
			stage.effects.wand_color = Conjuring.BLUE if i == 588 else Conjuring.ROSE
			stage.cast(cursor, false)
		if i == 620 or i == 726:
			_expect(stage.effects.pulse.visible, "flaring stone")
		await _frames(1)
	print("REEL_FRAMES ", Engine.get_frames_drawn() - first)
	_expect(Engine.get_frames_drawn() == first + 900, "one draw per 60 Hz step")


func _direct(t: float, feet: Vector3) -> void:
	if t < 2.8:
		var reveal: float = smoothstep(-0.2, 3.2, t)
		var eye: Vector3 = (
			feet + Vector3(-0.62 + 1.3 * reveal, 1.05 + reveal * 0.52, -3.38 + reveal * 0.27)
		)
		_aim(eye, feet + Vector3.UP * 1.03, 45.4)
	elif t < 7:
		var angle: float = smoothstep(2.6, 7.36, t)
		var eye: Vector3 = Vector3(0.52, 1.82, -3.51).lerp(Vector3(-0.56, 2.38, -3.97), angle)
		_aim(eye, Vector3(-0.82, 1.58, -7.41), 50)
	elif t < 8.5:
		var sweep: float = (t - 7) / 1.5
		_aim(
			Vector3(0.32 - 0.44 * sweep, 2.03 + 0.12 * sweep, -7.16),
			Vector3(-1.32, 2.12, -8.05),
			48
		)
	else:
		var move: float = smoothstep(8.5, 9.96, t)
		var across: float = smoothstep(10.61, 11.44, t)
		var end: float = smoothstep(12.49, 15.46, t)
		var eye: Vector3 = Vector3(-0.14 + 0.37 * across, 1.98, -3.55 - 1.99 * move)
		var look: Vector3 = Vector3(0.23 - 0.46 * across, 1.88, -10.51)
		_aim(
			eye.lerp(Vector3(0.71, 2.64, -2.36), end),
			look.lerp(Vector3(-0.54, 1.54, -8.1), end),
			56
		)
