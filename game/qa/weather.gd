extends SchoolProbe

## Read back just the weather layer. A successful draw call alone does
## not guarantee that a flake reaches the framebuffer on a flipped view.
var player: PlayerScreen
var stage: Stage
var field: WeatherField


func exercise() -> void:
	player = pupil()
	stage = player.world
	field = stage.weather
	player.ui.hide()
	var other: PlayerScreen = pupil(1) if game.players.size() == 2 else null
	if "--arcade" in OS.get_cmdline_user_args():
		player.save.change_day(21)
		stage.sync_season()
		game.session.clock = 600
		simulate(player, 1.52)
		await _gallery()
		return
	if other:
		other.ui.hide()
		other.save.change_day(42)
		other.world.sync_season()
		other.world.traveller.home()
		simulate(other, 0.98)
	for index: int in range(4):
		player.save.change_day(index * 21)
		stage.sync_season()
		stage.traveller.home()
		simulate(player, 1.31)
		var title: String = School.SEASONS[index]
		await _capture("air_" + title)
		_expect(
			field.particles.multimesh.visible_instance_count == WeatherField.BASE[index],
			"density " + title
		)
		_expect(field.season == index, "calendar " + title)
		if other:
			var companion: WeatherField = other.world.weather
			_expect(
				field.roof == companion.roof and field.paint != companion.paint,
				"shared roofs and separate particles"
			)
			_expect(companion.season == 2, "spring remains on the right")
		await _isolate(title)
	player.save.change_day(21)
	stage.sync_season()
	game.session.clock = 600
	simulate(player, 1.52)
	_expect(field.storm > 0.5 and field.wind_distance > 2, "winter gusts after dusk")
	await _capture("blizzard")
	var amount: int = field.particles.multimesh.visible_instance_count
	_expect(amount > 12000, "increased snowfall")
	player.save.economy = true
	stage.quality()
	simulate(player, 0.11)
	_expect(field.particles.multimesh.visible_instance_count < amount * 0.68, "lighter weather")
	await _capture("blizzard_low")
	player.save.economy = false
	stage.quality()
	await _shelter()
	await _gallery()
	_lake()


func _isolate(label: String) -> void:
	var lens: Camera3D = stage.camera
	var mask: int = lens.cull_mask
	var original: Environment = lens.environment
	var dark: Environment = Environment.new()
	dark.background_mode = Environment.BG_COLOR
	dark.background_color = Color.BLACK
	lens.environment = dark
	lens.cull_mask = WeatherField.LAYER
	await _capture("isolated_" + label)
	var sample: Image = lens.get_viewport().get_texture().get_image()
	var pixels: int = _bright(sample)
	field.animate(0.61, stage.traveller.hero.global_position, field.season, 0, false)
	await _frames(3)
	var moved: Image = lens.get_viewport().get_texture().get_image()
	var difference: int = 0
	for y: int in range(0, sample.get_height(), 2):
		for x: int in range(0, sample.get_width(), 2):
			var a: Color = sample.get_pixel(x, y)
			var b: Color = moved.get_pixel(x, y)
			if absf(a.v - b.v) > 0.064:
				difference += 1
	print(
		"WEATHER ",
		label,
		" particles ",
		field.particles.multimesh.visible_instance_count,
		" pixels ",
		pixels,
		" shifted ",
		difference
	)
	_expect(pixels > 55 and difference > 18, "visible motion " + label)
	lens.cull_mask = mask
	lens.environment = original


func _bright(pixels: Image) -> int:
	var count: int = 0
	for y: int in range(0, pixels.get_height(), 2):
		for x: int in range(0, pixels.get_width(), 2):
			if pixels.get_pixel(x, y).v > 0.064:
				count += 1
	return count


func _shelter() -> void:
	# Ground a temporary oversize canopy over the complete weather volume.
	# Its roof edge stays far above even the topmost snow particles.
	var layout: SceneLayout = SceneLayout.new()
	var canopy: FloorRegion = FloorRegion.new()
	canopy.indoor = true
	canopy.roof_height = 56
	var bound: CollisionShape3D = CollisionShape3D.new()
	var roof: BoxShape3D = BoxShape3D.new()
	roof.size = Vector3(128, 0.1, 128)
	bound.shape = roof
	canopy.add_child(bound)
	layout.add_scene(canopy)
	canopy.free()
	field.set_roof(layout.shelter())
	var camera: Camera3D = stage.camera
	var previous: int = camera.cull_mask
	var dark: Environment = Environment.new()
	dark.background_mode = Environment.BG_COLOR
	dark.background_color = Color.BLACK
	camera.cull_mask = WeatherField.LAYER
	camera.environment = dark
	await _frames(3)
	var count: int = _bright(camera.get_viewport().get_texture().get_image())
	_expect(count == 0, "no falling snow under a moved roof")
	camera.environment = null
	camera.cull_mask = previous
	field.set_roof(stage.traveller.paths.layout_at(stage.traveller.point).shelter())


func _gallery() -> void:
	var hall: Node3D = stage.wings.get_node("Skyways/Bridge_grove")
	var point: Vector3 = hall.to_global(Vector3(0, 0, -6.41))
	var site: Vector2 = SchoolPaths.flat(point)
	var head: Vector3 = hall.to_global(Vector3(0, 1.74, -6.41))
	var walker: Traveller = stage.traveller
	walker.place(site, hall.global_rotation.y)
	walker.tilt = -0.08
	simulate(player, 1.05)
	print(
		"GALLERY floor ",
		walker.floor_y,
		" roof ",
		field.roof.height(site),
		" zones ",
		field.roof.count
	)
	_expect(
		field.roof.height(site) > head.y and walker.location == "Липовая галерея",
		"standing under the arcade"
	)
	await _capture("under_arch")
	var camera: Camera3D = stage.camera
	for index: int in range(4):
		var side: float = -1 if index % 2 == 0 else 1
		camera.position = hall.to_global(Vector3(0.74 * side, 1.95, -9.6 if index < 2 else -3.1))
		camera.look_at(head + hall.global_basis.x * side * (0.6 if index < 2 else 1.94))
		await _capture("arch_side_" + str(index))

	await _sightline(hall)


func _sightline(hall: Node3D) -> void:
	var lens: Camera3D = stage.camera
	var mask: int = lens.cull_mask
	var original: Environment = lens.environment
	var dark: Environment = Environment.new()
	var far_clip: float = lens.far
	dark.background_mode = Environment.BG_COLOR
	dark.background_color = Color.BLACK
	lens.environment = dark
	lens.cull_mask = WeatherField.LAYER
	lens.far = 7
	var fov: float = lens.fov
	var eye: Transform3D = lens.transform
	await _corridor_air(hall, Vector2(0, 1.66), 13.0, "arcade")
	await _corridor_air(hall, Vector2(0, 5.86), 7.4, "vault")
	await _corridor_air(hall, Vector2(1.7, 3.8), 4.0, "eaves")
	lens.far = far_clip
	lens.fov = fov
	lens.transform = eye
	lens.cull_mask = mask
	lens.environment = original


func _corridor_air(hall: Node3D, section: Vector2, angle: float, label: String) -> void:
	var lens: Camera3D = stage.camera
	lens.fov = angle
	lens.position = hall.to_global(Vector3(section.x, section.y, -2.36))
	lens.look_at(hall.to_global(Vector3(section.x, section.y, -10.07)))
	var samples: int = 0
	var outside: int = 0
	var open: WeatherRoof = SceneLayout.new().shelter()
	var shelter: WeatherRoof = field.roof
	for index: int in range(8):
		field.animate(0.26, stage.traveller.hero.position, 1, 1, false)
		field.set_roof(shelter)
		await _frames(2)
		samples += _bright(lens.get_viewport().get_texture().get_image())
		field.set_roof(open)
		await _frames(2)
		outside += _bright(lens.get_viewport().get_texture().get_image())
	print("STORM samples under ", label, " ", samples, " without roof ", outside)
	_expect(samples == 0 and outside > 45, "shelter under " + label)
	field.set_roof(shelter)


func _lake() -> void:
	stage.traveller.place(Vector2(27, 52.61), 0)
	simulate(player, 1.18)
	_expect(
		stage.reflections.view and stage.reflections.lens.cull_mask & WeatherField.LAYER != 0,
		"weather in the ice"
	)
