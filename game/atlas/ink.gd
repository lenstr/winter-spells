class_name AtlasInk
extends RefCounted

## Label metrics are evaluated against each player's panel. All sections
## register the same rectangles for the controller, pointer and fingers.
const SHORT: Dictionary[String,String] = {"forest": "Лес", "meadow": "Луга", "stones": "Камни"}
const POCKET: Dictionary[String,String] = {
	"hut": "Хижина",
	"stars": "Звёзды",
	"bells": "Колокола",
	"brew": "Зелья",
	"lake": "Озеро",
	"pitch": "Квиддич",
	"road": "Фермы",
	"crystals": "Кристаллы"
}
const CRESTS: Array[String] = ["stop_home", "stop_0", "stop_1"]
const DECKS: Array[String] = ["III", "II", "I–IV", "I"]
const UPPER: Array[String] = ["V", "IV", "П"]
const WINGS: Array[String] = ["II", "II", "II", "I", "I"]


static func tabs(page: SchoolMenu, book: WorldAtlas, rect: Rect2) -> void:
	var count: int = book.tabs.size()
	var width: float = minf(rect.size.x, count * 111.0)
	var ribbon: Rect2 = Rect2(
		rect.get_center() - Vector2(width, rect.size.y) * 0.5, Vector2(width, rect.size.y)
	)
	var inset: float = 3
	var cell: float = (width - 2 * inset) / count
	var point: int = 12 if cell < 78 else 15 if cell < 100 else 17
	page.frame(ribbon, Color("080e20e8"), Color("cea4677a"), 14, 1, 6)
	for i: int in range(count):
		var tab: SchoolMenu.Option = book.tabs[i]
		var at: Rect2 = Rect2(
			ribbon.position.x + inset + cell * i,
			ribbon.position.y + inset,
			cell,
			rect.size.y - inset * 2
		)
		var focus: bool = page.highlighted(tab.key)
		var active: bool = tab.key == book.selected
		if active or focus:
			var fill: Color = Color("fbc36e") if active else Color("4a4664")
			page.frame(
				at.grow(-1),
				fill,
				page.GOLD if focus else Color.TRANSPARENT,
				10,
				1,
				6 if focus else 0
			)
			if focus:
				page.frame(at.grow(1), Color.TRANSPARENT, Color("fff2cc"), 11, 2)
		var tint: Color = page.DARK if active else page.PAPER
		if cell >= 101:
			page.icon(tab.symbol, Vector2(at.position.x + 17, at.get_center().y), 18, tint)
			page.words(at.grow_individual(-23, 0, -5, 0), tab.title, point, tint, page.BOLD)
		else:
			page.words(at.grow(-2), tab.title, point, tint, page.BOLD)
		page.hit(tab.key, at)
	var wing: float = (rect.size.x - width) * 0.5
	if wing >= 125:
		var seals: Rect2 = Rect2(rect.position, Vector2(wing, rect.size.y))
		var medals: Rect2 = Rect2(Vector2(ribbon.end.x, rect.position.y), seals.size)
		page.words(
			seals, "Печати · %d / 3" % book.player.save.seals.size(), 15, page.GOLD, page.BOLD
		)
		page.words(
			medals, "Награды · %d / 7" % book.player.save.medals.size(), 15, page.GOLD, page.BOLD
		)


static func _valley_label(stop: SchoolMenu.Option, width: float) -> String:
	var key: String = stop.key.get_slice("/", 1)
	if width < 338 and POCKET.has(key):
		return POCKET[key]
	if width < 590 and SHORT.has(key):
		return SHORT[key]
	return stop.title


static func valley(page: SchoolMenu, book: WorldAtlas) -> void:
	var field: Rect2 = book.surface
	var w: float = field.size.x
	var h: float = field.size.y
	var radius: float = clampf(minf(w * 0.048, h * 0.063), 8, 21)
	var point: int = 10 if w < 361 or h < 250 else 12 if w < 551 or h < 362 else 14
	var label_h: float = point + 6
	var chart: IllustratedChart = book.atlas
	if w > 485 and h > 220:
		var rose: Vector2 = field.position + Vector2(w * 0.71, h * 0.127)
		page.draw_circle(rose, radius * 1.1, Color("19264db0"))
		page.icon("compass", rose, radius * 1.85)
	var icon_center: Vector2 = field.position + chart.location * field.size * 0.01
	var closest: float = INF
	var closest_point: Vector2
	for stop: SchoolMenu.Option in book.stops:
		var id: String = stop.key.get_slice("/", 1)
		var fraction: Vector2 = chart.pins[id] * 0.01
		var at: Vector2 = field.position + fraction * field.size
		var distance: float = at.distance_to(icon_center)
		if distance < closest:
			closest = distance
			closest_point = at
		var label: String = _valley_label(stop, w)
		var focus: bool = page.highlighted(stop.key)
		var width: float = (
			page.BOLD.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x + 11
		)
		var space: float = w * (0.179 if fraction.y > 0.79 else 0.24)
		width = clampf(width, radius * 1.86, maxf(radius * 1.86, space))
		var left: float = clampf(at.x - width * 0.5, field.position.x + 3, field.end.x - width - 3)
		var y: float = minf(at.y + radius * 0.84, field.end.y - label_h - 2)
		var card: Rect2 = Rect2(left, y, width, label_h)
		var tint: Color = page.MINT if stop.completed else page.GOLD
		if focus:
			page.draw_circle(at, radius + 6, Color("ffbb603f"))
			page.draw_circle(at, radius + 3, Color("e99138b5"))
		var bg: Color = Color("ffc26a") if focus else Color("142042f2")
		var border: Color = Color("fff5cb") if focus else Color("e6ad71dc")
		page.draw_circle(at, radius, bg, true, -1, true)
		page.draw_arc(at, radius, 0, TAU, 48, border, 1.4, true)
		page.draw_arc(at, radius * 0.84, 0, TAU, 40, Color("e9be784f"), 1, true)
		page.icon(
			"done" if stop.completed else stop.symbol,
			at,
			radius * 1.18,
			page.DARK if focus else tint
		)
		page.frame(
			card, Color("ffc26a") if focus else Color("070d20ec"), Color("cea36576"), 4, 1, 3
		)
		_caption(
			page,
			card.grow_individual(-2, 0, -2, 0),
			label,
			point,
			page.DARK if focus else page.PAPER,
			page.BOLD
		)
		var touch: Rect2 = Rect2(at - Vector2.ONE * radius, Vector2.ONE * radius * 2.0)
		touch = touch.merge(card).grow(2).intersection(field)
		page.hit(stop.key, touch)
	var size: float = clampf(radius * 0.79, 9, 17)
	if closest < size + radius:
		var shift: float = 1 if icon_center.x >= closest_point.x else -1
		var proposed: float = closest_point.x + shift * (size + radius * 0.7)
		if proposed < field.position.x + size or proposed > field.end.x - size:
			proposed = closest_point.x - shift * (size + radius * 0.7)
		icon_center.x = proposed
	_player_pin(page, field, icon_center, book.player.world.traveller.heading, size)


static func _player_pin(
	page: SchoolMenu, field: Rect2, at: Vector2, yaw: float, radius: float
) -> void:
	var margin: Vector2 = Vector2.ONE * (radius + 1)
	var point: Vector2 = at.clamp(field.position + margin, field.end - margin)
	page.draw_circle(point, radius * 1.19, Color("4522245c"))
	IllustratedBook.pinpoint(page, point, yaw, radius)


static func _caption(
	page: SchoolMenu,
	rect: Rect2,
	text: String,
	point: int,
	color: Color,
	font: Font,
	align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_CENTER
) -> void:
	# Fira and Alegreya have different advances at the same point size.
	# Prefer a whole name on two lines to clipping the last letters.
	for height: int in range(point, 8, -1):
		var measure: Vector2 = font.get_string_size(text, align, -1, height)
		if measure.x <= rect.size.x:
			page.words(rect, text, height, color, font, align)
			return
		if rect.size.y >= measure.y * 1.9 and text.contains(" "):
			var block: Vector2 = font.get_multiline_string_size(text, align, rect.size.x, height)
			if block.y <= rect.size.y and block.x <= rect.size.x:
				rect.position.y += (rect.size.y - block.y) * 0.5
				page.lines(rect, text, height, color, font, align)
				return
	page.words(rect, SpellPage.shorten(text, font, 9, rect.size.x), 9, color, font, align)


static func _stop(
	page: SchoolMenu,
	book: WorldAtlas,
	stop: SchoolMenu.Option,
	rect: Rect2,
	tint: Color,
	show_arrow: bool = false
) -> void:
	var focus: bool = page.highlighted(stop.key)
	var active: bool = book.here == stop.key
	var w: float = rect.size.x
	var h: float = rect.size.y
	var show_note: bool = not stop.note.is_empty() and h >= 42 and w >= 139
	if (book.section.begins_with("north") or book.section.begins_with("spire")) and w < 230:
		show_note = false
	var symbol: float = minf(minf(31, h * 0.59), w * 0.21)
	var margin: float = clampf(w * 0.052, 5, 16)
	var sign: Vector2 = Vector2(rect.position.x + margin + symbol * 0.5, rect.get_center().y)
	var outline: Color = page.MINT if active else Color("cda76ba6")
	page.frame(
		rect,
		Color("46394ff7") if focus else Color("121d39f5"),
		page.GOLD if focus else outline,
		minf(11, h * 0.27),
		2 if focus else 1,
		4
	)
	if focus:
		page.frame(rect.grow(2), Color.TRANSPARENT, Color("ffd58686"), 13)
	var crest: bool = stop.symbol.begins_with("house-")
	var accent: Color = page.MINT if stop.completed else tint
	var minimum: float = page.BOLD.get_string_size(stop.title, HORIZONTAL_ALIGNMENT_LEFT, -1, 10).x
	var fits: bool = minimum + symbol + margin * 2.7 <= w or (h >= 36 and stop.title.contains(" "))
	var with_icon: bool = (w >= 100 and fits) or show_arrow or show_note
	if show_arrow:
		IllustratedBook.pinpoint(page, sign, book.player.world.traveller.heading, symbol * 0.62)
	elif with_icon:
		var icon: String = "done" if stop.completed else stop.symbol.trim_prefix("house-")
		page.icon(icon, sign, symbol, Color.WHITE if crest else accent, crest)
	var indent: float = margin + symbol + margin * 0.62 if with_icon else 4
	var room: Rect2 = rect.grow_individual(-indent, 0, -margin, 0)
	var point: float = minf(19, minf(0.125 * w, 0.51 * h))
	var align: HorizontalAlignment = (
		HORIZONTAL_ALIGNMENT_LEFT if with_icon else HORIZONTAL_ALIGNMENT_CENTER
	)
	if show_note:
		var first: Rect2 = Rect2(room.position.x, room.get_center().y - 21, room.size.x, 24)
		var second: Rect2 = Rect2(room.position.x, room.get_center().y + 1, room.size.x, 19)
		_caption(page, first, stop.title, roundi(point), page.PAPER, page.DISPLAY, align)
		_caption(
			page,
			second,
			"Вы здесь" if active else stop.note,
			14,
			accent if active else Color("f6ead6"),
			page.TEXT,
			align
		)
	else:
		_caption(
			page, room, stop.title, clampi(roundi(point), 11, 17), page.PAPER, page.BOLD, align
		)
	page.hit(stop.key, rect)


static func castle(page: SchoolMenu, book: WorldAtlas) -> void:
	var north: bool = book.section.begins_with("north")
	var spire: bool = book.section.begins_with("spire")
	var wings: bool = book.section == "wings" or north or spire
	var area: Rect2 = book.surface
	var w: float = area.size.x
	var h: float = area.size.y
	var decks: Array[String] = WINGS if wings else DECKS
	var start: float = h * (0.175 if wings else 0.235)
	var spacing: float = (h - start - h * 0.045) / decks.size()
	var height: float = minf(58, spacing * 0.81)
	var gap: float = minf(w * 0.143, maxf(w * 0.085, 48))
	var width: float = minf((w - gap) * 0.46, w * 0.394 if wings or w < 605 else w * 0.302)
	var offset: float = (width + gap) * 0.5
	if not wings and w >= 605:
		offset = w * 0.225
	for i: int in range(2):
		var x: float = area.get_center().x + (-1 if i == 0 else 1) * offset
		if wings:
			var band: float = minf(38, start * 0.73)
			var title: Rect2 = Rect2(
				x - width * 0.5, area.position.y + (start - band) * 0.67, width, band
			)
			page.frame(title, Color("111934ec"), Color("eac56c93"), 12)
			var caption: String = "Западное крыло" if i == 0 else "Восточное крыло"
			if spire:
				var lane_id: int = (book.section.right(1).to_int() % 2) * 2 + i + 1
				caption = "Лестница %d" % lane_id
			elif north:
				var number: int = book.section.right(1).to_int()
				var lane: int = number % 2 * 2 + (1 - i if number < 2 else i) + 1
				caption = ("Запад" if number < 2 else "Восток") + " · " + str(lane)
			_caption(
				page,
				title.grow(-3),
				caption,
				roundi(minf(21, band * 0.67)),
				page.GOLD,
				page.DISPLAY
			)
		for j: int in range(decks.size()):
			var center: Vector2 = Vector2(x, area.position.y + start + spacing * (j + 0.5))
			var card: Rect2 = Rect2(center - Vector2(width, height) * 0.5, Vector2(width, height))
			_stop(page, book, book.stops[j * 2 + i], card, page.GOLD)
	for i: int in range(decks.size()):
		var point: Vector2 = Vector2(
			area.get_center().x, area.position.y + start + spacing * (i + 0.5)
		)
		var radius: float = minf(minf(26, gap * 0.41), height * 0.46)
		var highest: int = 10 if spire and book.section.right(1).to_int() >= 2 else 5
		var text: String = str(highest - i) if north or spire else decks[i]
		_badge(page, point, radius, text, north or spire)


## The tower stands over the two classes, the cellar lies below them.
static func upper(page: SchoolMenu, book: WorldAtlas) -> void:
	var area: Rect2 = book.surface
	var spacing: float = area.size.y * 0.86 / UPPER.size()
	var height: float = minf(64, spacing * 0.72)
	var gap: float = minf(area.size.x * 0.143, maxf(area.size.x * 0.085, 48))
	var width: float = minf((area.size.x - gap) * 0.46, area.size.x * 0.36)
	var radius: float = minf(minf(26, gap * 0.41), height * 0.46)
	var index: int = 0
	for i: int in range(UPPER.size()):
		var row: Vector2 = Vector2(
			area.get_center().x, area.position.y + area.size.y * 0.07 + spacing * (i + 0.5)
		)
		var pair: bool = i == 1
		for j: int in range(2 if pair else 1):
			var shift: float = (width + gap) * (j - 0.5) if pair else 0.0
			var card: Rect2 = Rect2(
				row.x + shift - width * 0.5, row.y - height * 0.5, width, height
			)
			_stop(page, book, book.stops[index], card, page.GOLD)
			index += 1
		var left: float = 0.0 if pair else (width + gap) * 0.5
		_badge(page, row - Vector2(left, 0), radius, UPPER[i])


static func _badge(
	page: SchoolMenu, point: Vector2, radius: float, deck: String, north: bool = false
) -> void:
	page.draw_circle(point, radius, Color("16132cee"), true, -1, true)
	page.draw_arc(point, radius, 0, TAU, 36, page.GOLD, 1, true)
	var cap: Rect2 = Rect2(point - Vector2.ONE * radius, Vector2.ONE * radius * 2)
	if radius >= 20:
		cap.size.y = radius * 1.35
		var word: String = "подвал" if deck == "П" else "этаж"
		if north:
			word = "ряд"
		page.words(Rect2(point.x - radius, point.y + 2, radius * 2, 15), word, 11, page.PAPER)
	page.words(cap, deck, clampf(radius * 0.86, 11, 19), page.GOLD, page.DISPLAY)


static func rail(page: SchoolMenu, book: WorldAtlas) -> void:
	var field: Rect2 = book.surface
	for i: int in range(3):
		var fraction: Vector2 = (
			Vector2(0.5, 0.323) if i == 0 else Vector2(0.25 if i == 1 else 0.75, 0.75)
		)
		var size: Vector2 = Vector2(minf(268, field.size.x * 0.407), minf(64, field.size.y * 0.205))
		var card: Rect2 = Rect2(field.position + field.size * fraction - size * 0.5, size)
		var tint: Color = page.GOLD
		if i > 0:
			tint = Color("f7a8da" if i == 1 else "83ddfe")
		_stop(page, book, book.stops[i], card, tint)


static func town(page: SchoolMenu, book: WorldAtlas) -> void:
	var field: Rect2 = book.surface
	var chart: IllustratedChart = book.atlas
	var w: float = field.size.x
	var h: float = field.size.y
	var width: float = minf(228, w * 0.299)
	var height: float = minf(49, h * 0.12)
	var position: Vector2 = field.position + field.size * chart.location * 0.01
	var host: String = book.here
	var cards: Array[Rect2] = []
	for stop: SchoolMenu.Option in book.stops:
		var id: String = stop.key.get_slice("/", 1)
		var center: Vector2 = field.position + field.size * chart.pins[id] * 0.01
		var cell: Rect2 = Rect2(center - Vector2(width, height) * 0.5, Vector2(width, height))
		cards.append(cell)
		if not host and cell.grow(6).has_point(position):
			host = stop.key
	for i: int in range(cards.size()):
		var stop: SchoolMenu.Option = book.stops[i]
		var accent: Color = Color("94e6ff" if book.player.world.rail.town else "ffb8d5")
		_stop(page, book, stop, cards[i], accent, host == stop.key)
	if not host:
		_player_pin(
			page, field, position, book.player.world.traveller.heading, clampf(height * 0.36, 9, 17)
		)
	if w > 430:
		page.icon("compass", field.position + field.size * Vector2(0.91, 0.14), minf(42, h * 0.15))


static func journey(page: SchoolMenu, book: WorldAtlas) -> void:
	var field: Rect2 = book.surface
	var size: Vector2 = field.size
	var center: Vector2 = field.position + size * book.sky_position
	var width: float = minf(size.x * 0.196, size.y * 0.31)
	var crest: Texture2D = book.art(book.section + "_marker")
	var box: Rect2 = Rect2(center - Vector2.ONE * width * 0.5, Vector2.ONE * width)
	IllustratedBook.texture(page, crest, box, book.west)
	for i: int in range(3):
		var stop: SchoolMenu.Option = book.stops[i]
		var x: float = field.position.x + size.x * (136.0 + 264.0 * i) / 800.0
		var zone: Rect2 = Rect2(
			x - size.x * 0.15, field.position.y + size.y * 0.34, size.x * 0.30, size.y * 0.57
		)
		var high: float = minf(58, zone.size.y * 0.29)
		var illustration: Rect2 = zone.grow_individual(0, 0, 0, -high - 4)
		IllustratedBook.texture(page, book.art(CRESTS[i]), illustration)
		var button: Rect2 = Rect2(zone.position.x, zone.end.y - high, zone.size.x, high)
		var hue: Color = Color("f9bbdc") if i == 1 else Color("8bddff") if i == 2 else page.GOLD
		_stop(page, book, stop, button, hue)
		page.hit(stop.key, zone)


static func footer(page: SchoolMenu, book: WorldAtlas, rect: Rect2) -> void:
	var area: Rect2 = rect.grow_individual(0, 4, 0, 0)
	var count: int = book.links.size()
	var stacked: bool = book.narrow and not book.tight and not book.hint.is_empty() and count > 0
	var legend: Rect2 = area
	if stacked:
		legend.size.y = 31
		area = area.grow_individual(0, -32, 0, 0)
	var gap: float = 4 if book.small else 12
	var full: float = 0
	var widths: Array[float] = []
	var point: int = 12 if book.small else 15
	for link: SchoolMenu.Option in book.links:
		var w: float = page.BOLD.get_string_size(link.title, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x
		w += 46 if rect.size.x > 490 else 26
		widths.append(w)
		full += w + gap
	full = maxf(0, full - gap)
	if count > 0:
		var maximum: float = area.size.x
		if book.hint and not stacked and not book.tight:
			maximum *= 0.50
		if full > maximum:
			var factor: float = (maximum - gap * (count - 1)) / (full - gap * (count - 1))
			for i: int in range(count):
				widths[i] *= factor
			full = maximum
		var x: float = area.get_center().x - full * 0.5
		if book.hint and not stacked and not book.tight:
			x = area.end.x - full
			legend.size.x -= full + gap
		for i: int in range(count):
			var link: SchoolMenu.Option = book.links[i]
			var h: float = minf(area.size.y - 3, 36)
			var at: Rect2 = Rect2(x, area.get_center().y - h * 0.5, widths[i], h)
			var focus: bool = page.highlighted(link.key)
			var accent: Color = page.GOLD if focus else Color("e6ad71a0")
			page.frame(
				at, Color("4b4264de" if focus else "242e4def"), accent, 10, 2 if focus else 1
			)
			var label: Rect2 = at.grow_individual(-4, 0, -4, 0)
			if at.size.x > 102:
				var crest: bool = link.symbol.begins_with("house-")
				page.icon(
					link.symbol.trim_prefix("house-"),
					Vector2(at.position.x + 15, at.get_center().y),
					17,
					Color.WHITE if crest else page.GOLD,
					crest
				)
				label = label.grow_individual(-20, 0, 0, 0)
			_caption(page, label, link.title, point, page.GOLD, page.BOLD)
			page.hit(link.key, at)
			x += widths[i] + gap
	if not book.hint or (book.tight and count > 0):
		return
	if legend.size.x < 421 and legend.size.y > 28:
		var measure: Vector2 = page.TEXT.get_multiline_string_size(
			book.hint, HORIZONTAL_ALIGNMENT_CENTER, legend.size.x, 12
		)
		legend.position.y += maxf(0, legend.size.y - measure.y) * 0.5
		page.lines(legend, book.hint, 12, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER)
	else:
		page.words(legend, book.hint, 13 if book.small else 15, page.PAPER)
