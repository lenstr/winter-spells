class_name SchoolMenu
extends SpellPage

var page: String = ""
var activity: SchoolActivity
var fixture: CupMatch
var title: String = ""
var subtitle: String = ""
var description: String = ""
var entries: Array[Option] = []
var conversation: bool = false
var plays_sounds: bool = false
var previous: String = ""
var image: Texture2D
var meta: Dictionary = {}
var heading: float = 0


class Option:
	var key: String
	var title: String
	var note: String
	var symbol: String
	var important: bool
	var completed: bool


func open(
	id: String, heading_text: String, category: String = "", story: String = "", back: String = ""
) -> void:
	if activity:
		activity.finish()
	activity = null
	fixture = null
	page = id
	title = heading_text
	subtitle = category
	description = story
	previous = back
	entries.clear()
	hits.clear()
	meta.clear()
	conversation = false
	plays_sounds = false
	image = null
	reset_focus()
	visible = true


func add(
	id: String,
	label: String,
	symbol: String = "",
	note: String = "",
	gold: bool = false,
	done: bool = false
) -> void:
	var item: Option = Option.new()
	item.key = id
	item.title = label
	item.note = note
	item.symbol = symbol
	item.important = gold
	item.completed = done
	if focused.is_empty():
		focused = id
	entries.append(item)


func has_action(key: String) -> bool:
	for item: Option in entries:
		if item.key == key:
			return true
	return false


func navigate(action: StringName) -> void:
	# Two keyboard events may arrive between layout passes, for example
	# when a dialog switches from a question to a single reply.
	if hits.is_empty() and action in [&"use", &"jump"] and has_action(focused):
		chosen.emit(focused)
	else:
		super.navigate(action)


func close() -> void:
	hide()
	if activity:
		activity.finish()
	activity = null
	fixture = null
	page = ""
	entries.clear()
	hits.clear()


func _draw() -> void:
	begin()
	if activity:
		activity.paint(self)
		return
	if page.is_empty():
		return
	if conversation and not image and not fixture:
		DialogueBar.draw(self)
		return
	var small: bool = size.x < 570 or size.y < 540
	var row: float = 44 if small else 52
	var pad: float = 17 if small else 29
	var wide: float = minf(size.x - 24, 536 if conversation else 610)
	var body: float = wide - 2 * pad
	var label_size: int = 16 if small else 18
	var full: float = 66 + pad * 2
	if meta.has("lights"):
		full += 33
	if fixture:
		full += 62
	if not description.is_empty():
		full += (
			(
				TEXT
				. get_multiline_string_size(
					description, HORIZONTAL_ALIGNMENT_LEFT, body, label_size
				)
				. y
			)
			+ 19
		)
	for item: Option in entries:
		full += row + 8 + (15 if not item.note.is_empty() else 0)
	# Keep every answer within reach before fitting the illustration.
	var picture: Vector2 = Vector2.ZERO
	if image:
		var room: float = minf(175, size.y - full - 38)
		if room >= 54:
			var source: Vector2 = image.get_size()
			picture = source * minf(body / source.x, room / source.y)
			full += picture.y + 10
	if conversation:
		full = minf(full, size.y * 0.51)
	var h: float = minf(size.y - 28, full)
	var origin: Vector2 = (size - Vector2(wide, h)) * 0.5
	if conversation:
		origin.y = size.y - h - 17
	var bounds: Rect2 = Rect2(origin, Vector2(wide, h))
	if not conversation:
		draw_rect(Rect2(Vector2.ZERO, size), Color("0c0a217c"))
	frame(bounds, INK, Color("cca270"), 23, 1, 16, true)
	frame(bounds.grow(-6), Color.TRANSPARENT, Color("ffcc7055"), 18, 1, 0, true)
	var x: float = origin.x + pad
	var y: float = origin.y + pad * 0.7
	words(Rect2(x + 34, y, body - 68, 20), subtitle.to_upper(), 13, GOLD, BOLD)
	words(Rect2(x + 28, y + 19, body - 56, 43), title, 31 if small else 36, PAPER, DISPLAY)
	button("back", Rect2(bounds.end.x - 50, bounds.position.y + 13, 34, 34), "", false, "cross")
	if meta.has("lights"):
		var medals: Array = meta.lights
		AwardJournal.lights(
			self, Vector2(bounds.get_center().x, y + 80), minf(body / 9.3, 34), medals
		)
		y += 33
	page_rect = Rect2(x, y + 71, body, bounds.end.y - y - 71 - pad * 0.8)
	var cursor: float = page_rect.position.y - scroll
	if fixture:
		if cursor >= page_rect.position.y - 0.1 and cursor + 48 <= page_rect.end.y:
			var plate: Rect2 = Rect2(x, cursor, body, 46)
			frame(plate, Color("2d3150"), Color("c296675c"), 13)
			CupScoreboard.banner(self, fixture, plate)
		cursor += 62
	if picture.y > 0:
		var left: float = x + (body - picture.x) * 0.5
		draw_texture_rect(image, Rect2(Vector2(left, cursor), picture), false)
		cursor += picture.y + 10
	if not description.is_empty():
		var writing: Rect2 = Rect2(x, cursor, body, 100)
		var p: TextParagraph = TextParagraph.new()
		p.width = body
		p.add_string(description, TEXT, label_size)
		var y_line: float = writing.position.y
		for i: int in range(p.get_line_count()):
			var height: float = p.get_line_size(i).y
			if y_line >= page_rect.position.y - 0.1 and y_line + height <= page_rect.end.y + 2:
				p.draw_line(get_canvas_item(), Vector2(x, y_line), i, PAPER)
			y_line += height
		cursor = y_line + 15
	for item: Option in entries:
		var high: float = row + (15 if not item.note.is_empty() else 0)
		var rect: Rect2 = Rect2(x, cursor, body, high)
		hit(item.key, rect)
		if cursor >= page_rect.position.y - 0.1 and cursor + high <= page_rect.end.y + 2:
			_option(item, rect, small)
		cursor += high + 8
	max_scroll = maxf(0, cursor + scroll - page_rect.end.y - 7)
	if max_scroll > 0:
		var track: Rect2 = Rect2(
			bounds.end.x - pad * 0.55, page_rect.position.y, 3, page_rect.size.y
		)
		frame(track, Color("454461"), Color.TRANSPARENT, 2)
		var thumb: float = maxf(24, track.size.y * track.size.y / (track.size.y + max_scroll))
		var slide: float = (track.size.y - thumb) * minf(1, scroll / max_scroll)
		frame(
			Rect2(track.position + Vector2(0, slide), Vector2(3, thumb)), GOLD, Color.TRANSPARENT, 2
		)


func action_at(point: Vector2) -> String:
	if hits.has("back") and hits["back"].has_point(point):
		return "back"
	if not page_rect.has_point(point):
		return ""
	var key: String = super.action_at(point)
	if key and not activity:
		var box: Rect2 = hits[key]
		if box.position.y < page_rect.position.y - 0.1 or box.end.y > page_rect.end.y + 3:
			return ""
	return key


func _option(item: Option, rect: Rect2, small: bool) -> void:
	var focus: bool = highlighted(item.key)
	var fill: Color = Color("433649") if focus else Color("273252")
	if item.important:
		fill = Color("ffbf64") if not focus else Color("ffda85")
	var tint: Color = DARK if item.important else PAPER
	var accent: Color = MINT if item.completed else GOLD
	if item.important:
		accent = DARK
	frame(rect, fill, GOLD if focus else Color("b589633f"), 10, 2 if focus else 1)
	var middle: Vector2 = rect.get_center()
	var x: float = rect.position.x + 14
	if item.symbol:
		var shield: bool = item.symbol.begins_with("house-")
		icon(
			item.symbol.trim_prefix("house-"),
			Vector2(x + 13, middle.y),
			26,
			Color.WHITE if shield else accent,
			shield
		)
		x += 40
	var width: float = rect.end.x - x - 34
	var headline: Rect2 = Rect2(x, middle.y - 14, width, 28)
	if item.note:
		headline.position.y -= 9
		words(
			Rect2(x, middle.y + 3, width, 22),
			item.note,
			14 if small else 15,
			accent,
			TEXT,
			HORIZONTAL_ALIGNMENT_LEFT
		)
	words(headline, item.title, 17 if small else 19, tint, BOLD, HORIZONTAL_ALIGNMENT_LEFT)
	icon("done" if item.completed else "right", Vector2(rect.end.x - 19, middle.y), 16, accent)
