extends SchoolProbe

## Observe the geometry rendered by the actual game shader. An isolated
## orthographic view lets us distinguish moving tips from moving roots.
var player: PlayerScreen
var other: PlayerScreen
var stage: Stage
var view: SubViewport
var lens: Camera3D
var air: WindProfile


func exercise() -> void:
	player = pupil()
	stage = player.world
	_prepare(player, 2)
	if game.players.size() == 2:
		other = pupil(1)
		_prepare(other, 1)
		_expect(
			other.world.weather.wind == stage.weather.wind, "one prevailing wind in two seasons"
		)
	air = stage.weather.wind.duplicate() as WindProfile
	_setup()
	await _roots()
	await _model("canopy", "tree0_spring", 5.5, 9.0)
	await _model("canopy", "tree1_winter", 3.9, 8.9)
	await _model("wood", "fir", 4.0, 9.5)
	await _model("wood", "tree1_autumn", 4.4, 9.5)
	await _model("thickets", "oak1_summer", 6, 13.6)
	await _model("farmplants", "apple_spring", 3.35, 9.0)
	await _model("farmplants", "hedge_autumn", 1.01, 4.87)
	await _model("farmplants", "grain_summer", 0.48, 1.9)
	await _roadside()
	view.queue_free()
	await _garden()
	stage.weather.wind.apply()


func _prepare(person: PlayerScreen, season: int) -> void:
	person.ui.hide()
	person.save.change_day(season * 21)
	person.world.sync_season()
	person.world.traveller.home()
	simulate(person, 1.4)


func _setup() -> void:
	view = SubViewport.new()
	view.size = Vector2i(512, 384)
	view.transparent_bg = true
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	view.own_world_3d = true
	view.handle_input_locally = false
	view.gui_disable_input = true
	stage.add_child(view)
	lens = Camera3D.new()
	lens.current = true
	lens.environment = Environment.new()
	lens.environment.background_mode = Environment.BG_COLOR
	lens.environment.background_color = Color.TRANSPARENT
	lens.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	lens.environment.ambient_light_color = Color.WHITE
	lens.projection = Camera3D.PROJECTION_ORTHOGONAL
	view.add_child(lens)


func _pose(phase: float) -> Image:
	air.apply(phase)
	await _frames(3)
	return view.get_texture().get_image()


func _centre(image: Image, y: int) -> float:
	var sum: float = 0
	var count: int = 0
	for x: int in range(image.get_width()):
		if image.get_pixel(x, y).a > 0.42:
			count += 1
			sum += x
	if count < 9:
		return -1
	return sum / count


func _roots() -> void:
	var path: EstateTrail = stage.valley.get_node("Тракт/Дальние луга")
	var patch: MultiMeshInstance3D = MultiMeshInstance3D.new()
	patch.multimesh = MultiMesh.new()
	patch.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	patch.multimesh.mesh = path.strip.patch(false, 2)
	patch.multimesh.instance_count = 1
	var ink: ShaderMaterial = path.strip.vegetation(false, 2)
	# Fully opaque for this measurement, leaving the vertex stream,
	# instance matrix and wind program untouched.
	ink.set_shader_parameter("paint", null)
	patch.material_override = ink
	view.add_child(patch)
	lens.size = 1.5
	air.heading = 0
	air.strength = 1
	var largest: float = 0
	var drift: float = 0
	var mismatch: float = 0
	var measured: int = 0
	var row: PackedFloat32Array = []
	for angle: float in [-0.61, PI / 2 - 0.61]:
		for altitude: float in [0, 56]:
			var root: Vector3 = Vector3.UP * (altitude + 0.46)
			var basis: Basis = Basis(Vector3.UP, angle) * Basis.from_scale(Vector3(0.35, 0.92, 1))
			patch.multimesh.set_instance_transform(0, Transform3D(basis, root))
			lens.position = root + Vector3.BACK * 2
			for i: int in range(10):
				var frame: Image = await _pose(0.41 * i)
				var bottom: float = _centre(frame, 308)
				var tip: float = _centre(frame, 117)
				if bottom < 0 or tip < 0:
					continue
				drift = maxf(drift, absf(bottom - 255.5))
				largest = maxf(largest, absf(tip - bottom))
				if row.size() < 10:
					row.append(tip)
				else:
					mismatch = maxf(mismatch, absf(tip - row[i]))
				measured += 1
	print(
		"WIND rooted ", measured, " bottom ", drift, " tip ", largest, " different axes ", mismatch
	)
	_expect(measured == 40 and drift < 1.6 and largest > 27, "roots fixed and tips bent")
	_expect(mismatch < 1.5, "matching crossed tufts and hilltop")
	air.heading = 180
	var reversed: Image = await _pose(2.46)
	var tip: float = _centre(reversed, 117)
	if row.size() == 10:
		_expect(absf(tip + row[6] - 511) < 2.5, "turn prevailing wind")
	patch.multimesh.set_instance_transform(
		0, Transform3D(Basis(Vector3.RIGHT, -PI / 2), Vector3.ZERO)
	)
	lens.position = Vector3.UP * 2
	lens.look_at(Vector3.ZERO, Vector3.FORWARD)
	var first: Image = await _pose(0.53)
	var second: Image = await _pose(2.91)
	_expect(
		first.get_used_rect().get_area() > 5000 and _changes(first, second) == 0,
		"fallen leaves lie flat"
	)
	patch.queue_free()
	air = stage.weather.wind.duplicate() as WindProfile


func _changes(a: Image, b: Image) -> int:
	var count: int = 0
	for y: int in range(0, a.get_height(), 2):
		for x: int in range(0, a.get_width(), 2):
			var diff: Color = a.get_pixel(x, y) - b.get_pixel(x, y)
			if absf(diff.r) + absf(diff.g) + absf(diff.b) + absf(diff.a) > 0.115:
				count += 1
	return count


func _model(archive: String, model: String, height: float, span: float) -> void:
	var pack: ArtPack = ArtPack.get_pack(archive)
	var specimen: Node3D = pack.make(model)
	var active: int = 0
	for node: Node in specimen.get_children():
		var part: GeometryInstance3D = node as GeometryInstance3D
		var shader: ShaderMaterial = part.material_override as ShaderMaterial
		var growth: Variant = shader.get_shader_parameter("growth")
		part.visible = growth != null and School.integer(growth) > 0
		if part.visible:
			active += 1
	_expect(active > 0, "wind-sensitive surfaces " + model)
	if model.begins_with("apple") or model.begins_with("hedge"):
		_expect(active == 2, "fruit follows its branch " + model)
	view.add_child(specimen)
	lens.size = span
	lens.position = Vector3(0, height, 12)
	lens.rotation = Vector3.ZERO
	var a: Image = await _pose(0.41)
	var b: Image = await _pose(2.68)
	var again: Image = await _pose(0.41)
	var changed: int = _changes(a, b)
	var drift: int = _changes(a, again)
	var extent: int = a.get_used_rect().get_area()
	print("WIND ", archive, "/", model, " changed ", changed, " drift ", drift, " extent ", extent)
	_expect(extent > 1900 and changed > 39 and drift < 6, "repeatable silhouette of " + model)
	var folder: String = OS.get_environment("WINTER_RESULTS")
	if folder and not OS.has_feature("web"):
		a.save_png(folder.path_join("still_" + model + ".png"))
		b.save_png(folder.path_join("wind_" + model + ".png"))
	specimen.queue_free()


func _roadside() -> void:
	var grove: RoadGrove = RoadGrove.new()
	grove.preview_season = 2
	for side: int in [-1, 1]:
		var tree: RoadTree = RoadTree.new()
		tree.species = 1 + side
		tree.position.x = 2.3 * side
		tree.scale = Vector3(7, 7.6, 7)
		grove.add_child(tree)
	view.add_child(grove)
	lens.size = 9.4
	lens.position = Vector3(0, 3.8, 12)
	var a: Image = await _pose(0.31)
	var b: Image = await _pose(2.94)
	var changed: int = _changes(a, b)
	air.strength = 0
	var calm: Image = await _pose(0.31)
	var quiet: Image = await _pose(2.94)
	var still: int = _changes(calm, quiet)
	print("WIND roadside ", changed, " calm ", still, " trees ", grove.tree_count)
	_expect(
		grove.tree_count == 2 and changed > 250 and still == 0,
		"wind across two types of batched road trees"
	)
	air.strength = 1
	grove.queue_free()


func _garden() -> void:
	var tree: WorldPiece = stage.court.get_node("Trees/LanternTree")
	var centre: Vector3 = tree.global_position
	stage.camera.position = centre + Vector3(-5.3, 3.8, 5.1)
	stage.camera.look_at(centre + Vector3.UP * 4.62)
	stage.camera.fov = 52
	stage.weather.hide()
	if other:
		other.world.weather.hide()
		other.world.camera.transform = stage.camera.transform
		other.world.camera.fov = stage.camera.fov
	air.apply(0.38)
	await _capture("blossom")
	var a: Image = player.viewport.get_texture().get_image()
	var b: Image = other.viewport.get_texture().get_image() if other else null
	_expect(
		stage.camera.is_position_behind(stage.traveller.hero.position),
		"view faces away from the party"
	)
	tree.art.hide()
	await _frames(3)
	var visibility: int = _changes(a, player.viewport.get_texture().get_image())
	tree.art.show()
	print("WIND open view tree ", visibility)
	_expect(
		visibility > 0.066 * a.get_width() * a.get_height(),
		"unobstructed branches in a reverse view"
	)
	air.apply(2.64)
	await _capture("gust")
	var moved: int = _changes(a, player.viewport.get_texture().get_image())
	print("WIND garden ", moved)
	_expect(moved > 90, "garden sways")
	if other:
		var difference: int = _changes(b, other.viewport.get_texture().get_image())
		print("WIND second ", difference)
		_expect(
			difference > 58 and other.world.traveller.season == "winter",
			"independent snowy branches"
		)
	await _sweep("meadow", Vector3(6.84, 0.81, 189.92), Vector3(6.28, 0.73, 188.42))
	await _sweep("shore", Vector3(12.51, 0.47, 39.46), Vector3(11.98, 0.49, 38.47))


func _sweep(label: String, at: Vector3, target: Vector3) -> void:
	stage.traveller.place(SchoolPaths.flat(at) + Vector2(0, 3.8), 0)
	simulate(player, 0.62)
	stage.weather.hide()
	stage.camera.position = at
	stage.camera.look_at(target)
	stage.camera.fov = 52
	stage.lake.update(stage, 0)
	air.apply(0.31)
	await _capture(label)
	var quiet: Image = player.viewport.get_texture().get_image()
	air.apply(1.81)
	await _capture(label + "_wind")
	var moving: Image = player.viewport.get_texture().get_image()
	var changed: int = _changes(quiet, moving)
	print("WIND ", label, " live ", changed)
	_expect(changed > 400, "local gust " + label)
