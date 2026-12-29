extends SchoolProbe

## Read back both the small light map and the final lit surface. Moving
## or hiding a marker in one world must not recolour the other view.
var player: PlayerScreen
var stage: Stage
var partner: Stage
var lamp: WorldPiece
var patch: LightPatch


func exercise() -> void:
	player = pupil()
	stage = player.world
	if game.players.size() == 2:
		var second: PlayerScreen = pupil(1)
		partner = second.world
		_prepare(second, 0)
	_prepare(player, 1)
	lamp = stage.court.get_node("Lanterns/West1")
	patch = lamp.get_node("Свет у подножия")
	var target: Vector3 = lamp.global_position + Vector3(1.33, 0, 0.62)
	_observe(stage, target)
	if partner:
		_observe(partner, target)
	await _capture("pool")
	var field: GroundLight = stage.bounce
	var on: Color = field.weights_at(lamp.global_position)
	var lit: Color = _floor(stage, target)
	print("BOUNCE patch ", on, " floor ", lit, " area ", field.area, " draws ", field.revision)
	_expect(on.r > 0.83 and on.b > 0.85, "pool and post shadow")
	var changed: int = field.revision
	var other_draws: int = partner.bounce.revision if partner else 0
	var second_floor: Color = _floor(partner, target) if partner else Color.BLACK
	patch.strength = 0
	await _capture("no_pool")
	var off: Color = field.weights_at(lamp.global_position)
	var dark: Color = _floor(stage, target)
	print("BOUNCE muted ", off, " floor ", dark, " delta ", lit - dark)
	_expect(off.r + 0.65 < on.r and is_equal_approx(off.b, on.b), "independent shade")
	_expect(
		lit.r - dark.r > 0.04 and lit.r - dark.r > lit.b - dark.b + 0.024,
		"warmth on visible paving"
	)
	_expect(field.revision == changed + 1, "one redraw for inspector edit")
	if partner:
		_expect(other_draws == partner.bounce.revision, "no repaint in other season")
		var delta: Color = _floor(partner, target) - second_floor
		_expect(absf(delta.r) < 0.016, "untouched second view")
	patch.strength = 0.92
	await _frames(3)
	var key: Vector3 = lamp.bulb_key(lamp.fixtures[0])
	game.session.toggle_lamp(key)
	await _capture("unlit")
	var magic: Color = field.weights_at(lamp.global_position)
	_expect(magic.is_equal_approx(off), "wand removes pool")
	game.session.toggle_lamp(key)
	await _frames(3)
	_expect(field.weights_at(lamp.global_position).is_equal_approx(on), "wand relights pool")
	var initial: Vector3 = lamp.global_position
	var shift: Vector3 = Vector3(7.5, 0, -0.75)
	lamp.global_position += shift
	await _frames(4)
	var new_pool: Color = field.weights_at(initial + shift)
	var old_pool: Color = field.weights_at(initial)
	print("BOUNCE moved ", old_pool, " -> ", new_pool)
	_expect(
		old_pool.r + 0.65 < on.r and new_pool.r > 0.86 and new_pool.b > 0.8, "follow moved source"
	)
	lamp.global_position = initial
	await _frames(4)
	changed = field.revision
	simulate(player, 2.1)
	await _frames(10)
	_expect(field.revision == changed, "no redraw while walking")
	await _cold(field)
	await _branch_lights()


func _cold(field: GroundLight) -> void:
	var stone: WorldPiece = stage.valley.get_node("Roads/Crystals/Cluster1")
	var cold: Color = field.weights_at(stone.global_position)
	var basin: LakeSurface = stage.valley.get_node("MoonLake")
	var lake: Color = field.weights_at(basin.global_position)
	var tree: WorldPiece = stage.valley.get_node("Roads/Treeline/Maple001")
	var under: Color = field.weights_at(tree.global_position)
	print("BOUNCE blue crystal ", cold, " lake ", lake, " grove ", under)
	_expect(cold.g > 0.81 and lake.g > 0.5, "ice light follows basin and crystals")
	_expect(under.b > 0.75, "shade under a batched tree")
	var shade: LightPatch = tree.get_node("Тень под кроной")
	shade.hide()
	await _frames(4)
	var exposed: Color = field.weights_at(tree.global_position)
	_expect(under.b - exposed.b > 0.31, "contact shadow is local")
	shade.show()


func _branch_lights() -> void:
	var lights: Garland = stage.court.get_node("Trees/LanternTree/Гирлянда")
	if not lights.sparkle:
		_expect(false, "winter ornaments")
		return
	_expect(
		lights.sparkle.visible and lights.sparkle.count == 399, "399 lights in one ornament batch"
	)
	if partner:
		var other: Garland = partner.court.get_node("Trees/LanternTree/Гирлянда")
		_expect(not other.sparkle or not other.sparkle.visible, "autumn lanterns on other screen")
	var tree: WorldPiece = lights.get_parent() as WorldPiece
	var eye: Camera3D = stage.camera
	eye.position = tree.global_position + Vector3(-3.65, 4.7, 9.3)
	eye.look_at(tree.global_position + Vector3.UP * 4.77)
	stage.lights.show()
	stage.weather.hide()
	await _capture("ornaments")
	var lit: Image = eye.get_viewport().get_texture().get_image()
	lights.sparkle.hide()
	await _capture("no_ornaments")
	var dark: Image = eye.get_viewport().get_texture().get_image()
	var active: int = 0
	var white: int = 0
	for y: int in range(0, lit.get_height(), 3):
		for x: int in range(0, lit.get_width(), 3):
			var color: Color = lit.get_pixel(x, y)
			var difference: Color = color - dark.get_pixel(x, y)
			if difference.r > 0.055 and difference.r > difference.b:
				active += 1
			if minf(color.r, minf(color.g, color.b)) > 0.98:
				white += 1
	var area: float = float(lit.get_width() * lit.get_height()) / 9
	print("GARLAND lit ", active / area, " white ", white / area)
	_expect(active > area * 0.01 and white < area * 0.04, "glowing garland without white-out")
	lights.sparkle.show()
	_prepare(player, 2)
	_expect(not lights.sparkle.visible, "remove winter lights in spring")
	_prepare(player, 1)
	_expect(
		lights.sparkle.visible and lights.get_child_count(true) == 1,
		"one batch after switching back"
	)


func _prepare(person: PlayerScreen, term: int) -> void:
	person.ui.hide()
	person.save.change_day(term * 21)
	person.world.sync_season()
	person.world.traveller.home()
	simulate(person, 1.3)


func _observe(world: Stage, point: Vector3) -> void:
	world.weather.hide()
	world.lights.hide()
	world.traveller.hero.hide()
	world.traveller.pet.hide()
	world.contact.hide()
	var view: Camera3D = world.camera
	view.position = point + Vector3(0, 4.76, 3.98)
	view.look_at(point)
	view.fov = 52


func _floor(world: Stage, point: Vector3) -> Color:
	var image: Image = world.camera.get_viewport().get_texture().get_image()
	var pixel: Vector2i = Vector2i(world.camera.unproject_position(point))
	var sum: Color = Color(0, 0, 0, 0)
	for y: int in range(-10, 11):
		for x: int in range(-10, 11):
			sum += image.get_pixelv(pixel + Vector2i(x, y))
	return sum / 441
