class_name SortingPanel
extends RefCounted

## The front row stays in view on both sides of the divider. Portrait
## layouts keep two rows for the four houses, leaving room above the cards.
static var _curtain: GradientTexture2D


static func grid(size: Vector2) -> bool:
	return size.aspect() < 1.15


static func draw(page: GameOverlay, order: Procession) -> void:
	var size: Vector2 = page.size
	var duo: bool = page.stage.context.ledger.duo
	var own: bool = order.turn == order.hero_turn
	var choose: bool = order.state == &"choice"
	var sound_x: float = size.x - 56
	if not _curtain:
		_curtain = GradientTexture2D.new()
		_curtain.width = 512
		_curtain.height = 512
		_curtain.fill = GradientTexture2D.FILL_RADIAL
		_curtain.fill_from = Vector2(0.5, 0.5)
		_curtain.fill_to = Vector2(0.983, 0.982)
		var shade: Gradient = Gradient.new()
		shade.offsets = PackedFloat32Array([0.0, 0.34, 0.66, 1.0])
		shade.colors = PackedColorArray(
			[Color("180d1b00"), Color("1708130a"), Color("180e2144"), Color("0b091ca8")]
		)
		_curtain.gradient = shade
	page.draw_texture_rect(_curtain, Rect2(Vector2.ZERO, size), false)
	if choose:
		_arms(page)
		if size.y < 536 and not grid(size):
			sound_x = size.x * 0.49 - 48
	elif order.state == &"decision":
		_announcement(page, order)
	else:
		_title(page, order)
	if not duo or not page.save.house.is_empty() or not own or order.state == &"waiting":
		var skip: String = "Пропустить" if not duo or page.save.house else "К своей очереди"
		var w: float = 161 if duo else minf(135, (size.x - 37) * 0.46)
		var x: float = (size.x - w) * 0.5 if PhoneGraphics.enabled and grid(size) else 14.0
		page.button("skip", Rect2(x, size.y - 52, w, 38), skip, false, "right", 14)
	if not duo and not PhoneGraphics.enabled:
		var w: float = minf(147, (size.x - 37) * 0.54)
		page.button(
			"duo", Rect2(size.x - w - 14, size.y - 52, w, 38), "Второй игрок", false, "", 15
		)
	page.button(
		"sound", Rect2(sound_x, 14, 39, 39), "", false, "muted" if page.save.muted else "sound"
	)
	if page.controls.device >= 0:
		page.words(
			Rect2(7, 12, 105, 24),
			"Геймпад %d" % (page.controls.device + 1),
			14,
			page.GOLD,
			page.BOLD,
			HORIZONTAL_ALIGNMENT_CENTER,
			true
		)


static func _title(page: GameOverlay, order: Procession) -> void:
	var size: Vector2 = page.size
	var first: bool = order.state == &"opening"
	var label: String = "Шляпа созвездий" if first else order.current_name()
	var detail: String = (
		"1 сентября" if first else "%d из %d" % [order.turn + 1, order.order.size()]
	)
	if first and page.stage.context.ledger.duo:
		detail = "Игрок %d · %s" % [page.save.player + 1, page.save.hero_name()]
	if order.state == &"waiting":
		detail = "Твоя очередь"
	if order.state == &"stand":
		detail = "Твой факультет" if order.turn == order.hero_turn else label
		var house: Dictionary = School.info.houses[order.order[order.turn]]
		label = str(house.name)
	if order.state == &"farewell":
		label = "С началом учебного года!"
		detail = "Пир начинается"
	var header_width: float = size.x - (232 if page.controls.device >= 0 else 126)
	var top: float = 6 if size.y < 450 else 18
	var secondary: String = page.shorten(detail.to_upper(), page.BOLD, 14, header_width)
	page.words(
		Rect2(0, top, size.x, 23),
		secondary,
		14,
		page.GOLD,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_CENTER,
		true
	)
	var main_size: int = 25 if size.x < 450 else 31 if page.compact else 44
	var main_width: float = size.x - 88
	var title: String = page.shorten(label, page.DISPLAY, main_size, main_width)
	page.words(
		Rect2(44, top + 21, main_width, main_size + 8),
		title,
		main_size,
		page.PAPER,
		page.DISPLAY,
		HORIZONTAL_ALIGNMENT_CENTER,
		true
	)
	if order.state not in [&"opening", &"waiting"]:
		return
	var cta: String = "Начать распределение" if first else "Сесть на стул"
	var small: bool = size.x < 640 or (PhoneGraphics.enabled and grid(size))
	var shortcut: String = (
		"A" if page.controls.device >= 0 else "Enter" if page.save.player else "F"
	)
	var width: float = minf(size.x - 32, 268 if first else 220)
	var area: Rect2 = Rect2((size.x - width) * 0.5, size.y - (112 if small else 96), width, 49)
	page.button("advance", area, "", true)
	var caption: Rect2 = area
	if not page.touch_mode or page.controls.device >= 0:
		var key: Rect2 = Rect2(
			area.position + Vector2(11, 10), Vector2(43 if shortcut == "Enter" else 29, 29)
		)
		page.frame(key, page.DARK, Color.TRANSPARENT, 7)
		page.words(key, shortcut, 14, page.PAPER, page.BOLD)
		caption = area.grow_individual(-key.size.x - 14, 0, -10, 0)
	page.words(caption, cta, 18, page.DARK, page.BOLD)


static func _announcement(page: GameOverlay, order: Procession) -> void:
	var faculty: Dictionary = School.info.houses[order.order[order.turn]]
	var narrow: bool = page.size.x < 680
	var w: float = minf(310, page.size.x - 32)
	var bounds: Rect2 = Rect2(
		(page.size.x - w) * 0.5, page.size.y - (142 if narrow else 127), w, 78
	)
	page.frame(bounds, page.INK, page.EDGE, 18, 1, 16, true)
	page.frame(bounds.grow(-5), Color.TRANSPARENT, Color("d298633b"), 13, 1, 0, true)
	page.icon(
		str(faculty.id),
		Vector2(bounds.position.x + 43, bounds.get_center().y),
		49,
		Color.WHITE,
		true
	)
	var caption: Rect2 = bounds.grow_individual(-73, -10, -14, -44)
	var pupil: String = page.shorten(order.current_name().to_upper(), page.BOLD, 14, caption.size.x)
	page.words(caption, pupil, 14, page.GOLD, page.BOLD)
	var text: Rect2 = bounds.grow_individual(-73, -26, -14, -5)
	page.words(text, str(faculty.name) + "!", 32, page.PAPER, page.DISPLAY)


static func _arms(page: GameOverlay) -> void:
	var size: Vector2 = page.size
	var vertical: bool = grid(size)
	var compact: bool = size.y < 530
	var duo: bool = page.stage.context.ledger.duo
	var footer: float = 29 if duo and size.y > 490 else 0
	var width: float = minf(470, size.x * 0.47)
	var height: float = minf(502 + footer, size.y - 86)
	var x: float = size.x - width - clampf(0.048 * size.x, 14, 74)
	var y: float = (size.y - height) * 0.5 if size.y >= 590 else size.y - height - 62
	var header: float = 58 if compact else 90
	if vertical:
		width = minf(size.x - 24, 543)
		x = (size.x - width) * 0.5
		header = 43 if compact else 72
		height = clampf(size.y * 0.34, 165 if compact else 196, 242) + footer
		y = size.y - height - (61 if not duo else 15)
	var panel: Rect2 = Rect2(x, y, width, height)
	page.frame(panel, page.INK, page.EDGE, 21, 1, 16, true)
	page.frame(panel.grow(-6), Color.TRANSPARENT, Color("c4a08255"), 15, 1, 0, true)
	var nameplate: String = page.save.hero_name().to_upper() if duo else "1 СЕНТЯБРЯ"
	var term: String = page.shorten(nameplate, page.BOLD, 13, width - 65)
	if header > 49:
		var title_line: Rect2 = Rect2(x + 17, y + header * 0.11, width - 34, header * 0.32)
		var distance: float = (
			page.BOLD.get_string_size(term, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x * 0.5 + 13
		)
		for side: int in [-1, 1]:
			page.icon("star8", title_line.get_center() + Vector2(side * distance, 0), 10, page.GOLD)
		page.words(title_line, term, 13, page.GOLD, page.BOLD)
	var top: float = y + header * 0.37 if header > 49 else y + 2
	page.words(
		Rect2(x + 11, top, width - 22, y + header - top),
		"Выбери факультет",
		23 if compact else (27 if vertical else 36),
		page.PAPER,
		page.DISPLAY
	)
	var gutter: float = 8 if height > 350 else 5
	var indent: float = 14 if width < 372 else 19
	var span: float = width - 2 * indent
	var row: float = (height - header - 10 - footer) / (2 if vertical else 4)
	var col: float = (span + gutter) * 0.5 if vertical else span + gutter
	for i: int in range(4):
		var left: float = x + indent + (col * (i % 2) if vertical else 0)
		var line: float = y + header + row * (floori(i * 0.5) if vertical else i)
		_house(page, i, Rect2(left, line, col - gutter, row - gutter), vertical)
	if footer > 0:
		var hint: String = "Стрелки · Enter" if page.save.player else "W A S D · F"
		if page.controls.device >= 0:
			hint = "Крестовина · A"
		elif page.touch_mode:
			hint = "Коснись герба"
		page.words(
			Rect2(x + 12, panel.end.y - footer - 6, width - 24, footer - 2),
			hint,
			14,
			page.GOLD,
			page.BOLD
		)


static func _house(page: GameOverlay, index: int, rect: Rect2, vertical: bool) -> void:
	var faculty: Dictionary = School.info.houses[index]
	var key: String = "house/%d" % index
	var selected: bool = page.stage.assembly.preview == index
	var tint: Color = Color(str(faculty.velvet))
	var narrow: bool = rect.size.x < 192
	var slim: bool = rect.size.y < 65
	var colour: Color = Color("2a3450").lerp(tint, 0.29 if selected else 0.1)
	page.frame(rect, colour, page.GOLD if selected else Color("5b6277"), 11, 2 if selected else 1)
	var shield: float = minf(44, minf(rect.size.y * 0.62, rect.size.x * 0.195))
	var stamp: Vector2 = Vector2(rect.position.x + shield * 0.88, rect.get_center().y)
	page.icon(str(faculty.id), stamp, shield, Color.WHITE, true)
	var show_key: bool = (
		not vertical and not page.save.player and not page.touch_mode and rect.size.x > 226
	)
	var start: float = stamp.x + shield * 0.78
	var width: float = rect.end.x - start - (43 if show_key else 6)
	var headline: int = 15 if narrow else (20 if slim else 24)
	var line_height: int = 12 if slim or narrow else 15
	if rect.size.y < 44:
		headline = mini(headline, 17)
		line_height = 11
	var caption: String = str(faculty.subject)
	if (
		narrow
		and page.TEXT.get_string_size(caption, HORIZONTAL_ALIGNMENT_LEFT, -1, line_height).x > width
	):
		caption = caption.replace(" и ", "\nи ")
		line_height = 10
	var height: float = (
		page.TEXT.get_multiline_string_size(caption, HORIZONTAL_ALIGNMENT_LEFT, -1, line_height).y
	)
	var top: float = rect.get_center().y - (height + headline + 2) * 0.5
	page.words(
		Rect2(start, top, width, headline + 2),
		str(faculty.name),
		headline,
		page.PAPER,
		page.DISPLAY,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	page.lines(
		Rect2(start, top + headline + 2, width, height),
		caption,
		line_height,
		Color("f4e3d6"),
		page.TEXT
	)
	if show_key:
		var badge: Rect2 = Rect2(rect.end.x - 34, rect.get_center().y - 12, 24, 24)
		page.frame(badge, Color("14172e"), page.EDGE, 5)
		page.words(badge, str(index + 1), 13, page.PAPER, page.BOLD)
	page.hit(key, rect)
