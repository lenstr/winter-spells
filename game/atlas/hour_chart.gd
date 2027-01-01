class_name HourChart
extends IllustratedBook

## The bottom row is morning. A line always corresponds to an actual
## doorway, including the shortcuts from one part of the day to another.
const EMBLEMS: Array[String] = [
	"spring", "kettle", "clock", "letter", "wind",
	"wing", "balloon", "bag", "wand", "honey",
	"vision", "lyre", "ribbon", "bulb", "boat",
	"amulet", "spellbook", "stars", "snow", "fire"
]
const GLOW: Array[Color] = [
	Color("ffbb91"), Color("ffe585"), Color("ff9db2"), Color("baaaff")
]
const NIGHT := Color("11152c")
const JUMP_AT: int = 5

var _here: int
var _chosen: int
var _links: Array[int] = []
var _chart: Rect2
var _cell: Vector2


func _init(owner: PlayerScreen, here: int) -> void:
	super(owner)
	_here = here
	_chosen = here
	var menu: SchoolMenu = owner.menu
	menu.open("map", "Палаты времени")
	menu.activity = self
	for index: int in range(HourPlan.NAMES.size()):
		_links.append(HourPlan.hall(index).doors)
		menu.add("hour-room/%d" % index, HourPlan.NAMES[index])
	menu.add("hour-route", "Показать путь")
	menu.add("hour-exit", "К выходу пешком")
	menu.add("hour-leave", "Под лестницу")
	_select(menu, here)


func _can_visit() -> bool:
	var lights: Array[int] = player.save.hour_lights
	return lights.size() >= JUMP_AT and _chosen in lights


func _select(menu: SchoolMenu, index: int) -> void:
	_chosen = index
	# The optional last entry is only navigable on a lit destination.
	var enabled: bool = _can_visit()
	if enabled and not menu.has_action("hour-visit"):
		menu.add("hour-visit", "Перенестись")
	elif not enabled and menu.has_action("hour-visit"):
		menu.entries.pop_back()
	menu.focus_action("hour-room/%d" % index)


func choose(owner: PlayerScreen, key: String) -> bool:
	if not owner.menu.has_action(key):
		return false
	match key.get_slice("/", 0):
		"hour-room":
			_select(owner.menu, key.get_slice("/", 1).to_int())
		"hour-route":
			owner._close()
			owner.world.hours.guide(_chosen)
		"hour-visit":
			if _can_visit():
				owner._close()
				owner.world.hours.visit(_chosen)
		"hour-exit":
			owner._close()
			owner.world.hours.guide_exit()
		_:
			return false
	return true


func press(owner: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down or action not in [&"up", &"down", &"left", &"right"]:
		return false
	var page: SchoolMenu = owner.menu
	page.navigate(action)
	if page.focused.begins_with("hour-room/"):
		_select(page, page.focused.get_slice("/", 1).to_int())
	return true


func _centre(index: int) -> Vector2:
	var col: int = index % HourPlan.COLUMNS
	var row: int = HourPlan.TIMES.size() - 1 - HourPlan.row(index)
	return _chart.position + Vector2(col + 0.5, row + 0.5) * _cell


func _passage(page: SchoolMenu, first: int, second: int) -> void:
	var a: Vector2 = _centre(first)
	var b: Vector2 = _centre(second)
	var lights: Array[int] = player.save.hour_lights
	var tint: Color = page.MINT if first in lights and second in lights else page.GOLD
	page.draw_line(a, b, NIGHT, 6, true)
	page.draw_line(a, b, Color(tint, 0.8), 2.2, true)
	if a.distance_to(b) >= 70:
		badge(page, a.lerp(b, 0.5), 3.8, tint)


## A few halls have a unique sign. Draw the same miniature on the map
## and inside the clock face, like the other crests on a 24-unit plate.
func _emblem(page: SchoolMenu, index: int, at: Vector2, width: float, tint: Color) -> void:
	var symbol: String = EMBLEMS[index]
	if symbol not in ["kettle", "clock", "balloon", "lyre"]:
		page.icon(symbol, at, width, tint)
		return
	page.draw_set_transform(at, 0, Vector2.ONE * (width / 24))
	var shade := Color(tint, 0.24)
	match symbol:
		"kettle":
			page.draw_circle(Vector2(0, 3), 6.7, shade, true, -1, true)
			page.draw_arc(Vector2(0, 3), 6.7, 0, TAU, 28, tint, 1.6, true)
			page.draw_arc(Vector2(0, -2.4), 6, PI, TAU, 22, tint, 1.6, true)
			page.draw_line(Vector2(-5, -2), Vector2(5, -2), tint, 1.6, true)
			page.draw_circle(Vector2(0, -5), 1.4, tint, true, -1, true)
			page.draw_polyline(PackedVector2Array([
				Vector2(-6, 6), Vector2(-11, -2), Vector2(-8, -2), Vector2(-6, 0)
			]), tint, 1.6, true)
			page.draw_arc(Vector2(7, 2), 3.5, -PI * 0.58, PI * 0.58, 18, tint, 1.6, true)
			badge(page, Vector2(0, 3.5), 3.4, tint)
		"clock":
			page.draw_circle(Vector2(0, 1.6), 8.6, shade, true, -1, true)
			page.draw_arc(Vector2(0, 1.6), 8.6, 0, TAU, 32, tint, 1.6, true)
			page.draw_arc(Vector2(0, -9), 2, 0, TAU, 16, tint, 1.4, true)
			page.draw_polyline(PackedVector2Array([
				Vector2(-4, -1), Vector2(0, 2), Vector2(3.5, -3)
			]), tint, 1.8, true)
			page.draw_circle(Vector2(0, 2), 1.5, tint, true, -1, true)
		"balloon":
			page.draw_circle(Vector2(0, -3.2), 7.1, shade, true, -1, true)
			page.draw_arc(Vector2(0, -3.2), 7.1, 0, TAU, 32, tint, 1.6, true)
			for side: int in [-1, 1]:
				page.draw_polyline(PackedVector2Array([
					Vector2(0, -10), Vector2(side * 3, -5),
					Vector2(side * 3, 0), Vector2(side, 4)
				]), tint, 1.3, true)
				page.draw_line(Vector2(side * 5, 2), Vector2(side * 2, 7), tint, 1.4, true)
			page.draw_rect(Rect2(-2.5, 7, 5, 3.4), tint)
		"lyre":
			page.draw_arc(Vector2.ZERO, 7.5, 0, PI, 24, tint, 2, true)
			for side: int in [-1, 1]:
				page.draw_line(Vector2(side * 7.5, 0), Vector2(side * 9, -9), tint, 2, true)
				page.draw_circle(Vector2(side * 9, -9), 1.8, tint, true, -1, true)
			page.draw_line(Vector2(-9, -5), Vector2(9, -5), tint, 1.7, true)
			for x: int in [-4, 0, 4]:
				page.draw_line(Vector2(x, -5), Vector2(x, 6), tint, 1.4, true)
			page.draw_line(Vector2(-5, 10), Vector2(5, 10), tint, 2, true)
	page.draw_set_transform(Vector2.ZERO)


func _room(page: SchoolMenu, index: int, radius: float) -> void:
	var key: String = "hour-room/%d" % index
	var at: Vector2 = _centre(index)
	var selected: bool = index == _chosen
	var lit: bool = index in player.save.hour_lights
	var tint: Color = page.MINT if lit else GLOW[HourPlan.row(index)]
	var fill: Color = NIGHT.lerp(tint, 0.19)
	if selected:
		fill = page.GOLD
		tint = page.GOLD
	var rim: Color = page.PAPER if page.highlighted(key) else tint
	page.draw_circle(at, radius + 3.5, NIGHT, true, -1, true)
	page.draw_circle(at, radius, fill, true, -1, true)
	page.draw_arc(at, radius + 1.5, 0, TAU, 48, rim, 2.2 if selected else 1.2, true)
	if selected:
		page.draw_arc(at, radius + 4.5, 0, TAU, 48, Color(tint, 0.45), 1.4, true)
	_emblem(page, index, at, radius * 1.39, page.DARK if selected else tint)
	var marker: float = clampf(radius * 0.37, 6.5, 11)
	if lit:
		var check: Vector2 = at + Vector2(0.8, 0.74) * radius
		page.draw_circle(check, marker + 1.7, NIGHT, true, -1, true)
		page.draw_circle(check, marker, page.MINT, true, -1, true)
		page.icon("done", check, marker * 1.6, NIGHT)
	if index == _here:
		var pin: Vector2 = at - Vector2(0.8, 0.74) * radius
		page.draw_circle(pin, marker + 2.4, NIGHT, true, -1, true)
		pinpoint(page, pin, player.world.traveller.yaw, marker)
	var touch: Vector2 = _cell.min(Vector2.ONE * (radius * 2 + 19))
	page.hit(key, Rect2(at - touch / 2, touch))


func _plan(page: SchoolMenu, area: Rect2) -> void:
	var legend: float = 68 if area.size.x > 442 else 0
	_chart = area.grow_individual(-legend, 0, 0, 0)
	_cell = _chart.size / Vector2(HourPlan.COLUMNS, HourPlan.TIMES.size())
	for row: int in range(HourPlan.TIMES.size()):
		var y: float = _centre(row * HourPlan.COLUMNS).y - _cell.y * 0.5
		var strip := Rect2(area.position.x, y + 2, area.size.x, _cell.y - 4)
		page.frame(strip, Color(GLOW[row], 0.093), Color(GLOW[row], 0.2), 13)
		if legend:
			var label := Rect2(strip.position, Vector2(legend, strip.size.y))
			page.words(label, HourPlan.TIMES[row], 15, GLOW[row], page.BOLD)
	for id: int in range(_links.size()):
		if _links[id] & NorthPlan.EAST:
			_passage(page, id, id + 1)
		if _links[id] & NorthPlan.NORTH:
			_passage(page, id, id + HourPlan.COLUMNS)
	var radius: float = minf(32, minf(_cell.x, _cell.y) * 0.329)
	for id: int in range(_links.size()):
		_room(page, id, radius)


func _dial(page: SchoolMenu, area: Rect2) -> void:
	var at: Vector2 = area.get_center()
	var radius: float = minf(area.size.y * 0.38, 57)
	var gold: Color = GLOW[HourPlan.row(_chosen)]
	page.draw_circle(at, radius, NIGHT, true, -1, true)
	page.draw_arc(at, radius, 0, TAU, 64, gold, 1.5, true)
	for index: int in range(HourPlan.NAMES.size()):
		var angle: float = index * TAU / HourPlan.NAMES.size() - PI * 0.5
		var tick: Vector2 = Vector2.from_angle(angle)
		var mark: Vector2 = at + tick * radius * 0.83
		if index in player.save.hour_lights:
			badge(page, mark, radius * 0.123, page.MINT)
		else:
			page.draw_line(mark, mark + tick * radius * 0.09, gold, 1.6, true)
	_emblem(page, _chosen, at, radius * 1.16, gold)


func _detail(page: SchoolMenu, area: Rect2) -> void:
	var status: String = HourPlan.TIMES[HourPlan.row(_chosen)]
	if _chosen == _here:
		status += " · Вы здесь"
	var lit: bool = _chosen in player.save.hour_lights
	if lit:
		status += " · Огонёк зажжён"
	var label: float = 22 if area.size.y > 105 else 17
	var main: float = 32 if area.size.y > 84 else 24
	var dial: float = area.size.y - main - 2 * label
	if dial >= 64:
		_dial(page, Rect2(area.position, Vector2(area.size.x, dial)))
	var gap: float = 0 if dial >= 64 else maxf(0, dial * 0.5)
	var bottom: float = area.end.y - gap
	var width: float = area.size.x
	var title := Rect2(area.position.x, bottom - main - label, width, main)
	var game := Rect2(title.position.x, title.end.y, width, label)
	if dial >= 0:
		var note := Rect2(title.position.x, title.position.y - label, width, label)
		page.words(note, status, label * 0.78, page.MINT if lit else page.GOLD, page.BOLD)
	page.words(title, HourPlan.NAMES[_chosen], main * 0.76, page.PAPER, page.DISPLAY)
	page.words(game, HourGames.title(_chosen), label * 0.84, GLOW[HourPlan.row(_chosen)], page.BOLD)


func _buttons(page: SchoolMenu, area: Rect2, columns: int) -> void:
	var gap: float = 7 if not tight else 5
	var rows: int = floori(4.0 / columns)
	var width: float = (area.size.x + gap) / columns
	var height: float = (area.size.y + gap) / rows
	var short: bool = width < 128
	var symbols: Array[String] = ["compass", "spark", "left", "hourglass"]
	var labels: Array[String] = ["Показать путь", "Перенестись", "К выходу пешком", "Под лестницу"]
	if short:
		labels = ["Путь", "Перенос", "К двери", "Выйти"]
	var keys: Array[String] = ["hour-route", "hour-visit", "hour-exit", "hour-leave"]
	for i: int in range(4):
		var grid := Vector2(i % columns, floori(float(i) / columns))
		var start: Vector2 = area.position + grid * Vector2(width, height)
		var cell := Rect2(start, Vector2(width - gap, height - gap))
		var font: int = 13 if short else 15 if small else 17
		if i == 1 and not _can_visit():
			var locked: bool = player.save.hour_lights.size() < JUMP_AT
			var message: String = "Перенос с 5 огнями" if locked else "Зажги огонёк"
			if short:
				message = "5 огней" if locked else "Не горит"
			page.words(cell.grow(-2), message, font - 1, Color("cfc3d9"), page.BOLD)
		else:
			var icon: String = symbols[i] if width >= 176 else ""
			page.button(keys[i], cell, labels[i], i == 0, icon, font)


func paint(page: SchoolMenu) -> void:
	var count: int = player.save.hour_lights.size()
	var caption: String = "Огни часов · %d из %d" % [count, HourPlan.NAMES.size()]
	var tall: bool = page.size.y > page.size.x
	layout(page, Vector2(970, 752 if tall else 625), caption)
	var space: float = 8 if small else 18
	if inner.size.x > 470 and inner.size.x > inner.size.y * 1.17:
		var width: float = clampf(inner.size.x * 0.36, 185, 278)
		var buttons: float = clampf(inner.size.y * 0.57, 178, 224)
		var side := Rect2(inner.end.x - width, inner.position.y, width, inner.size.y)
		_plan(page, inner.grow_individual(0, 0, -width - space, 0))
		_detail(page, side.grow_individual(0, 0, 0, -buttons - space))
		_buttons(page, Rect2(side.position.x, side.end.y - buttons, width, buttons), 1)
	else:
		var tiny: bool = inner.size.y < 329
		var buttons: float = 40 if tiny else 90 if small else 102
		var detail: float = clampf(inner.size.y * 0.21, 43, 95)
		var height: float = inner.size.y - detail - space - buttons
		_plan(page, Rect2(inner.position, Vector2(inner.size.x, height)))
		_detail(page, Rect2(inner.position.x, inner.position.y + height, inner.size.x, detail))
		var foot := Rect2(inner.position.x, inner.end.y - buttons, inner.size.x, buttons)
		_buttons(page, foot, 4 if tiny else 2)
