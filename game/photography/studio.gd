class_name PhotoStudio
extends SchoolActivity

## The clock is paused by the usual per-player menu. The camera, shutters
## and fingers remain local, including when both players are composing.
const HELP: String = "Проведите по экрану, чтобы повернуть камеру"
const BUTTONS: Array[String] = ["ratio", "focus", "grid", "zoom", "reset", "capture"]
var camera: StudioCamera
var album: PhotoAlbum
var shooting: bool = false
var _ui: GameOverlay
var _menu: SchoolMenu
var _input: Controls
var _contacts: Dictionary[int,Vector2] = {}
var _slider: int = -581
var _caption: String = HELP
var _flash: float = 0
var _active: bool = true
var _turn: Vector2
var _zooming: float = 0


func _init(player: PlayerScreen) -> void:
	quiet = true
	_menu = player.menu
	_ui = player.ui
	_input = player.controls
	_input.clear()
	player.world.clock.drop()
	_ui.hide()
	camera = StudioCamera.new(player.world, player.viewport, player.photo_format)
	album = player.album
	_menu.open("photo", "Фоторежим")
	_menu.activity = self
	_menu.reset_focus("capture")


func rest() -> void:
	_contacts.clear()
	_slider = -581
	_turn = Vector2.ZERO
	_zooming = 0


func finish() -> void:
	rest()
	_active = false
	camera.restore()
	_ui.show()
	_ui.queue_redraw()


func choose(player: PlayerScreen, key: String) -> bool:
	match key:
		"ratio":
			camera.ratio = posmod(camera.ratio + 1, StudioCamera.RATIOS.size())
			player.photo_format = camera.ratio
		"focus":
			camera.portrait = not camera.portrait
			camera.compose()
		"grid":
			camera.grid = not camera.grid
		"reset":
			camera.reset()
			_turn = Vector2.ZERO
			_caption = HELP
		"capture":
			_photograph(player.save.player)
		"album":
			if album.path and not OS.has_feature("web"):
				OS.shell_show_in_file_manager(album.path)
		_:
			return false
	_menu.focus_action(key)
	_menu.queue_redraw()
	return true


func _photograph(slot: int) -> void:
	if shooting:
		return
	shooting = true
	# Orbit and zoom can change during the same input frame as the shutter.
	# Wait for the matching rendered pixels, and abort if the studio closed.
	await RenderingServer.frame_post_draw
	if not _active or not is_instance_valid(_menu):
		return
	var frame: Image = camera.expose()
	if album.write(frame, slot):
		_caption = album.caption
		_flash = 0.287
	else:
		_caption = "Не удалось сохранить снимок"
	shooting = false
	_menu.queue_redraw()


func adjust_zoom(factor: float) -> void:
	camera.magnify(factor)
	_caption = "Приближение · %d %%" % roundi(camera.zoom * 100)
	_menu.queue_redraw()


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down:
		return true
	match action:
		&"jump", &"cast":
			choose(player, "capture")
		&"zoom_out":
			adjust_zoom(0.95)
		&"zoom_in":
			adjust_zoom(1.05)
		&"up", &"down", &"left", &"right":
			if _input.keys.get(action, false):
				var horizontal: float = (
					12 if action == &"right" else -12 if action == &"left" else 0
				)
				var vertical: float = 9 if action == &"down" else -9 if action == &"up" else 0
				camera.orbit(Vector2(horizontal, vertical))
			elif _menu.focused == "zoom" and action in [&"left", &"right"]:
				adjust_zoom(1.06 if action == &"right" else 0.94)
			else:
				_menu.navigate(action)
		&"look_left":
			adjust_zoom(0.95)
		&"look_right":
			adjust_zoom(1.05)
		&"inventory":
			choose(player, "ratio")
		&"guide":
			choose(player, "focus")
		_:
			return false
	return true


func _direction(key: StringName) -> float:
	return 1.0 if _input.keys.get(key, false) else 0.0


func advance(page: SchoolMenu, delta: float) -> void:
	age += delta
	var pad: Vector2 = Controls.axes(_input.camera)
	var arrows: Vector2 = Vector2(
		_direction(&"right") - _direction(&"left"), _direction(&"down") - _direction(&"up")
	)
	var steer: Vector2 = arrows + pad
	_turn = _turn.lerp(steer, 1 - exp(-delta * 18))
	if _turn.length_squared() > 0.0001:
		camera.orbit(_turn * delta * 278)
	_zooming = float(int(_input.held(&"zoom_in")) - int(_input.held(&"zoom_out")))
	_zooming += float(int(_input.held(&"look_right")) - int(_input.held(&"look_left")))
	if _zooming != 0:
		adjust_zoom(exp(1.32 * delta * _zooming))
	if _flash > 0:
		_flash = maxf(0, _flash - delta)
		page.queue_redraw()


func captures_pointer(key: String) -> bool:
	return key in ["", "zoom"]


func sample(index: int, key: String, down: bool, point: Vector2, _previous: Vector2) -> void:
	if not down:
		_contacts.erase(index)
		if _slider == index:
			_slider = -581
		return
	if index == _slider or (not _contacts.has(index) and key == "zoom"):
		_slider = index
		var line: Rect2 = _menu.hits.zoom
		var t: float = clampf((point.x - line.position.x - 9) / maxf(1, line.size.x - 18), 0, 1)
		var desired: float = lerpf(StudioCamera.MIN_ZOOM, StudioCamera.MAX_ZOOM, t)
		adjust_zoom(desired / camera.zoom)
		return
	if not _contacts.has(index):
		_contacts[index] = point
		return
	var previous: Vector2 = _contacts[index]
	_contacts[index] = point
	for other: int in _contacts:
		if other != index:
			var start: float = previous.distance_to(_contacts[other])
			if start > 1:
				adjust_zoom(point.distance_to(_contacts[other]) / start)
			return
	camera.orbit(point - previous)


func _guides(page: SchoolMenu) -> void:
	var area: Rect2 = Rect2(StudioCamera.crop(Vector2i(page.size), camera.ratio))
	var shade: Color = Color("050912cc")
	if area.size.x < page.size.x:
		page.draw_rect(Rect2(0, 0, area.position.x, page.size.y), shade)
		page.draw_rect(Rect2(area.end.x, 0, page.size.x - area.end.x, page.size.y), shade)
	if area.size.y < page.size.y:
		page.draw_rect(Rect2(0, 0, page.size.x, area.position.y), shade)
		page.draw_rect(Rect2(0, area.end.y, page.size.x, page.size.y - area.end.y), shade)
	if camera.grid:
		for i: int in [1, 2]:
			var arm: Vector2 = area.size * (i / 3.0)
			var vertical: Vector2 = Vector2(arm.x, 0)
			var horizontal: Vector2 = Vector2(0, arm.y)
			page.draw_line(
				area.position + vertical,
				area.position + vertical + Vector2.DOWN * area.size.y,
				Color("fffff891"),
				1.0,
				true
			)
			page.draw_line(
				area.position + horizontal,
				area.position + horizontal + Vector2.RIGHT * area.size.x,
				Color("fffff891"),
				1.0,
				true
			)
	if _flash > 0:
		page.draw_rect(area, Color(1.0, 0.98, 0.87, _flash * 1.73))


func _slider_control(page: SchoolMenu, line: Rect2) -> void:
	if page.highlighted("zoom"):
		page.frame(line, Color("343351e0"), page.GOLD, 14)
	var y: float = line.get_center().y
	var start: Vector2 = Vector2(line.position.x + 9, y)
	var end: Vector2 = Vector2(line.end.x - 9, y)
	var alpha: float = inverse_lerp(StudioCamera.MIN_ZOOM, StudioCamera.MAX_ZOOM, camera.zoom)
	var thumb: Vector2 = start.lerp(end, alpha)
	page.draw_line(start, end, Color("576483"), 4, true)
	page.draw_line(start, thumb, page.GOLD, 4, true)
	page.draw_circle(thumb, 7, page.GOLD)
	page.draw_circle(thumb, 4, page.PAPER)
	page.hit("zoom", line)


func paint(page: SchoolMenu) -> void:
	_guides(page)
	var narrow: bool = page.size.x < 547
	var short: bool = page.size.y < 480
	var pad: float = 9 if short or narrow else 18
	var head: Rect2 = Rect2(pad, pad, 154, 40)
	page.frame(head, page.INK, page.EDGE, 16)
	page.icon("camera", head.position + Vector2(24, 20), 22, page.GOLD)
	page.words(head.grow_individual(-33, 0, 0, 0), "Фоторежим", 17, page.PAPER, page.DISPLAY)
	page.button("back", Rect2(page.size.x - 43 - pad, pad, 43, 41), "", false, "cross")
	if not OS.has_feature("web") and album.path:
		page.button("album", Rect2(page.size.x - 94 - pad, pad, 43, 41), "", false, "satchel")
	var wide: bool = page.size.x > 620
	var span: float = minf(688, page.size.x - 2 * pad)
	var w: float = 39 if narrow else 46
	var gap: float = 4 if narrow else 9
	var width_format: float = 67 if narrow else 93
	var action: float = 136 if wide else w + 6
	var zoom: float = span - 16 - width_format - w * 3 - action - gap * 5
	var two_lines: bool = zoom < 88
	var bottom: float = page.size.y - pad
	var h: float = w + 16 + (36 if two_lines else 0)
	var panel: Rect2 = Rect2((page.size.x - span) * 0.5, bottom - h, span, h)
	page.frame(panel, Color("0f1835ee"), page.EDGE, 21, 1, 7)
	var note_h: float = 39 if narrow else 33
	var line: Rect2 = Rect2(panel.position.x, panel.position.y - note_h - 5, span, note_h)
	page.frame(line, Color("0d142ed6"), Color.TRANSPARENT, 13)
	var text_size: int = 13 if narrow else 15
	var text_h: float = (
		page
		. BOLD
		. get_multiline_string_size(_caption, HORIZONTAL_ALIGNMENT_CENTER, span - 16, text_size)
		. y
	)
	page.lines(
		line.grow_individual(-8, -(note_h - text_h) * 0.5, -8, 0),
		_caption,
		text_size,
		page.PAPER,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	if two_lines:
		gap = maxf(2, (span - 16 - width_format - w * 3 - action) / 4)
	var x: float = panel.position.x + 8
	for key: String in BUTTONS:
		var width: float = w
		var symbol: String = key
		var label: String = ""
		var selected: bool = false
		match key:
			"ratio":
				label = StudioCamera.TITLES[camera.ratio]
				symbol = ""
				width = width_format
			"focus":
				symbol = "aperture"
				selected = camera.portrait
			"grid":
				selected = camera.grid
			"reset":
				symbol = "switch"
			"zoom":
				if two_lines:
					_slider_control(
						page, Rect2(panel.position.x + 16, panel.end.y - 40, span - 32, 34)
					)
					continue
				width = zoom
			"capture":
				width = action
				label = "Снимок" if wide else ""
				symbol = "camera"
				selected = true
		var button: Rect2 = Rect2(x, panel.position.y + 8, width, w)
		if key == "zoom":
			_slider_control(page, button)
		else:
			page.button(key, button, label, selected, symbol, 14 if narrow else 16)
		x += width + gap
