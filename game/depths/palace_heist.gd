class_name PalaceHeist
extends SchoolActivity

const WINGS: Array[String] = ["bracelet", "gallery", "chamber"]
const GOALS: Dictionary[String, String] = {
	"bracelet": "Тайный ход в избушке Нимфадоры",
	"gallery": "Через галерею к покоям Нерея",
	"chamber": "Подмени браслет в покоях Нерея",
	"return": "Верни браслет Эмме у озера",
	"done": "Эмма получила свой браслет",
}
const STROKE: float = 0.28
const SIGNAL: Color = Color("ff7760")
var maze: PalaceMaze
var taken: bool = false
var _player: PlayerScreen
var _camera: Camera3D
var _pose: Transform3D
var _far: float
var _field: float
var _sea: Environment
var _wing: PalaceWing
var _from: Vector2i
var _motion: float = 0
var _warning: float = 0
var _elapsed: float = 0
var _revealed: bool = false


func _init(player: PlayerScreen) -> void:
	_player = player
	player.controls.clear()
	player.world.traveller.cancel()
	player.menu.open("palace-heist", "Тайный ход")
	player.menu.activity = self
	player.ui.hide()
	_camera = player.world.camera
	_pose = _camera.global_transform
	_field = _camera.fov
	_far = _camera.far
	_sea = _camera.environment
	var water: Environment = Environment.new()
	water.background_mode = Environment.BG_COLOR
	water.background_color = Color("06152c")
	water.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	water.ambient_light_color = Color("e2f5ff")
	water.ambient_light_energy = 0.91
	water.fog_enabled = true
	water.fog_light_color = Color("0d456d")
	water.fog_density = 0.018
	_camera.environment = water
	_camera.far = 54
	_camera.fov = 49
	_open_wing()


func _open_wing() -> void:
	if _wing:
		_wing.hide()
		_wing.queue_free()
	_wing = PalaceWing.new()
	_wing.position = Vector3(0, -235, 0)
	_player.world.add_child(_wing)
	var step: String = _player.save.heist
	if step != "chamber":
		maze = PalaceMaze.new(step == "gallery")
		_from = maze.start
	else:
		maze = null
	_wing.build(_player, maze)
	advance(_player.menu, 0)


func _save(step: String) -> void:
	_player.save.heist = step
	_player.context.ledger.store()
	_player.sound.play("seal", 0.67, 1.1)


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	var aspect: float = page.size.x / maxf(1, page.size.y)
	if not maze:
		_ceremony(aspect, delta)
		return
	_warning = maxf(0, _warning - delta)
	if _motion > 0:
		_motion = maxf(0, _motion - delta)
		if _motion == 0:
			_wing.warn(maze)
			if maze.position == maze.gate:
				_save("chamber" if maze.inner else "gallery")
				_open_wing()
				return
	var blend: float = 1 - smoothstep(0, STROKE, _motion)
	_wing.swim(maze, _from, blend, age, delta)
	var centre: Vector3 = _wing.hero.position + Vector3.UP * 0.43
	var margin: float = minf(2.5, 1.46 * aspect) * PalaceWing.TILE
	var edge: float = (maze.rows[0].length() - 1) * PalaceWing.TILE
	centre.x = clampf(centre.x, margin, edge - margin)
	centre = _wing.to_global(centre)
	var distance: float = clampf(0.94 / aspect, 1, 1.96)
	_camera.global_position = centre + Vector3(0, 15.6, 8.7) * distance
	_camera.look_at(centre)


func _ceremony(aspect: float, delta: float) -> void:
	var switched: bool = _player.save.heist == "return"
	if switched:
		_elapsed += delta
		if _elapsed > 2.67 and not _revealed:
			_revealed = true
			_player.sound.cue("jingle")
	_wing.reveal(taken, switched, _elapsed, age, delta)
	var wide: float = smoothstep(0.3, 2.6, _elapsed)
	var aim: Vector3 = _wing.global_position + Vector3.UP * (1.94 - 0.18 * wide)
	var offset: Vector3 = Vector3(0, 0.89 + 0.54 * wide, 2.81 + wide * 2.06)
	_camera.global_position = aim + offset * clampf(0.98 / aspect, 1, 1.98)
	_camera.look_at(aim)


func _step(direction: Vector2i) -> void:
	if _motion > 0 or _warning > 0:
		return
	if maze.position + direction in maze.lit:
		_warning = 1.45
		maze.reset()
		_from = maze.start
		_wing.warn(maze)
		_player.sound.play("oops", 0.7)
		return
	_from = maze.position
	if maze.move(direction):
		_motion = STROKE
		_player.sound.play("lift", 0.25, 1.38 if direction != Vector2i.ZERO else 0.8)


func press(player: PlayerScreen, key: StringName, down: bool) -> bool:
	if not down:
		return false
	if key == &"pause":
		return choose(player, "back")
	if key in [&"use", &"jump"]:
		return choose(player, "wait" if maze else "interact")
	if key in PalaceMaze.DIRECTIONS:
		return choose(player, key)
	return false


func choose(player: PlayerScreen, key: String) -> bool:
	if key in ["back", "close"]:
		player._close()
	elif maze and key.begins_with("tile/"):
		var direct: StringName = key.get_slice("/", 1)
		if direct in PalaceMaze.DIRECTIONS:
			_step(PalaceMaze.DIRECTIONS[direct])
	elif maze and key in PalaceMaze.DIRECTIONS:
		_step(PalaceMaze.DIRECTIONS[key])
	elif not maze and key == "interact":
		if not taken:
			taken = true
			player.sound.play("bell", 0.66)
		elif player.save.heist == "chamber":
			_save("return")
		elif _elapsed >= 3.7:
			player._close()
			player.world.depths.leave_palace()
	return true


func finish() -> void:
	_camera.environment = _sea
	_camera.far = _far
	_camera.fov = _field
	_camera.global_transform = _pose
	_wing.queue_free()
	_player.ui.show()
	_player.ui.toast(GOALS[_player.save.heist], 3.7)


func paint(page: SchoolMenu) -> void:
	var small: bool = page.size.y < 510 or page.size.x < 570
	if not maze:
		_story(page, small)
		return
	var compact: bool = page.size.x < 510
	var width: float = minf(page.size.x - (61 if compact else 216), 491)
	var x: float = 8 if compact else (page.size.x - width) / 2
	var panel: Rect2 = Rect2(x, 9, width, 59 if small else 78)
	page.frame(panel, page.INK, page.EDGE, 17)
	var title: String = "II · Гранатовая галерея" if maze.inner else "I · Бирюзовый двор"
	var note: String = "К золотым воротам! Обходи красный свет."
	if _warning > 0:
		note = "Стража заметила тебя! Ещё раз."
	elif maze.position in maze.lit:
		note = "Ты в луче! Сделай шаг в тень."
	var heading: Rect2 = panel.grow_individual(-7, -3, -7, -panel.size.y * 0.48)
	var advice: Rect2 = panel.grow_individual(-5, -panel.size.y * 0.47, -5, -5)
	page.words(heading, title, 17 if small else 25, page.GOLD, page.DISPLAY)
	page.words(advice, note, 13 if small else 18)
	page.button("back", Rect2(page.size.x - 45, 10, 36, 36), "", false, "cross")
	_chart(page, small)
	_arrows(page, small)


func _chart(page: SchoolMenu, small: bool) -> void:
	var unit: float = 5 if small else 8
	var origin: Vector2 = Vector2(16, 16)
	if page.size.x < 510:
		origin.y = 87
	var size: Vector2 = Vector2(maze.rows[0].length(), maze.rows.size()) * unit
	page.frame(Rect2(origin, size).grow(6), page.INK, page.EDGE, 12)
	for y: int in range(maze.rows.size()):
		for x: int in range(maze.rows[y].length()):
			var tile: Vector2i = Vector2i(x, y)
			if maze.floor_at(tile):
				var color: Color = SIGNAL if tile in maze.lit else Color("4c7189")
				page.draw_rect(Rect2(origin + Vector2(tile) * unit, Vector2.ONE * unit), color)
	var pupil: Vector2 = origin + (Vector2(maze.position) + Vector2.ONE * 0.5) * unit
	var goal: Vector2 = origin + (Vector2(maze.gate) + Vector2.ONE * 0.5) * unit
	badge(page, goal, unit * 1.54, page.GOLD)
	page.draw_circle(pupil, unit * 0.96, page.DARK)
	page.draw_circle(pupil, unit * 0.74, page.MINT)


func _arrows(page: SchoolMenu, small: bool) -> void:
	var size: float = 40 if small else 52
	var stride: float = size + 7
	var centre: Vector2 = Vector2(page.size.x * 0.5, page.size.y - 14 - size * 0.5)
	if page.size.x < 460:
		centre.x = 100
	var scale: Vector2 = page.size / Vector2(_camera.get_viewport().get_visible_rect().size)
	for key: StringName in PalaceMaze.DIRECTIONS:
		var step: Vector2i = PalaceMaze.DIRECTIONS[key]
		var point: Vector2 = centre + Vector2(step.x * stride, mini(step.y, 0) * stride)
		if key == &"wait":
			point = Vector2(page.size.x - 12 - size * 1.36, centre.y)
			var box: Rect2 = Rect2(point - Vector2(size * 1.36, size / 2), Vector2(size * 2.72, size))
			var wait: String = "Опасно ждать" if maze.position in maze.lit else "Выждать"
			page.button(key, box, wait, false, "", 14 if small else 18)
			continue
		var bounds: Rect2 = Rect2(point - Vector2.ONE * size / 2, Vector2.ONE * size)
		page.button(key, bounds, "")
		var tile: Vector2i = maze.position + step
		var tint: Color = SIGNAL if tile in maze.lit else page.PAPER
		if not maze.floor_at(tile):
			tint = Color("8493a3")
		else:
			var centre_3d: Vector3 = _wing.to_global(PalaceWing.spot(tile))
			var tap: Vector2 = _camera.unproject_position(centre_3d) * scale
			var hit: Vector2 = Vector2.ONE * maxf(34, minf(page.size.y, page.size.x) * 0.153)
			var id: String = "tile/" + String(key)
			page.hit(id, Rect2(tap - hit * 0.5, hit))
			if page.hover == id:
				arrow(page, tap, Vector2(step), size * 0.27, tint)
		arrow(page, point, Vector2(step), size * 0.24, tint)


func _story(page: SchoolMenu, small: bool) -> void:
	var title: String = "Покои Нерея"
	var line: String = "На подушке два знакомых колокольчика. За дверью слышны шаги."
	var label: String = "Забрать браслет Эммы"
	if _player.save.heist == "return":
		if _elapsed < 3.7:
			title = "За занавесом"
			line = "Самозванец надевает браслет… Вода вспыхивает изумрудным светом!"
			label = ""
		else:
			title = "Риф · дворцовая стража"
			line = "Проклятие спало! Это Симфиниус! Я вижу, как он заточил Нерея в зеркале и украл корону. В темницу его!"
			label = "По течению к пристани"
	elif taken:
		line = "Браслет Эммы у тебя. Нужно успеть оставить на подушке подарок Нимфадоры!"
		label = "Положить браслет правды"
	var width: float = minf(623, page.size.x - 20)
	var point: int = 14 if small else 18
	var align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_CENTER
	var height: float = page.TEXT.get_multiline_string_size(line, align, width - 26, point).y
	var panel: Rect2 = Rect2((page.size.x - width) / 2, page.size.y - height - 108, width, height + 99)
	page.frame(panel, page.INK, page.EDGE, 18)
	page.words(panel.grow_individual(-9, -3, -9, -height - 66), title, 21, page.GOLD, page.DISPLAY)
	page.lines(panel.grow_individual(-13, -35, -13, -52), line, point, page.PAPER, page.TEXT, align)
	if label:
		var area: Rect2 = Rect2(page.size.x / 2 - 135, panel.end.y - 47, 270, 39)
		page.button("interact", area, label, true, "", 16)
	page.button("back", Rect2(page.size.x - 49, 12, 38, 38), "", false, "cross")
