class_name DialogueBar
extends RefCounted

## A landscape phone has room beside the character. Taller views keep
## the subtitles and answers at the bottom, clear of the face.
static var _shadow: GradientTexture2D


static func beside(size: Vector2) -> bool:
	return size.y < 515 and size.x > size.y * 1.35 and size.x >= 548


static func _background() -> Texture2D:
	if _shadow:
		return _shadow
	var shades: Gradient = Gradient.new()
	shades.offsets = PackedFloat32Array([0.0, 0.25, 0.54, 1.0])
	shades.colors = PackedColorArray(
		[Color("080f2100"), Color("08112c84"), Color("0a102be9"), Color("080e22fc")]
	)
	_shadow = GradientTexture2D.new()
	_shadow.gradient = shades
	_shadow.width = 8
	_shadow.height = 256
	_shadow.fill_from = Vector2(0.5, 0)
	_shadow.fill_to = Vector2(0.5, 1)
	return _shadow


class Answers:
	var cells: Array[Rect2] = []
	var icons: bool = true
	var height: float = 0

	func add_row(
		widths: PackedFloat32Array, first: int, last: int, width: float, row: float, fill: bool
	) -> void:
		var gaps: float = 7.0 * maxi(0, last - first - 1)
		var total: float = gaps
		for i: int in range(first, last):
			total += widths[i]
		var free: float = maxf(0, width - total)
		var extra: float = free / (last - first) if fill else 0
		var x: float = 0 if fill else free * 0.5
		if height > 0:
			height += 7
		for i: int in range(first, last):
			var w: float = minf(width, widths[i] + extra)
			cells.append(Rect2(x, height, w, row))
			x += w + 7
		height += row


static func _answers(page: SchoolMenu, width: float, font: int, row: float) -> Answers:
	var result: Answers = Answers.new()
	var full: PackedFloat32Array = []
	var labels: PackedFloat32Array = []
	var total: float = 0
	var short_total: float = 0
	var notes: bool = false
	for item: SchoolMenu.Option in page.entries:
		var ink: float = (
			page.BOLD.get_string_size(item.title, HORIZONTAL_ALIGNMENT_LEFT, -1, font).x
		)
		var natural: float = maxf(98.0, ink + 51)
		var compact: float = maxf(65.0, ink + 20)
		full.append(natural)
		labels.append(compact)
		total += natural + (7 if full.size() > 1 else 0)
		short_total += compact + (7 if labels.size() > 1 else 0)
		notes = notes or not item.note.is_empty()
	if full.is_empty():
		return result
	if notes:
		for i: int in range(full.size()):
			var size: float = row + (17 if page.entries[i].note else 0)
			result.add_row(full, i, i + 1, width, size, true)
		return result
	if total <= width:
		result.add_row(full, 0, full.size(), width, row, false)
		return result
	if short_total <= width:
		result.icons = false
		result.add_row(labels, 0, labels.size(), width, row, true)
		return result
	# Keep the long first reply on its own line. Wrap short replies in
	# pairs on a landscape phone or a narrow half of the split screen.
	var i: int = 0
	while i < full.size():
		var pair: bool = i + 1 < full.size() and labels[i] + labels[i + 1] + 7 <= width
		var remaining: int = full.size() - i
		if pair and remaining == 3 and labels[i + 1] + labels[i + 2] + 7 <= width:
			pair = false
		if pair:
			if full[i] + full[i + 1] + 7 > width:
				result.icons = false
			result.add_row(full if result.icons else labels, i, i + 2, width, row, true)
			i += 2
		else:
			if full[i] > width:
				result.icons = false
			result.add_row(labels, i, i + 1, width, row, true)
			i += 1
	return result


static func short_view(size: Vector2) -> bool:
	return size.y < 445 and not beside(size)


static func draw(page: SchoolMenu) -> void:
	var size: Vector2 = page.size
	var side: bool = beside(size)
	var compact: bool = size.x < 594 or size.y < 515
	var low: bool = short_view(size)
	var small: bool = low and size.y < 346
	var padding: float = 10 if low else 14 if compact else 24
	var width: float = minf(510, size.x * 0.52) if side else minf(size.x - (12 if low else 32), 760)
	var font_size: int = 14 if small else 15 if compact else 18
	var title_size: int = 21 if low else 25 if compact else 36
	var row: float = 37 if small else 40 if compact else 48
	var body_width: float = width - padding * 2
	var paragraphs: TextParagraph = TextParagraph.new()
	paragraphs.width = body_width
	paragraphs.alignment = HORIZONTAL_ALIGNMENT_CENTER
	paragraphs.add_string(page.description, page.TEXT, font_size)
	var text_height: float = 0
	for i: int in range(paragraphs.get_line_count()):
		text_height += paragraphs.get_line_size(i).y
	var answers: Answers = _answers(page, body_width, font_size - 1, row)
	var heading: float = 28 if small else 46 if low else 53 if compact else 75
	var gap: float = 8 if low else 14 if compact else 20
	var height: float = heading + text_height + answers.height + padding * 1.77 + gap + 1
	var h: float = minf(size.y - 22, height)
	var bounds: Rect2
	if side:
		bounds = Rect2(size.x - width - 12, (size.y - h) * 0.5, width, h)
		page.frame(bounds, page.INK, Color("d9b477"), 21, 1, 16, true)
		page.frame(bounds.grow(-6), Color.TRANSPARENT, Color("ffcc7055"), 17, 1, 0, true)
	else:
		h = minf(h, size.y * (0.68 if low else 0.59 if compact else 0.53))
		bounds = Rect2((size.x - width) / 2, size.y - h, width, h)
		var rise: float = minf(minf(189, h * 0.84), bounds.position.y * 0.76)
		page.draw_texture_rect(
			_background(), Rect2(0, bounds.position.y - rise, size.x, h + rise), false
		)
	var top: float = bounds.position.y + padding * 0.77
	var x: float = bounds.position.x + padding
	_heading(page, Rect2(x, top, body_width, heading), title_size, small)
	var close: Rect2 = Rect2(size.x - 54, 13, 39, 39)
	if side:
		close = Rect2(bounds.end.x - 47, bounds.position.y + 12, 34, 34)
	page.button("back", close, "", false, "cross")
	page.page_rect = Rect2(x, top + heading, body_width, bounds.end.y - padding - top - heading)
	page.max_scroll = maxf(0, text_height + gap + answers.height - page.page_rect.size.y)
	page.scroll = clampf(page.scroll, 0, page.max_scroll)
	var cursor: float = page.page_rect.position.y - page.scroll
	for i: int in range(paragraphs.get_line_count()):
		var amount: float = paragraphs.get_line_size(i).y
		if (
			cursor >= page.page_rect.position.y - 0.1
			and cursor + amount <= page.page_rect.end.y + 2
		):
			var line_x: float = bounds.get_center().x - paragraphs.get_line_size(i).x * 0.5
			paragraphs.draw_line(
				page.get_canvas_item(), Vector2(roundf(line_x), cursor), i, page.PAPER
			)
		cursor += amount
	cursor += gap
	for i: int in range(page.entries.size()):
		var option: SchoolMenu.Option = page.entries[i]
		var cell: Rect2 = answers.cells[i]
		cell.position += Vector2(x, cursor)
		page.hit(option.key, cell)
		if (
			cell.position.y >= page.page_rect.position.y - 0.1
			and cell.end.y <= page.page_rect.end.y + 3
		):
			if option.note:
				page._option(option, cell, compact)
			else:
				page.button(
					option.key,
					cell,
					option.title,
					option.important,
					option.symbol if answers.icons else "",
					font_size - 1,
					page.BOLD
				)
	if page.max_scroll > 0.5:
		var track: float = page.page_rect.size.y
		var thumb: float = maxf(18, track * track / (track + page.max_scroll))
		var slide: float = clampf(page.scroll / page.max_scroll, 0, 1) * (track - thumb)
		page.frame(
			Rect2(page.page_rect.end.x + 4, page.page_rect.position.y + slide, 3, thumb),
			page.GOLD,
			Color.TRANSPARENT,
			2
		)


static func _heading(page: SchoolMenu, box: Rect2, title_size: int, inline: bool) -> void:
	var name_width: float = (
		page.DISPLAY.get_string_size(page.title, HORIZONTAL_ALIGNMENT_LEFT, -1, title_size).x
	)
	var role: String = page.subtitle.to_upper()
	var font: int = 11 if inline else 12
	var line: float = page.BOLD.get_string_size(role, HORIZONTAL_ALIGNMENT_LEFT, -1, font).x
	var centre: float = box.get_center().x
	if inline:
		var available: float = box.size.x - 14
		var share: float = minf(1.0, available / maxf(1, name_width + line))
		var total: float = (name_width + line) * share + 14
		var label: Rect2 = Rect2(
			centre - total * 0.5, box.position.y, name_width * share, box.size.y
		)
		var subtitle: Rect2 = Rect2(label.end.x + 14, box.position.y + 2, line * share, box.size.y)
		page.words(
			label,
			page.title,
			title_size,
			page.PAPER,
			page.DISPLAY,
			HORIZONTAL_ALIGNMENT_CENTER,
			true
		)
		page.words(subtitle, role, font, page.GOLD, page.BOLD, HORIZONTAL_ALIGNMENT_CENTER, true)
		SchoolActivity.badge(page, Vector2(label.end.x + 7, box.get_center().y + 1), 2.6, page.GOLD)
		return
	var title: Rect2 = Rect2(box.position.x + 12, box.position.y, box.size.x - 24, title_size + 5)
	page.words(
		title, page.title, title_size, page.PAPER, page.DISPLAY, HORIZONTAL_ALIGNMENT_CENTER, true
	)
	var y: float = title.end.y + 2
	var space: float = minf(box.size.x - 10, line + 31)
	var caption: Rect2 = Rect2(centre - space / 2, y, space, 17)
	page.words(caption, role, font, page.GOLD, page.BOLD, HORIZONTAL_ALIGNMENT_CENTER, true)
	var width_now: float = minf(82, (box.size.x - space) * 0.41)
	if width_now > 12:
		for sign_now: int in [-1, 1]:
			var edge: Vector2 = Vector2(centre + sign_now * space * 0.5, y + 9)
			page.draw_line(
				edge, edge + Vector2.RIGHT * sign_now * width_now, Color("eac37690"), 1.0, true
			)
			SchoolActivity.badge(page, edge, 4.2, page.GOLD)
