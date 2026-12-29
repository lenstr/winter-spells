class_name WardrobePage
extends SpellPage

signal finished(profile: HeroProfile)
signal cancelled
signal player_requested
signal transfer_requested
const MIRROR: PackedScene = preload("res://game/scenes/mirror.tscn")
const BACKDROP: Shader = preload("res://game/shaders/wardrobe.gdshader")
const AUTUMN: Texture2D = preload("res://assets/calendar/autumn.webp")
const PAGE_WIDTH: float = 480
var draft: HeroProfile
var save: Progress
var editing: bool
var winter: bool
var split: bool
var sealed: bool = false
var loading: bool = false
var _progress: float = 0.0
var angle: float = -0.29
var portrait: Rect2
var _named: bool
var _styled: bool
var _model: SchoolActor
var _mirror: SubViewport
var _surface: TextureRect
var _sun: ShaderMaterial
var _input_name: LineEdit
var _fit: float = 1.0
var _origin: Vector2
var _panel_height: float
var _compact: bool
var _tools: Rect2
var _portrait_layout: bool = false
var _letter_drawn: bool = false


func setup(record: Progress, changing: bool, two: bool) -> void:
	save = record
	editing = changing
	split = two
	_named = save.profile != null
	_styled = _named
	draft = (
		HeroProfile.decode(save.profile.encode())
		if save.profile
		else HeroProfile.fresh(save.player)
	)
	winter = School.season(save.day) == "winter"
	_sun = ShaderMaterial.new()
	_sun.shader = BACKDROP
	_sun.set_shader_parameter("court", AUTUMN)
	var background: ColorRect = ColorRect.new()
	background.mouse_filter = MOUSE_FILTER_IGNORE
	background.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	background.material = _sun
	background.show_behind_parent = true
	add_child(background)
	_mirror = MIRROR.instantiate() as SubViewport
	add_child(_mirror)
	_model = SchoolActor.new()
	_mirror.add_child(_model)
	_surface = TextureRect.new()
	_surface.mouse_filter = MOUSE_FILTER_IGNORE
	_surface.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_surface.texture = _mirror.get_texture()
	add_child(_surface)
	_input_name = LineEdit.new()
	_input_name.text = draft.name
	_input_name.max_length = 50
	_input_name.placeholder_text = "Имя героя"
	_input_name.add_theme_font_override("font", DISPLAY)
	_input_name.add_theme_color_override("font_color", PAPER)
	_input_name.add_theme_color_override("caret_color", GOLD)
	_input_name.add_theme_color_override("selection_color", Color("b76750"))
	_input_name.select_all_on_focus = true
	_input_name.text_changed.connect(_rename)
	_input_name.text_submitted.connect(func(_value: String) -> void: _choose("submit"))
	add_child(_input_name)
	chosen.connect(_choose)
	resized.connect(_layout)
	focused = "submit"
	_layout()
	_dress()


func _draw() -> void:
	if _mirror:
		_draw_page()


func _process(delta: float) -> void:
	if sealed and _letter_drawn:
		deliver(true)
		return
	if _model:
		_model.animate(delta)
		_model.rotation.y = angle + sin(_model.time * 1.38) * 0.065


func _layout() -> void:
	if size.x < 1 or size.y < 1 or not _mirror:
		return
	_portrait_layout = size.aspect() < 0.82 or (size.x < 503 and size.aspect() < 1.25)
	_compact = size.y < 635 or (not _portrait_layout and size.x < 597)
	_panel_height = 475.0 if _compact else 640.0
	if editing:
		_panel_height += 42
	if _portrait_layout:
		var reserve: float = 274 if _compact else 382
		_fit = minf((size.x - 26) / PAGE_WIDTH, (size.y - 21) / (_panel_height + reserve))
		_origin = Vector2((size.x - PAGE_WIDTH * _fit) * 0.5, size.y - _panel_height * _fit - 12)
		var upper: float = 12 if editing else 48
		var height: float = maxf(52, _origin.y - upper - maxf(39, 70 * _fit))
		portrait = Rect2((size.x - height) * 0.5, upper, height, height)
		_tools = Rect2(18, 16, size.x - 36, clampf(40 * _fit, 28, 40))
	else:
		var margin: float = 18 if _compact else 44
		var extent: float = 852 if _compact else 924
		_fit = minf((size.y - margin) / _panel_height, minf((size.x - margin) / extent, 1.0))
		var content: float = minf(size.x - margin, 1150 * _fit)
		var start: float = (size.x - content) * 0.5
		_origin = Vector2(size.x - start - PAGE_WIDTH * _fit, (size.y - _panel_height * _fit) * 0.5)
		var width: float = content - (PAGE_WIDTH + 18) * _fit
		var top: float = 12 if editing else 22 + clampf(38 * _fit, 28, 38)
		var bottom: float = size.y - maxf(51, 76 * _fit)
		var height: float = minf(bottom - top, (470 if _compact else 584) * _fit)
		portrait = Rect2(start, top + (bottom - top - height) * 0.5, width, height)
		_tools = Rect2(start + 7, 17, width - 14, clampf(38 * _fit, 28, 38))
	_surface.position = portrait.position
	_surface.size = portrait.size
	var detail: float = 1.35
	var limit: Vector2 = Vector2(1024, 1100)
	if (OS.has_feature("macos") or OS.has_feature("web")) and not PhoneGraphics.enabled:
		detail = maxf(detail, get_window().content_scale_factor)
		limit = limit.max(portrait.size * get_window().content_scale_factor)
	_mirror.size = Vector2i((portrait.size * detail).min(limit).max(Vector2(32, 32)))
	_sun.set_shader_parameter("focus", portrait.get_center() / size)
	_sun.set_shader_parameter("aspect", size.aspect())
	_style_name()
	_set_camera()
	queue_redraw()


func _style_name() -> void:
	_input_name.add_theme_font_size_override("font_size", maxi(13, roundi(23 * _fit)))
	var style: StyleBoxFlat = StyleBoxFlat.new()
	style.bg_color = Color("421623cc")
	style.border_color = Color("dda872bb")
	style.set_corner_radius_all(10)
	style.set_border_width_all(1)
	style.content_margin_left = 13 * _fit
	style.content_margin_right = 13 * _fit
	_input_name.add_theme_stylebox_override("normal", style)
	var focus_style: StyleBoxFlat = style.duplicate() as StyleBoxFlat
	focus_style.border_color = PAPER
	focus_style.set_border_width_all(2)
	_input_name.add_theme_stylebox_override("focus", focus_style)
	# Set the size after the font and padding. Otherwise LineEdit keeps the
	# minimum height from the previous orientation when the device rotates.
	var field: Rect2 = _box(47, 76 if _compact else 154, 386, 48)
	_input_name.position = field.position
	_input_name.size = field.size


func _set_camera() -> void:
	var camera: Camera3D = _mirror.get_node("Camera")
	var distance: float = 5.08 if winter else 4.52
	camera.position = Vector3(0, 1.25, -distance * maxf(1, 0.71 / portrait.size.aspect()))
	camera.look_at(Vector3(0, 1.0 if winter else 0.891, 0))


func _dress() -> void:
	_model.outfit(save, "winter" if winter else "autumn", draft)
	_set_camera()
	queue_redraw()


func _rename(input: String) -> void:
	_named = true
	var clean: String = HeroProfile.clean(input)
	if clean != input:
		var caret: int = _input_name.caret_column
		_input_name.text = clean
		_input_name.caret_column = mini(caret, clean.length())
	draft.name = clean
	queue_redraw()


func typing() -> bool:
	return _input_name.has_focus()


func touch_name() -> void:
	if sealed:
		return
	# A touch is never converted into a second mouse press. Start editing
	# explicitly so the name can use the platform's virtual keyboard.
	_input_name.grab_focus()
	_input_name.edit()


func release_name() -> void:
	_input_name.release_focus()


func over_name(pos: Vector2) -> bool:
	return not sealed and _input_name.get_rect().has_point(pos)


func navigate(action: StringName) -> void:
	if sealed:
		return
	if (
		action in [&"use", &"jump"]
		and focused == "submit"
		and not HeroProfile.has_letter(draft.name)
	):
		touch_name()
	else:
		super.navigate(action)


## Let the invitation reach the display before the first full 3D frame.
## On a cold start compiling the school's lighting can take seconds.
func deliver(incremental: bool = false) -> void:
	if not sealed or loading:
		return
	loading = incremental
	set_process(false)
	finished.emit(draft)


func show_progress(done: int, total: int) -> void:
	_progress = float(done) / total
	queue_redraw()


func _shown() -> void:
	_letter_drawn = true


func _choose(id: String) -> void:
	if sealed:
		return
	if id == "submit":
		draft.name = _input_name.text.strip_edges()
		if not HeroProfile.has_letter(draft.name):
			_input_name.grab_focus()
			return
		if editing:
			finished.emit(draft)
			return
		sealed = true
		_input_name.release_focus()
		_input_name.hide()
		hits.clear()
		queue_redraw()
		return
	if id == "cancel":
		cancelled.emit()
		return
	if id == "saves":
		transfer_requested.emit()
		return
	if id == "duo":
		player_requested.emit()
		return
	var value: int = id.get_slice("/", 1).to_int()
	match id.get_slice("/", 0):
		"slot":
			draft.slot = value
			if not _styled:
				draft.style = value
			if not _named:
				draft.name = School.SECOND[value] if save.player else School.FIRST[value]
				_input_name.text = draft.name
		"style":
			_styled = true
			draft.style = value
		"robe":
			draft.robe = value
		"colour":
			draft.colour = value
		"winter":
			winter = not winter
		"turn":
			angle += value * PI / 4
	_dress()


func _box(x: float, y: float, w: float, h: float) -> Rect2:
	return Rect2(_origin + Vector2(x, y) * _fit, Vector2(w, h) * _fit)


func _caption(y: float, title: String, detail: String) -> void:
	words(_box(47, y, 192, 26), title, 16 * _fit, PAPER, BOLD, HORIZONTAL_ALIGNMENT_LEFT)
	words(_box(234, y, 199, 26), detail, 15 * _fit, GOLD, TEXT, HORIZONTAL_ALIGNMENT_RIGHT)


func _segmented(id: String, y: float, options: Array, selected: int) -> void:
	frame(_box(47, y, 386, 47), Color("3c1722e8"), EDGE, 10 * _fit)
	var wide: float = 380.0 / options.size()
	for i: int in range(options.size()):
		var key: String = "%s/%d" % [id, i]
		var rect: Rect2 = _box(50 + wide * i, y + 4, wide - 1, 39)
		if i == selected:
			frame(rect, Color("ffc574"), Color("ffe2a2"), 7 * _fit)
		if highlighted(key):
			frame(rect.grow(2), Color("ffffff19"), PAPER, 8 * _fit)
		words(rect, str(options[i]), 16 * _fit, DARK if i == selected else PAPER, BOLD)
		hit(key, rect)


func _swatches(id: String, y: float, palette: Array, selected: int) -> void:
	for i: int in range(palette.size()):
		var key: String = "%s/%d" % [id, i]
		var rect: Rect2 = _box(47 + i * 68.2, y, 45, 45)
		var entry: Array = palette[i]
		var radius: float = _fit * (11 if id == "robe" else 23)
		var color: Color = School.color(entry[1])
		frame(rect, color, Color("ffd79880"), radius, 2)
		if id == "robe":
			var corner: Vector2 = rect.end - Vector2.ONE * 3
			var polygon: PackedVector2Array = [
				corner, corner - Vector2(0, 37) * _fit, corner - Vector2(37, 0) * _fit
			]
			draw_colored_polygon(polygon, School.color(entry[3]))
		if i == selected or highlighted(key):
			frame(
				rect.grow(4 * _fit),
				Color.TRANSPARENT,
				PAPER if highlighted(key) else GOLD,
				radius + 4,
				2
			)
		if i == selected:
			icon("done", rect.get_center(), 25 * _fit, PAPER)
		hit(key, rect.grow(3 * _fit))


func _draw_page() -> void:
	begin()
	var center: Vector2 = portrait.get_center()
	var radius: float = minf(portrait.size.y * 0.4, portrait.size.x * 0.413)
	frame(Rect2(Vector2.ZERO, size).grow(-10), Color.TRANSPARENT, Color("ffe7bb9c"), 22)
	frame(Rect2(Vector2.ZERO, size).grow(-15), Color.TRANSPARENT, Color("ffe7bb48"), 18)
	draw_arc(center, radius, 0, TAU, 144, Color("fff1bddd"), 1.4, true)
	for i: int in range(220):
		draw_circle(
			center + Vector2.from_angle(i * TAU / 220) * (radius + 7), 1.0, Color("ffe6aad9")
		)
	for i: int in range(16):
		icon(
			"star8" if i % 2 == 0 else "crest",
			center + Vector2.from_angle(i * TAU / 16) * radius,
			22 * _fit,
			PAPER
		)
	if sealed:
		_panel()
		_invitation()
		if not _letter_drawn and not RenderingServer.frame_post_draw.is_connected(_shown):
			RenderingServer.frame_post_draw.connect(_shown, CONNECT_ONE_SHOT)
		return
	_portrait_tools(center)
	_panel()
	_form()


func _portrait_tools(center: Vector2) -> void:
	var tools: Vector2 = Vector2(center.x, portrait.end.y + maxf(17, 27 * _fit))
	var step: float = minf(
		portrait.size.x / 264 if not _portrait_layout else size.x / 300, maxf(_fit, 0.72)
	)
	for i: int in [-1, 0, 1]:
		var dimensions: Vector2 = Vector2(164 if i == 0 else 40, 40) * step
		var rect: Rect2 = Rect2(tools - dimensions * 0.5 + Vector2(i * 111, 0) * step, dimensions)
		var key: String = "winter" if i == 0 else "turn/%d" % i
		frame(rect, Color("562319e5"), PAPER if highlighted(key) else EDGE, 20 * _fit)
		if i == 0:
			words(rect, "Примерить форму" if winter else "Примерить мантию", 15 * step, PAPER, BOLD)
		else:
			icon("left" if i < 0 else "right", rect.get_center(), 17 * step, PAPER)
		hit(key, rect)


func _panel() -> void:
	var panel: Rect2 = _box(0, 0, PAGE_WIDTH, _panel_height)
	frame(panel, Color("4b1720f8"), Color("ffcc80"), 38 * _fit, 2, 27, true)
	frame(panel.grow(-8 * _fit), Color.TRANSPARENT, Color("ffcb7965"), 30 * _fit, 1, 0, true)


func _invitation() -> void:
	var height: float = _panel_height
	var top: Vector2 = _origin + Vector2(240, height * 0.151) * _fit
	var width: float = minf(68, height * 0.119) * _fit
	icon("letter", top, width)
	for side: int in [-1, 1]:
		var line: Vector2 = Vector2.RIGHT * side * _fit
		draw_line(top + line * 55, top + line * 127, EDGE, 1.3, true)
		icon("star8", top + line * 139, 16 * _fit)
	words(
		_box(44, height * 0.238, 392, height * 0.057), "1  С Е Н Т Я Б Р Я", 17 * _fit, GOLD, BOLD
	)
	words(
		_box(21, height * 0.303, 438, height * 0.101),
		"Добро пожаловать!",
		42 * _fit,
		PAPER,
		DISPLAY
	)
	words(_box(27, height * 0.406, 426, height * 0.076), draft.name, 32 * _fit, GOLD, DISPLAY)
	for i: int in range(School.HOUSES.size()):
		var at: Vector2 = _origin + Vector2(240 + (i - 1.5) * 82, height * 0.593) * _fit
		icon(School.HOUSES[i], at, width, Color.WHITE, true)
	words(
		_box(24, height * 0.707, 432, height * 0.052),
		"Когда настанет твоя очередь,",
		23 * _fit,
		PAPER,
		DISPLAY
	)
	words(
		_box(24, height * 0.759, 432, height * 0.052),
		"выбери свой факультет.",
		23 * _fit,
		PAPER,
		DISPLAY
	)
	words(
		_box(33, height * 0.866, 414, height * 0.06),
		"Открываем Большой зал…",
		18 * _fit,
		GOLD,
		BOLD
	)
	var track: Rect2 = _box(114, height * 0.945, 252, 3)
	draw_rect(track, EDGE)
	track.size.x *= _progress
	draw_rect(track, GOLD)


func _form() -> void:
	var heading: String = "Облик героя" if editing else "Создай героя"
	if _compact:
		if split:
			heading = "Игрок %d · " % [save.player + 1] + heading
		words(_box(32, 12, 416, 58), heading, 34 * _fit, PAPER, DISPLAY)
	else:
		var crown: String = "ИГРОК %d" % (save.player + 1) if split else "З И М Н И Е   Ч А Р Ы"
		words(_box(84, 26, 312, 29), crown, 13 * _fit, GOLD, BOLD)
		for x: int in [161, 319]:
			icon("star8", _origin + Vector2(x, 41) * _fit, 12 * _fit, GOLD)
		words(_box(20, 51, 440, 59), heading, 45 * _fit, PAPER, DISPLAY)
		_caption(123, "Имя игрока", "%d / 50" % draft.name.length())
	_segmented("slot", 137 if _compact else 214, ["Волшебница", "Волшебник"], draft.slot)
	if not _compact:
		_caption(273, "Причёска", "")
	var styles: Array = School.info.styles
	_segmented("style", 194 if _compact else 305, styles, draft.style)
	var locks: Array = School.info.locks
	var robes: Array = School.info.robes
	if not _compact:
		_caption(364, "Цвет волос", str(locks[draft.colour][0]))
	_swatches("colour", 259 if _compact else 394, locks, draft.colour)
	if not _compact:
		_caption(451, "Наряд", str(robes[draft.robe][0]))
	_swatches("robe", 327 if _compact else 482, robes, draft.robe)
	var confirm: Rect2 = _box(47, 394 if _compact else 550, 386, 54)
	if HeroProfile.has_letter(draft.name):
		button(
			"submit",
			confirm,
			"Сохранить" if editing else "На распределение",
			true,
			"",
			22 * _fit,
			DISPLAY
		)
	else:
		frame(confirm, Color("3d2031"), Color("c5856a93"), 15)
		words(confirm, "Введите имя героя", maxf(13, 18 * _fit), Color("eac699"), BOLD)
	if editing:
		var cancel: Rect2 = _box(47, 454 if _compact else 610, 386, 39)
		words(cancel, "Отмена", 18 * _fit, GOLD, BOLD)
		hit("cancel", cancel)
		return
	var cap: float = minf(163, _tools.size.x * 0.49)
	var point: float = clampf(15 * _fit, 11, 15)
	if not split and not PhoneGraphics.enabled:
		var duo: Rect2 = Rect2(_tools.position, Vector2(cap, _tools.size.y))
		button("duo", duo, "Второй игрок", false, "", point)
	var folder: Rect2 = Rect2(_tools.end.x - cap, _tools.position.y, cap, _tools.size.y)
	if PhoneGraphics.enabled:
		folder.position.x = _tools.get_center().x - cap * 0.5
	button("saves", folder, "Сохранения", false, "journal" if cap >= 121 else "", point)
