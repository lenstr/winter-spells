class_name ValleySpell
extends SchoolActivity

## Each camera has its own little glass window and its own puzzle. Solving
## returns the light to the actual rose or beacon at which we found it.
const TITLES: Array[String] = [
	"Лунная роза", "Круг камней", "Поляна кристаллов", "Ветряная мельница"
]
const CLUES: Array[String] = [
	"Веди бабочку по веточкам. Разбуди каждый бутон один раз, а розу оставь напоследок.",
	"Поворачивай голубые зеркала. Проведи луч от месяца к звезде.",
	"Розовый кристалл делит луч надвое. Зажги обе звезды одновременно.",
	"Золотая шестерёнка поворачивает и кристалл. Направь свет к обеим звёздам."
]
const DIAL: PackedScene = preload("res://game/valley/glass_dial.tscn")

var dial: GlassDial
var _source: SchoolTrigger
var _world: Stage
var _hud: GameOverlay
var _shade: MeshInstance3D
var _square: Rect2
var _hint: int = -1
var _line: String = ""
var _until: float = 0.0
var _finished: float = -1.0


func _init(player: PlayerScreen, marker: SchoolTrigger) -> void:
	player.controls.clear()
	_source = marker
	_world = player.world
	_world.traveller.cancel()
	_world.traveller.velocity = Vector2.ZERO
	_hud = player.ui
	_hud.hide()
	var page: SchoolMenu = player.menu
	if marker.key == "owls":
		_letter(page)
		return
	dial = DIAL.instantiate() as GlassDial
	dial.preview = 0 if marker.key == "garden" else marker.index + 1
	var title: String = TITLES[dial.preview]
	page.open("glass", title, "Совиная почта" if dial.preview == 0 else "Огни долины")
	page.activity = self
	_lightbox()
	_world.camera.add_child(dial)
	_fit(page)
	var first: int = 1 if dial.trail else dial.optics.hint()
	page.reset_focus("glass/%d" % first)
	_world.sound.play("bell", 0.44, 1.18)


func _letter(page: SchoolMenu) -> void:
	var text: String = (
		"«Отнеси бабочку из письма в сад напротив. Пусть она разбудит все семь бутонов "
		+ "и только потом коснётся моих лепестков.\nТвоя лунная роза»"
	)
	_hud.task_title = "Совиная почта"
	_hud.task_text = "К лунной розе"
	page.open("moon-mail", "Письмо из сада", "Совиная почта", text)
	page.add("to/garden", "К лунной розе", "heart", "", true)
	page.add("close", "Поищу без подсказки", "right")
	_hud.show()


func _lightbox() -> void:
	_shade = MeshInstance3D.new()
	_shade.name = "Полумрак"
	var dim: StandardMaterial3D = StandardMaterial3D.new()
	dim.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dim.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dim.albedo_color = Color("090e25a8")
	dim.disable_fog = true
	var panel: QuadMesh = QuadMesh.new()
	panel.size = Vector2(18, 12)
	_shade.mesh = panel
	_shade.material_override = dim
	_shade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_shade.position = Vector3.FORWARD * 0.68
	_world.camera.add_child(_shade)


func _wide(size: Vector2) -> bool:
	return size.x >= 510 and size.aspect() >= 1.23


func _size(size: Vector2) -> Rect2:
	var short: bool = size.y < 556
	var gap: float = 12 if short else 25
	var margin: float = 12 if short else 22
	if _wide(size):
		var panel: float = _panel_width(size)
		var side: float = minf(610, minf(size.y - 2 * margin, size.x - panel - gap - 2 * margin))
		return Rect2((size.x - panel - gap - side) / 2, (size.y - side) / 2, side, side)
	var available: float = size.y - (188 if short else 258)
	var width: float = minf(572, minf(available, size.x - 26))
	return Rect2((size.x - width) / 2, (size.y - width) / 2 + (9 if short else 17), width, width)


func _panel_width(size: Vector2) -> float:
	return clampf(size.x * 0.335, 248, 336)


func _fit(page: SchoolMenu) -> void:
	if not page.size.x or not page.size.y:
		return
	_square = _size(page.size)
	var camera: Camera3D = _world.camera
	var ratio: Vector2 = camera.get_viewport().get_visible_rect().size / page.size
	var pixel: Vector2 = _square.get_center() * ratio
	var at: Vector3 = camera.project_position(pixel, 0.35)
	var right: Vector3 = camera.project_position(
		pixel + Vector2.RIGHT * _square.size.x * ratio.x, 0.35
	)
	dial.position = camera.to_local(at)
	dial.scale = Vector3.ONE * at.distance_to(right)


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	_fit(page)
	dial.update_pose(age, delta)
	if _source.index == 2 and dial.optics:
		_world.buildings.update(delta)


func finish() -> void:
	if is_instance_valid(dial):
		dial.hide()
		dial.queue_free()
	if is_instance_valid(_shade):
		_shade.hide()
		_shade.queue_free()
	_hud.show()


func choose(player: PlayerScreen, key: String) -> bool:
	if key == "glass-guide":
		_hint = dial.trail.hint() if dial.trail else dial.optics.hint()
		if _hint >= 0:
			player.menu.focus_action("glass/%d" % _hint)
			_world.sound.play("pages", 0.4)
			if dial.trail and _hint in dial.trail.route:
				_tip("Ветка здесь кончается. Вернись на один цветок назад.", 4)
			else:
				_tip("Следуй за золотыми искорками.", 3)
		return true
	if key == "glass-back" and dial.trail and dial.trail.route.size() > 1:
		_visit(dial.trail.route[-2], player.menu)
		return true
	if not key.begins_with("glass/"):
		return false
	if _finished >= 0:
		return true
	var value: String = key.get_slice("/", 1)
	if not value.is_valid_int():
		return true
	var index: int = value.to_int()
	if dial.trail:
		_visit(index, player.menu)
	elif index >= 0 and index < dial.optics.mirrors.size():
		_rotate(index, player.menu)
	return true


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down or _finished >= 0:
		return false
	if action == &"cast":
		return choose(player, player.menu.focused)
	var number: int = String(action).to_int()
	if number > 0 and number <= 9:
		return choose(player, "glass/%d" % (number - 1))
	return false


func _tip(label: String, duration: float) -> void:
	_line = label
	_until = age + duration


func _visit(index: int, page: SchoolMenu) -> void:
	var trail: MoonTrail = dial.trail
	var step: MoonTrail.Step = trail.visit(index)
	_hint = -1
	_until = 0.0
	match step:
		MoonTrail.Step.EARLY:
			_tip("Роза ещё спит. Сначала разбуди остальные бутоны.", 3)
		MoonTrail.Step.CLOSED:
			_tip("Этот цветок уже открыт. Выбери соседний бутон.", 3)
		MoonTrail.Step.FAR:
			_tip("Здесь нет веточки. Перелети на соседний бутон.", 3)
		MoonTrail.Step.STILL:
			_tip("Выбери, на какой бутон перелететь.", 3)
		MoonTrail.Step.BLOOM:
			_complete(page)
			return
		MoonTrail.Step.MOVED, MoonTrail.Step.REWIND:
			page.focus_action("glass/%d" % index)
			_world.sound.play("bell", 0.6, 0.83 + trail.route.size() * 0.082)
			if trail.stuck():
				_tip("Дальше пути нет. Нажми «Назад» и попробуй другую веточку.", 6)
			elif step == MoonTrail.Step.REWIND:
				_tip("Теперь можно выбрать другой путь.", 2)
			elif trail.route.size() == MoonTrail.ROSE:
				_tip("Все семь! Теперь лети к розе.", 6)
			return
	_world.sound.play("pages", 0.41, 0.8)


func _rotate(index: int, page: SchoolMenu) -> void:
	_hint = -1
	_until = 0.0
	var puzzle: BeaconOptics = dial.optics
	var previous: int = puzzle.lit.size()
	puzzle.turn(index)
	page.focus_action("glass/%d" % index)
	if puzzle.complete():
		_complete(page)
	elif puzzle.lit.size() > previous:
		_world.sound.play("star", 0.42, 0.84)
		_tip("Одна звезда сияет! Найди путь ко второй.", 2.8)
	else:
		_world.sound.play("bell", 0.47, 0.79 + index * 0.12)


func _complete(page: SchoolMenu) -> void:
	_finished = age
	_world.errands.restore_light(_source)
	if dial.trail:
		_hud.task_title = "Совиная почта"
		_hud.task_text = "Роза расцвела"
	else:
		var count: int = _world.save.beacons.size()
		_hud.task_title = "Огни долины"
		_hud.task_text = "К лесничему" if count == 3 else "Маяки · %d из 3" % count
	page.reset_focus(_destination())


func _destination() -> String:
	return "close" if dial.trail else "to/" + _world.errands.destination()


func _message() -> String:
	if _finished < 0:
		return _line if age < _until else CLUES[dial.preview]
	if dial.trail:
		return "Все бутоны проснулись. Лунная роза раскрывает лепестки!"
	if _world.save.beacons.size() == 3:
		return "Маяки горят! Лесничий ждёт тебя в своей хижине."
	var next: String = _world.errands.destination()
	var title: String = str(_world.context.paths.site(next).get("title", ""))
	return "Звезда зажглась! Следующая остановка — " + title + "."


func _progress() -> String:
	if dial.trail:
		var count: int = mini(dial.trail.route.size() - 1, 7)
		return "Бутоны · %d из 7" % count
	return "Звёзды · %d из %d" % [dial.optics.lit.size(), dial.optics.stars.size()]


func paint(page: SchoolMenu) -> void:
	page.page_rect = Rect2(Vector2.ZERO, page.size)
	if dial.optics:
		_rays(page)
	else:
		_blossoms(page)
	if _wide(page.size):
		_sidebar(page)
	else:
		_stack(page)
	if _finished >= 0:
		_celebrate(page)


func _sidebar(page: SchoolMenu) -> void:
	var height: float = minf(396, page.size.y - 20)
	var width: float = _panel_width(page.size)
	var x: float = page.size.x - _square.position.x - width
	var box: Rect2 = Rect2(x, (page.size.y - height) / 2, width, height)
	_panel(page, box)
	var inner: Rect2 = box.grow(-16)
	var compact: bool = height < 342
	var top: float = inner.position.y
	var h: float = 22 if compact else 28
	page.words(
		Rect2(inner.position.x, top, inner.size.x, h),
		page.subtitle.to_upper(),
		13,
		page.GOLD,
		page.BOLD
	)
	page.words(
		Rect2(inner.position.x, top + h, inner.size.x, h + 14),
		page.title,
		26 if compact else 32,
		page.PAPER,
		page.DISPLAY
	)
	page.words(
		Rect2(inner.position.x, top + 2 * h + 17, inner.size.x, h),
		_progress(),
		16,
		page.MINT,
		page.BOLD
	)
	var text: Rect2 = inner.grow_individual(-2, -(3 * h + 26), -2, 0)
	page.lines(
		text, _message(), 16 if compact else 19, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER
	)
	_buttons(page, inner, true)


func _stack(page: SchoolMenu) -> void:
	var compact: bool = page.size.y < 556
	var width: float = minf(page.size.x - 22, 576)
	var x: float = (page.size.x - width) / 2
	var height: float = 90 if compact else 124
	var y: float = _square.position.y - height - (6 if compact else 14)
	var card: Rect2 = Rect2(x, y, width, height)
	_panel(page, card)
	var header: Rect2 = Rect2(x + 13, y + 5, width - 26, 30 if compact else 43)
	var left: Rect2 = header
	left.size.x -= 108
	var title: String = page.title
	if width < 437:
		if dial.preview == 2:
			title = "Кристаллы"
		elif dial.preview == 3:
			title = "Мельница"
	page.words(
		left, title, 22 if compact else 28, page.PAPER, page.DISPLAY, HORIZONTAL_ALIGNMENT_LEFT
	)
	var right: Rect2 = Rect2(header.end.x - 107, y + 5, 107, header.size.y)
	page.words(right, _progress(), 13, page.MINT, page.BOLD, HORIZONTAL_ALIGNMENT_RIGHT)
	var body: Rect2 = Rect2(x + 14, header.end.y + 2, width - 28, height - header.size.y)
	page.lines(
		body, _message(), 15 if compact else 17, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER
	)
	var controls: Rect2 = Rect2(x + 2, _square.end.y + (7 if compact else 17), width - 4, 43)
	_buttons(page, controls, false)


func _panel(page: SchoolMenu, frame: Rect2) -> void:
	page.frame(frame, Color("141b37fa"), Color("dba964"), 19, 1, 10, true)
	page.frame(frame.grow(-5), Color.TRANSPARENT, Color("e6ad7145"), 15)


func _buttons(page: SchoolMenu, box: Rect2, column: bool) -> void:
	var row: float = 40 if box.size.y < 306 else 46
	var strip: Rect2 = Rect2(box.position.x, box.end.y - row, box.size.x, row)
	var done: bool = _finished >= 0
	if done:
		if dial.trail:
			page.button("close", strip, "Посмотреть на розу", true, "heart")
			return
		var caption: String = (
			"К лесничему" if _world.save.beacons.size() == 3 else "К следующему маяку"
		)
		var forward: Rect2 = strip
		if column:
			forward.position.y -= row + 9
		else:
			forward.size.x = box.size.x - 60
			strip.position.x = forward.end.x + 9
			strip.size.x = 51
		page.button(_destination(), forward, caption, true, "right")
		page.button("back", strip, "Остаться" if column else "", false, "cross")
		return
	if column:
		var assist: Rect2 = strip
		assist.position.y -= row + 9
		page.button("back", strip, "Отложить", false, "cross")
		strip = assist
	else:
		page.button("back", Rect2(strip.end.x - 46, strip.position.y, 46, row), "", false, "cross")
		strip.size.x -= 55
	if dial.trail and dial.trail.route.size() > 1:
		var undo: Rect2 = strip
		undo.size.x = (strip.size.x - 9) * 0.47
		page.button("glass-back", undo, "Назад", false, "left", 15)
		strip = strip.grow_individual(-undo.size.x - 9, 0, 0, 0)
	page.button("glass-guide", strip, "Подсказка", false, "spark", 15)


func _point(location: Vector2) -> Vector2:
	return _square.position + location * _square.size


func _rays(page: SchoolMenu) -> void:
	var model: BeaconOptics = dial.optics
	var span: float = _square.size.x * dial.spacing()
	var wheel: float = span * 0.35
	for ray: BeaconOptics.Ray in model.rays:
		var start: Vector2 = _point(dial.tile(ray.start))
		var end: Vector2 = _point(dial.tile(ray.end))
		var axis: Vector2 = Vector2(ray.angle)
		if _square.has_point(end):
			end -= axis * (wheel * 0.91 if ray.end in model.stars else 0.0)
		else:
			end = end.clamp(_square.position + Vector2.ONE * 13, _square.end - Vector2.ONE * 13)
		if ray.start == model.moon:
			start += axis * wheel * 0.8
		_stream(page, start, end, page.GOLD if _finished >= 0 else Color("8debff"))
	var moon: Vector2 = _point(dial.tile(model.moon))
	page.icon("sleep", moon, wheel * 1.15, Color("b0faff"))
	for cell: Vector2i in model.stars:
		var at: Vector2 = _point(dial.tile(cell))
		var bright: bool = cell in model.lit
		var tone: Color = page.GOLD if bright else Color("a8b8d7")
		page.icon("star8", at, wheel * 1.36, tone)
		if bright:
			badge(page, at, wheel * 0.68, Color("fff7bc"))
			_sparks(page, at, wheel, page.GOLD)
	for i: int in range(model.mirrors.size()):
		_target(page, i, _point(dial.tile(model.mirrors[i])), span * 0.438)


func _blossoms(page: SchoolMenu) -> void:
	var trail: MoonTrail = dial.trail
	var step: float = _square.size.x
	for i: int in range(1, trail.route.size()):
		var first: Vector2 = _point(MoonTrail.BUDS[trail.route[i - 1]])
		var second: Vector2 = _point(MoonTrail.BUDS[trail.route[i]])
		var margin: Vector2 = first.direction_to(second) * step * 0.066
		_stream(page, first + margin, second - margin, page.MINT)
	for index: int in range(MoonTrail.BUDS.size()):
		var point: Vector2 = _point(MoonTrail.BUDS[index])
		if index == MoonTrail.ROSE:
			_sparks(page, point, step * 0.073, Color("ffabcd"))
		if index != trail.route[-1]:
			_target(page, index, point, step * 0.085)
		elif _finished < 0:
			# Keep controller focus on the butterfly until the player
			# chooses a branch, even when the previous click was a tap.
			page.hit("glass/%d" % index, Rect2(point - Vector2.ONE * 12, Vector2.ONE * 24))


func _target(page: SchoolMenu, i: int, centre: Vector2, radius: float) -> void:
	if _finished >= 0:
		return
	var key: String = "glass/%d" % i
	var extent: Vector2 = Vector2.ONE * maxf(21, radius + 1.5)
	page.hit(key, Rect2(centre - extent, extent * 2))
	if i == _hint:
		_sparks(page, centre, radius, page.GOLD)
	if page.highlighted(key) or i == _hint:
		var glow: Color = page.GOLD if i == _hint else Color("fff7cc")
		for n: int in range(4):
			var base: float = n * 0.5 * PI + 0.15 * age
			page.draw_arc(centre, radius, base, base + 1.1, 24, glow, 2.4, true)


func _sparks(page: SchoolMenu, at: Vector2, radius: float, color: Color) -> void:
	for n: int in range(6):
		var angle: float = n * TAU / 6 + age
		var phase: float = sin(age * 5 + n * 3.2)
		var offset: Vector2 = Vector2.from_angle(angle) * radius * (1.13 + phase * 0.12)
		badge(page, at + offset, (0.18 + phase * 0.08) * radius, color)


func _stream(page: SchoolMenu, a: Vector2, b: Vector2, tint: Color) -> void:
	var strength: float = clampf(_square.size.x / 437.0, 0.68, 1.3)
	page.draw_line(a, b, Color(tint, 0.16), 15 * strength, true)
	page.draw_line(a, b, Color(tint, 0.44), 8 * strength, true)
	page.draw_line(a, b, tint, 4.5 * strength, true)
	page.draw_line(a, b, Color("fffdeb"), 2.2 * strength, true)
	badge(page, a.lerp(b, fposmod(age * 1.13, 1.0)), 6.7 * strength, Color.WHITE)


func _celebrate(page: SchoolMenu) -> void:
	var seconds: float = age - _finished
	if seconds > 1.6:
		return
	var scale: float = _square.size.x
	for i: int in range(42):
		var progress: float = clampf(seconds * 0.92 - 0.12 * (i % 5), 0.0, 1.0)
		var phase: float = i * 2.3999 + progress * 0.58
		var ray: Vector2 = Vector2.from_angle(phase)
		var length: float = scale * (0.33 + 0.054 * (i % 7))
		var location: Vector2 = _square.get_center() + ray * length * sqrt(progress)
		var radius: float = (5 + i % 9) * sin(progress * PI)
		if radius > 0.5:
			badge(page, location, radius, page.MINT if i % 3 == 0 else page.GOLD)
