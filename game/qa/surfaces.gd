extends SchoolProbe

## Lighting is checked on the actual colour buffer. Switching off a lamp
## should affect the carving but not turn the entire pumpkin black.
var player: PlayerScreen
var other: PlayerScreen
var stage: Stage
var walker: Traveller
var lens: Camera3D
var default_fov: float


func exercise() -> void:
	player = pupil()
	stage = player.world
	walker = stage.traveller
	lens = stage.camera
	default_fov = lens.fov
	player.ui.hide()
	if game.players.size() == 2:
		other = pupil(1)
		other.ui.hide()
		_set_term(other, 1)
	_set_term(player, 0)
	_cornices(stage, false)
	if other:
		_cornices(other.world, true)
	_harvest(true)
	await _pumpkin()
	await _walks()
	await _masonry()
	_set_term(player, 1)
	_harvest(false)
	_cornices(stage, true)
	await _ground()
	await _cloth()
	_set_term(player, 3)
	_cornices(stage, false)
	if other:
		_cornices(other.world, true)
	await _wood()


func _set_term(person: PlayerScreen, season: int) -> void:
	person.save.change_day(season * 21)
	person.world.sync_season()
	person.world.traveller.home()
	simulate(person, 1.26)


func _cornices(world: Stage, frozen: bool) -> void:
	var bridge: WorldPiece = world.court.get_node("Architecture/CoveredWalks")
	var snow: int = 0
	var stone: int = 0
	var correct: bool = true
	for part: Node in bridge.art.get_children():
		if part is GeometryInstance3D:
			var surface: GeometryInstance3D = part
			if surface.has_meta("season_surface"):
				snow += 1
				correct = correct and surface.visible == frozen
			else:
				stone += 1
				correct = correct and surface.visible
	_expect(snow > 0 and stone > 0 and correct, "snow and stone in " + world.traveller.season)


func _frame(eye: Vector3, target: Vector3, angle: float = 52) -> void:
	lens.position = eye
	lens.look_at(target)
	lens.fov = angle
	stage.weather.hide()
	stage.effects.hide()
	stage.contact.hide()
	walker.hero.hide()
	walker.pet.hide()


func _image() -> Image:
	return lens.get_viewport().get_texture().get_image()


func _harvest(autumn: bool) -> void:
	var arrangements: Node3D = stage.court.get_node("Урожай")
	var lights: Dictionary[WorldPiece,Vector3] = {}
	for lamp: Lanterns.Lamp in stage.lights.lights:
		if lamp.piece and arrangements.is_ancestor_of(lamp.piece):
			_expect(not lights.has(lamp.piece), "single candle in " + str(lamp.piece.name))
			lights[lamp.piece] = lamp.at
	_expect(lights.size() == (3 if autumn else 0), "seasonal candles " + walker.season)
	for arrangement: WorldPiece in arrangements.get_children():
		var localised: bool = (
			lights.has(arrangement) and arrangement.to_local(lights[arrangement]).length() < 0.45
		)
		_expect(
			autumn == localised and autumn == is_instance_valid(arrangement.art),
			"own pivot " + str(arrangement.name)
		)


func _pumpkin() -> void:
	var harvest: WorldPiece = stage.court.get_node("SeasonalGift")
	var bulb: Lanterns.Lamp
	for lamp: Lanterns.Lamp in stage.lights.lights:
		if lamp.piece == harvest and lamp.at.distance_to(harvest.global_position) < 0.77:
			bulb = lamp
			break
	if not bulb:
		_expect(false, "select a carved pumpkin")
		return
	var face: Vector3 = bulb.at
	var angle: float = -0.47
	var near: Vector3 = face + Vector3.BACK.rotated(Vector3.UP, angle) * 2.65
	walker.place(SchoolPaths.flat(near), angle)
	simulate(player, 0.65)
	stage.lights.hide()
	_frame(near + Vector3.UP * 0.17, face, 44)
	await _capture("harvest")
	var on: Vector2i = _carving(_image())
	var aim: WandAim = stage.pick(lens.unproject_position(face), false)
	_expect(
		aim.kind == WandAim.Target.LAMP and stage.lights.lights[aim.index] == bulb,
		"aim at the carved pumpkin"
	)
	if aim.kind == WandAim.Target.LAMP and stage.lights.lights[aim.index] == bulb:
		stage.cast_at(aim)
		_expect(bulb.active, "pumpkin burns during flight")
		for i: int in range(84):
			stage.effects.advance(1.0 / 60, walker.hero)
	else:
		_resume()
		return
	_expect(not bulb.active, "pumpkin candle goes out")
	await _capture("harvest_dark")
	var off: Vector2i = _carving(_image())
	print("PUMPKIN bright pixels ", on.x, " -> ", off.x, " skin ", on.y, " -> ", off.y)
	_expect(on.x > 55 and off.x < on.x * 0.48, "two eyes and the smile go out")
	_expect(off.y > 370 and off.y > on.y * 0.78, "orange skin stays visible")
	game.session.toggle_lamp(bulb.key)
	await _capture("harvest_back")
	var again: Vector2i = _carving(_image())
	_expect(again.x > on.x * 0.87, "relight the pattern")
	_resume()


func _carving(view: Image) -> Vector2i:
	var counts: Vector2i
	var center: Vector2i = view.get_size() / 2
	var span: int = roundi(minf(view.get_width(), view.get_height()) * 0.265)
	var limit: Vector2i = Vector2i(span, roundi(span * 0.53))
	for y: int in range(center.y - limit.y, center.y + limit.y, 2):
		for x: int in range(center.x - limit.x, center.x + limit.x, 2):
			var c: Color = view.get_pixel(x, y)
			if c.r > 0.72 and c.g > 0.52:
				counts.x += 1
			elif c.r > 0.28 and c.g < c.r * 0.59 and c.b < c.r * 0.39:
				counts.y += 1
	return counts


func _resume() -> void:
	stage.lights.show()
	stage.weather.show()
	stage.effects.show()
	stage.contact.show()
	walker.hero.show()
	walker.pet.show()
	lens.fov = default_fov


func _walks() -> void:
	var bridge: WorldPiece = stage.court.get_node("Architecture/CoveredWalks")
	_expect(bridge.fixtures.size() == 22, "all gallery fixtures decoded")
	walker.place(Vector2(-9.45, -15.31), PI / 2)
	simulate(player, 0.91)
	_frame(Vector3(-7.93, 5.61, -15.34), Vector3(-14.6, 5.68, -15.34), 64)
	await _capture("walkway")
	var lamps: Array[Lanterns.Lamp] = []
	for lamp: Lanterns.Lamp in stage.lights.lights:
		if lamp.piece == bridge:
			lamps.append(lamp)
	var hit: Lanterns.Lamp
	for lamp: Lanterns.Lamp in lamps:
		if lens.is_position_behind(lamp.at):
			continue
		var point: Vector2 = lens.unproject_position(lamp.at)
		var aim: WandAim = stage.pick(point, false)
		if aim.kind == WandAim.Target.LAMP and stage.lights.lights[aim.index] == lamp:
			stage.cast_at(aim)
			hit = lamp
			break
	if not hit:
		_expect(false, "visible switch in covered walks")
		_resume()
		return
	_expect(lamps.size() == 22 and hit.active, "22 lights in the crossing")
	for i: int in range(92):
		stage.effects.advance(1.0 / 60, walker.hero)
	stage.lights.around(hit.at, stage.time, false)
	_expect(
		not hit.active and not stage.lights.has_light_at(hit.at), "retire the selected point light"
	)
	var lit_count: int = 0
	for lamp: Lanterns.Lamp in lamps:
		if lamp.active:
			lit_count += 1
	_expect(lit_count == 21, "adjacent gallery bulbs remain on")
	if other:
		var matching: bool = false
		for lamp: Lanterns.Lamp in other.world.lights.lights:
			if lamp.key.is_equal_approx(hit.key):
				matching = not lamp.active
		_expect(matching, "other view receives the same switch")
	await _capture("walkway_dark")
	game.session.toggle_lamp(hit.key)
	_resume()


func _masonry() -> void:
	walker.place(Vector2(-11.7, 1.5), PI / 2)
	simulate(player, 1.1)
	_frame(Vector3(-12.47, 2.4, 1.07), Vector3(-14.52, 2.97, 3.54), 54)
	await _contrast(stage.court, "stone", "relief")


func _wood() -> void:
	walker.place(Vector2(-26, 1.5), PI / 2)
	simulate(player, 1.2)
	_frame(Vector3(-23.56, 0.96, 2.38), Vector3(-25.08, 0.17, 1.27), 55)
	await _contrast(stage.court, "boards", "relief")


func _collect(root: Node, tag: String, values: Dictionary[ShaderMaterial,float]) -> void:
	for child: Node in root.get_children():
		if child is Node3D and not (child as Node3D).visible:
			continue
		if child is GeometryInstance3D:
			var geometry: GeometryInstance3D = child
			var mat: ShaderMaterial = geometry.material_override as ShaderMaterial
			if mat and mat.shader and not values.has(mat):
				var value: Variant = mat.get_shader_parameter(tag)
				if value != null and School.number(value) > 0:
					values[mat] = School.number(value)
		else:
			_collect(child, tag, values)


func _contrast(root: Node, label: String, tag: String) -> void:
	var values: Dictionary[ShaderMaterial,float] = {}
	_collect(root, tag, values)
	_expect(not values.is_empty(), "affected " + label + " materials")
	await _capture(label)
	var raised: Image = _image()
	for paint: ShaderMaterial in values:
		paint.set_shader_parameter(tag, 0.0)
	await _capture(label + "_plain")
	var level: Image = _image()
	for paint: ShaderMaterial in values:
		paint.set_shader_parameter(tag, values[paint])
	var count: int = _changed(raised, level)
	print("DETAIL ", label, " materials ", values.size(), " pixels ", count)
	_expect(count > 110, "visible difference in " + label)
	_resume()


func _changed(a: Image, b: Image) -> int:
	var count: int = 0
	for y: int in range(0, a.get_height(), 3):
		for x: int in range(0, a.get_width(), 3):
			var color: Color = a.get_pixel(x, y)
			var flat: Color = b.get_pixel(x, y)
			if absf(color.get_luminance() - flat.get_luminance()) > 0.009:
				count += 1
	return count


func _ground() -> void:
	var floor_piece: WorldPiece = stage.court.get_node("Flagstones")
	_frame(Vector3(-0.2, 0.79, 11.02), Vector3(0, 0, 9.76), 58)
	await _capture("snow")
	var real: Image = _image()
	var mesh: MeshInstance3D = floor_piece.art.get_child(0) as MeshInstance3D
	var mat: ShaderMaterial = mesh.material_override as ShaderMaterial
	var grain: Texture2D = mat.get_shader_parameter("grit")
	var smooth: Image = Image.create_empty(8, 8, false, Image.FORMAT_RGBA8)
	smooth.fill(Color(0.5, 0.5, 0.5, 0.1))
	mat.set_shader_parameter("grit", ImageTexture.create_from_image(smooth))
	await _capture("snow_plain")
	var count: int = _changed(real, _image())
	mat.set_shader_parameter("grit", grain)
	print("DETAIL snow pixels ", count)
	_expect(grain != null and count > 600, "snow grain in the render target")
	_resume()


func _cloth() -> void:
	walker.home()
	simulate(player, 0.61)
	var cloth: Node3D = walker.hero
	var target: Vector3 = cloth.global_position + Vector3.UP * 1.13
	_frame(target + Vector3(0.46, 0.13, 1.11), target, 46)
	cloth.show()
	await _contrast(cloth, "threads", "weave")
