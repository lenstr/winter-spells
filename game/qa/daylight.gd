extends SchoolProbe

## Take the same exposure at fixed school times. Read the player's
## viewport, before the menus are composed onto the split-screen canvas.
const HOURS: Array[int] = [0, 48, 140, 300, 480, 539, 557, 570, 584, 600]
var player: PlayerScreen
var other: PlayerScreen
var stage: Stage
var light: SchoolLighting


func exercise() -> void:
	player = pupil()
	stage = player.world
	light = stage.lighting
	player.ui.hide()
	if game.players.size() == 2:
		other = pupil(1)
		other.ui.hide()
		_set_term(other, 0)
		var second: SchoolLighting = other.world.lighting
		_expect(
			light.paint != second.paint and light.sky.environment != second.sky.environment,
			"local sky and exposure"
		)
		_expect(light.winter == second.winter, "palettes shared read-only")
	_set_term(player, 1)
	_check_transitions()
	var values: Dictionary[int,float] = {}
	for hour: int in HOURS:
		_advance(hour)
		await _capture("clock_%03d" % hour)
		values[hour] = _meter("winter_" + str(hour))
		var sky: ShaderMaterial = light.paint
		var frost: float = sky.get_shader_parameter("winter")
		_expect(
			frost == 1 and is_equal_approx(light.darkness, game.session.dark()),
			"winter time " + str(hour)
		)
		if other:
			var partner: SchoolLighting = other.world.lighting
			var partner_frost: float = partner.paint.get_shader_parameter("winter")
			_expect(
				partner_frost == 0 and is_equal_approx(partner.darkness, light.darkness),
				"second calendar " + str(hour)
			)
	_expect(values[140] > values[0] + 0.012, "light rises after waking")
	_expect(values[140] > values[600] + 0.15, "moonlight after sunset")
	_expect(values[557] > values[570] and values[570] > values[584], "gradual twilight in pixels")
	await _sleep()
	await _northern_lights()
	await _altitude()
	await _mirror()


func _set_term(person: PlayerScreen, season: int) -> void:
	person.save.change_day(season * 21)
	person.world.sync_season()
	person.world.traveller.home()
	simulate(person, 1.31)


func _advance(hour: int) -> void:
	game.session.clock = hour
	simulate(player, 0.19)
	if other:
		simulate(other, 0.19)


func _check_transitions() -> void:
	var max_motion: float = 0
	var max_tint: float = 0
	var max_intensity: float = 0
	for term: int in range(4):
		var last: Vector3
		var last_shadow: Vector3
		var tint: Color
		var intensity: float = 0
		for hour: int in range(601):
			light.apply(term, hour, 0, 0, 0, false, 0)
			var ambient: float = light.sky.environment.ambient_light_energy
			if hour > 0:
				max_motion = maxf(max_motion, last.angle_to(light.sun_ray))
				max_motion = maxf(max_motion, last_shadow.angle_to(light.sun.basis.z))
				var difference: Color = light.sun.light_color - tint
				var distance: Vector3 = Vector3(difference.r, difference.g, difference.b)
				max_tint = maxf(max_tint, distance.length())
				max_intensity = maxf(max_intensity, absf(ambient - intensity))
			last = light.sun_ray
			last_shadow = light.sun.basis.z
			tint = light.sun.light_color
			intensity = ambient
	print(
		"DAYLIGHT largest change /s angle ",
		rad_to_deg(max_motion),
		" colour ",
		max_tint,
		" energy ",
		max_intensity
	)
	_expect(
		max_motion < 0.015 and max_tint < 0.024 and max_intensity < 0.009,
		"continuous 2400 transitions"
	)


func _meter(label: String) -> float:
	var image: Image = stage.camera.get_viewport().get_texture().get_image()
	image.resize(132, 90, Image.INTERPOLATE_BILINEAR)
	var total: float = 0
	var white: int = 0
	for y: int in range(image.get_height()):
		for x: int in range(image.get_width()):
			var c: Color = image.get_pixel(x, y)
			total += c.get_luminance()
			if minf(minf(c.r, c.g), c.b) > 0.98:
				white += 1
	var area: float = image.get_width() * image.get_height()
	var mean: float = total / area
	print("METER ", label, " Y ", mean, " blown ", white / area)
	_expect(mean > 0.085 and white / area < 0.08, "readable exposure " + label)
	return mean


func _sleep() -> void:
	game.session.sleep(0)
	if other:
		game.session.sleep(1)
	game.session.tick(1.61)
	_expect(
		player.save.day == 22 and light.darkness == 0 and light.day == 0,
		"next morning in the same term"
	)
	if other:
		_expect(other.save.day == 1 and other.world.lighting.darkness == 0, "second morning")
	game.session.tick(2.1)
	_advance(1)
	await _capture("awake")


func _northern_lights() -> void:
	_advance(195)
	var ambient: float = light.sky.environment.ambient_light_energy
	player.save.aurora = true
	simulate(player, 0.13)
	_expect(light.aurora > 0.1 and light.aurora < 0.65, "gradual aurora")
	simulate(player, 2.1)
	_expect(light.aurora > 0.995 and light.darkness == 0, "ribbons without advancing the clock")
	_expect(
		light.sky.environment.ambient_light_energy >= 0.97 * ambient,
		"daytime fill under northern lights"
	)
	await _capture("polar_yard")
	_meter("polar_yard")
	if other:
		_expect(
			other.world.lighting.aurora == 0 and other.world.lighting.darkness == 0,
			"potion stays on one screen"
		)
	var lens: Camera3D = stage.camera
	lens.look_at(lens.global_position + Vector3(0, 0.31, -1))
	await _capture("ribbons")
	player.save.aurora = false
	simulate(player, 2.38)
	_expect(light.aurora < 0.002 and light.darkness < 0.002, "potion ends independently")


func _altitude() -> void:
	for index: int in range(4):
		_set_term(player, index)
		for hour: int in [0, 300, 540, 600]:
			_advance(hour)
			var lens: Camera3D = stage.camera
			lens.position = Vector3(45, 34, 73)
			lens.look_at(Vector3(0, 11, -2))
			stage._light()
			stage._weather(0)
			var label: String = School.SEASONS[index] + "_%03d" % hour
			await _capture(label)
			_meter(label)


func _mirror() -> void:
	_set_term(player, 1)
	stage.traveller.place(Vector2(27, 52.61), 0)
	_advance(300)
	simulate(player, 1.14)
	var lens: Camera3D = stage.reflections.lens
	if not lens:
		_expect(false, "reflection by the ice")
		return
	await _capture("mirror_300")
	var original: float = lens.environment.ambient_light_energy
	_advance(600)
	await _capture("mirror_600")
	var dark: float = lens.environment.ambient_light_energy
	_expect(
		(
			original > dark + 0.12
			and is_equal_approx(dark, stage.ambiance.environment.ambient_light_energy)
		),
		"reflected environment at night"
	)
	_expect(
		(
			not lens.environment.glow_enabled
			and lens.environment.sky == stage.ambiance.environment.sky
		),
		"same sky with one bloom pass"
	)
