class_name SpellPage
extends Control

## Drawn controls share one hit map per player. Keyboard, gamepad and fingers
## all activate the same actions without stealing focus across the divider.
signal chosen(id: String)
const DISPLAY: Font = preload("res://assets/fonts/Alegreya.ttf")
const TEXT: Font = preload("res://assets/fonts/FiraSans.ttf")
const BOLD: Font = preload("res://assets/fonts/FiraSans-Semibold.ttf")
const PAPER: Color = Color("fff3d3")
const GOLD: Color = Color("ffd28b")
const INK: Color = Color("141c38f5")
const EDGE: Color = Color("e6ad71ad")
const DARK: Color = Color("421d18")
const MINT: Color = Color("83efd6")
static var _images: Dictionary[String, Texture2D] = {}
var _frames: Dictionary[int, StyleBoxFlat] = {}

var check_labels: bool = false
var short_labels: Array[String] = []
var hits: Dictionary[String, Rect2] = {}
var focused: String = ""
var hover: String = ""
var scroll: float = 0.0
var max_scroll: float = 0.0
var page_rect: Rect2
var _pointer: Vector2 = -Vector2.ONE


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	resized.connect(queue_redraw)


func begin() -> void:
	hits.clear()
	short_labels.clear()
	max_scroll = 0
	page_rect = Rect2(Vector2.ZERO, size)


func frame(
	rect: Rect2,
	fill: Color,
	stroke: Color = Color.TRANSPARENT,
	radius: float = 12.0,
	thickness: int = 1,
	shadow: int = 0,
	asymmetric: bool = false
) -> void:
	var rounding: int = roundi(minf(radius, minf(rect.size.x, rect.size.y) * 0.5))
	var key: int = 0
	if PhoneGraphics.enabled:
		key = hash([fill, stroke, rounding, thickness, shadow, asymmetric])
		if _frames.has(key):
			draw_style_box(_frames[key], rect)
			return
	var box: StyleBoxFlat = StyleBoxFlat.new()
	box.bg_color = fill
	box.border_color = stroke
	if stroke.a > 0:
		box.set_border_width_all(thickness)
	box.set_corner_radius_all(rounding)
	if asymmetric:
		box.corner_radius_top_right = 6
		box.corner_radius_bottom_left = 6
	box.corner_detail = 10
	if shadow > 0:
		box.shadow_color = Color(0.055, 0.014, 0.034, 0.38)
		box.shadow_size = shadow
		box.shadow_offset = Vector2(0, shadow * 0.43)
	if PhoneGraphics.enabled and _frames.size() < 96:
		_frames[key] = box
	draw_style_box(box, rect)


static func shorten(label: String, font: Font, point: int, width: float) -> String:
	if font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x <= width:
		return label
	var begin_index: int = 0
	var end_index: int = label.length()
	while end_index - begin_index > 1:
		var mid: int = (begin_index + end_index) >> 1
		var candidate: String = label.left(mid) + "…"
		if font.get_string_size(candidate, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x > width:
			end_index = mid
		else:
			begin_index = mid
	return label.left(begin_index).strip_edges() + "…"


func words(
	rect: Rect2,
	label: String,
	height: float = 18,
	color: Color = PAPER,
	font: Font = TEXT,
	align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_CENTER,
	shadow: bool = false
) -> void:
	if rect.size.x < 1 or label.is_empty():
		return
	var point: int = maxi(9, roundi(height))
	var width: float = font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x
	if width > rect.size.x:
		var minimum: int = maxi(9, roundi(height * 0.78))
		point = maxi(minimum, floori(point * rect.size.x / width))
		# Font hinting rounds individual advances, so the scale estimate
		# is occasionally off by one character at small sizes.
		while (
			point > minimum
			and font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x > rect.size.x
		):
			point -= 1
		if (
			point == minimum
			and font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x > rect.size.x
		):
			if check_labels:
				short_labels.append(label)
			label = shorten(label, font, point, rect.size.x)
	var baseline: float = roundf(
		rect.get_center().y + (font.get_ascent(point) - font.get_descent(point)) * 0.5
	)
	var at: Vector2 = Vector2(roundf(rect.position.x), baseline)
	if shadow:
		draw_string_outline(font, at, label, align, rect.size.x, point, 5, Color("170d21a6"))
	draw_string(font, at, label, align, rect.size.x, point, color)


func lines(
	rect: Rect2,
	label: String,
	height: float = 18,
	color: Color = PAPER,
	font: Font = TEXT,
	align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_LEFT
) -> float:
	var point: int = roundi(height)
	var baseline: Vector2 = rect.position + Vector2.DOWN * font.get_ascent(point)
	draw_multiline_string(font, baseline, label, align, rect.size.x, point, -1, color)
	return font.get_multiline_string_size(label, align, rect.size.x, point).y


func icon(
	id: String, center: Vector2, width: float, color: Color = GOLD, shield: bool = false
) -> void:
	if id.is_empty():
		return
	var key: String = id if shield else "icon-" + id
	if not _images.has(key):
		var path: String = "res://assets/crests/" + key + ".svg"
		if not ResourceLoader.exists(path):
			path = "res://assets/crests/icon-star8.svg"
		_images[key] = load(path) as Texture2D
	var dimensions: Vector2 = Vector2(width, width * (1.18 if shield else 1.0))
	draw_texture_rect(_images[key], Rect2(center - dimensions / 2, dimensions), false, color)


func highlighted(id: String) -> bool:
	return hover == id or focused == id


func hit(id: String, rect: Rect2) -> void:
	if not id.is_empty():
		hits[id] = rect


func button(
	id: String,
	rect: Rect2,
	label: String,
	gold: bool = false,
	symbol: String = "",
	point: float = 17,
	font: Font = BOLD
) -> void:
	var active: bool = highlighted(id)
	var fill: Color = Color("ffc471") if gold else Color("263151f7")
	var tint: Color = DARK if gold else PAPER
	if active:
		fill = fill.lightened(0.18)
	var edge: Color = Color("ffe6ae") if active or gold else Color("d3b79299")
	frame(rect, fill, edge, minf(16, rect.size.y / 2), 2 if active else 1, 4)
	if active:
		frame(rect.grow(3), Color.TRANSPARENT, GOLD, 17)
	var content: Rect2 = rect.grow_individual(-9, 0, -9, 0)
	if not symbol.is_empty():
		var extent: float = minf(rect.size.y * 0.53, 26)
		if label.is_empty():
			icon(symbol, rect.get_center(), extent, tint)
		else:
			icon(symbol, Vector2(rect.position.x + extent * 0.9, rect.get_center().y), extent, tint)
			content.position.x += extent * 1.25
			content.size.x -= extent * 1.25
	words(content, label, point, tint, font)
	hit(id, rect)


func action_at(point: Vector2) -> String:
	for id: String in hits:
		if hits[id].has_point(point):
			return id
	return ""


func point_at(point: Vector2) -> void:
	_pointer = point
	var candidate: String = action_at(point)
	if hover != candidate:
		hover = candidate
		queue_redraw()


func focus_action(id: String) -> void:
	focused = id
	hover = ""
	if hits.has(id):
		var area: Rect2 = hits[id]
		if area.position.y < page_rect.position.y:
			scroll = maxf(0, scroll - (page_rect.position.y - area.position.y))
		elif area.end.y > page_rect.end.y:
			scroll = minf(max_scroll, scroll + area.end.y - page_rect.end.y)
	queue_redraw()


func reset_focus(first: String = "") -> void:
	focused = first
	hover = ""
	scroll = 0
	queue_redraw()


func focus_next(direction: int) -> void:
	var options: Array[String] = hits.keys()
	if options.is_empty():
		return
	var index: int = options.find(focused)
	focus_action(options[posmod(index + direction, options.size())])


func navigate(action: StringName) -> void:
	if action == &"use" or action == &"jump":
		if focused in hits:
			chosen.emit(focused)
		elif not hits.is_empty():
			chosen.emit(str(hits.keys()[0]))
	elif action == &"hero":
		focus_next(-1 if Input.is_key_pressed(KEY_SHIFT) else 1)
	elif action in [&"up", &"down", &"left", &"right"]:
		var forward: bool = action == &"right" or action == &"down"
		if not hits.has(focused):
			focus_next(1)
			return
		var axis: Vector2 = Vector2.RIGHT if action in [&"left", &"right"] else Vector2.DOWN
		if not forward:
			axis = -axis
		var best: float = INF
		var next: String = ""
		var origin: Vector2 = hits[focused].get_center()
		for key: String in hits:
			var diff: Vector2 = hits[key].get_center() - origin
			var distance: float = axis.dot(diff)
			if distance < 1.0:
				continue
			var rank: float = distance + absf(axis.cross(diff)) * 2.35
			if rank < best:
				best = rank
				next = key
		if next.is_empty():
			focus_next(1 if forward else -1)
		else:
			focus_action(next)


func scroll_by(pixels: float) -> void:
	scroll = clampf(scroll + pixels, 0, max_scroll)
	queue_redraw()
