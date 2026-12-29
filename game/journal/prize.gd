class_name NorthernStar
extends SchoolActivity

var _visitor: Progress
var _portrait: HeroMedallion
var _message: String


func _init(player: PlayerScreen) -> void:
	var menu: SchoolMenu = player.menu
	_visitor = Progress.decode(player.save.encode(), player.save.player)
	_visitor.hero = 2
	_message = (
		"Семь искр вспыхнули над башнями. На их свет из-за гор вернулась %s, хранительница северного сияния. Теперь она может путешествовать вместе с тобой."
		% _visitor.hero_name()
	)
	menu.open("finale", "Семь огней", "Все семь наград собраны")
	menu.activity = self
	menu.reset_focus("iva")
	_portrait = HeroMedallion.new()
	menu.add_child(_portrait)


func finish() -> void:
	if is_instance_valid(_portrait):
		_portrait.hide()
		_portrait.queue_free()


func advance(_page: SchoolMenu, _delta: float) -> void:
	pass


func paint(page: SchoolMenu) -> void:
	var box: Rect2 = sheet(page, Vector2(522, 614))
	var compact: bool = page.size.y < 506
	var font_size: int = 14 if box.size.x < 390 or compact else 17
	var centre: Vector2 = box.get_center()
	var x: float = box.position.x
	var width: float = box.size.x
	var y: float = box.position.y
	var row: float = 38 if compact else 46
	var gap: float = 7 if compact else 10
	var actions: float = box.end.y - 3 * row - 2 * gap
	var side: bool = compact and width > 431
	var diameter: float
	if side:
		diameter = minf(width * 0.29, box.size.y * 0.64)
		x += diameter + 17
		width = box.end.x - x
		var left: Vector2 = Vector2(box.position.x + diameter * 0.5, centre.y - 15)
		_portrait.present(
			Rect2(left - Vector2.ONE * diameter * 0.5, Vector2.ONE * diameter), _visitor
		)
		AwardJournal.lights(
			page, left + Vector2(0, diameter * 0.5 + 17), diameter * 0.113, _visitor.medals
		)
	else:
		AwardJournal.lights(page, Vector2(centre.x, y + 15), minf(width / 9.3, 36), _visitor.medals)
		y += 37
	var text_height: float = (
		page
		. TEXT
		. get_multiline_string_size(_message, HORIZONTAL_ALIGNMENT_CENTER, width, font_size)
		. y
	)
	if not side:
		diameter = clampf(actions - y - text_height - 32, 0, 168)
		_portrait.visible = diameter >= 58
		if _portrait.visible:
			var at: Vector2 = Vector2(centre.x - diameter * 0.5, y + 4)
			_portrait.present(Rect2(at, Vector2.ONE * diameter), _visitor)
			y += diameter + 9
	var offset: float = maxf(0, (actions - y - text_height) * 0.43)
	page.lines(
		Rect2(x, y + offset, width, text_height),
		_message,
		font_size,
		page.PAPER,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	var button: Rect2 = Rect2(x, actions, width, row)
	page.button(
		"iva", button, "Играть за " + ("Селену" if _visitor.player else "Иву"), true, "star8", 17
	)
	button.position.y += row + gap
	page.button("close", button, "Продолжить игру", false, "right", 16)
	button.position.y += row + gap
	page.button("finale", button, "Посмотреть ещё раз", false, "switch", 16)


static func epilogue(page: GameOverlay, play: SevenLights) -> void:
	var bar: float = clampf(page.size.y * 0.075, 35, 70) if page.size.aspect() > 1.19 else 0
	if bar:
		page.draw_rect(Rect2(0, 0, page.size.x, bar), Color("090d1c"))
		page.draw_rect(Rect2(0, page.size.y - bar, page.size.x, bar), Color("090d1c"))
	var skip: Rect2 = Rect2(page.size.x - 160, 0, 146, maxf(bar, 48))
	if bar == 0 or page.highlighted("skip"):
		page.frame(skip.grow(-4), page.INK, page.EDGE, 12)
	page.words(
		skip.grow_individual(0, 0, -22, 0),
		"Пропустить",
		14,
		page.PAPER,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_RIGHT
	)
	page.icon("right", Vector2(skip.end.x - 11, skip.get_center().y), 16, page.GOLD)
	page.hit("skip", skip)
	if play.elapsed < 11.45:
		return
	var alpha: float = smoothstep(11.45, 12.78, play.elapsed)
	var height: float = clampf(page.size.x * 0.056, 34, 88)
	var centre: Vector2 = Vector2(
		page.size.x * 0.5,
		page.size.y * 0.835 + height * 0.3 * (1 - smoothstep(11.45, 13.55, play.elapsed))
	)
	var width: float = (
		page
		. DISPLAY
		. get_string_size("Семь огней", HORIZONTAL_ALIGNMENT_CENTER, -1, roundi(height))
		. x
	)
	var rect: Rect2 = Rect2(centre.x - width * 0.5 - 2, centre.y - height, width + 4, height * 2)
	page.words(
		rect,
		"Семь огней",
		height,
		Color(page.PAPER, alpha),
		page.DISPLAY,
		HORIZONTAL_ALIGNMENT_CENTER,
		true
	)
	for side: int in [-1, 1]:
		var at: Vector2 = centre + Vector2.RIGHT * side * (width * 0.5 + height * 0.54)
		SchoolActivity.badge(page, at, height * 0.37, Color("160e23", alpha * 0.69), 8)
		page.icon("star8", at, height * 0.66, Color(page.GOLD, alpha))
