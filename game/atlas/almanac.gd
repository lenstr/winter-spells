class_name SchoolAlmanac
extends IllustratedBook

## A draft belongs to this copy of the almanac. Closing a book never
## changes the day, the lessons or a pending lake challenge.
const MOTIFS: Array[String] = ["autumn", "snow", "spring", "summer"]
const VIEWS: Array[Texture2D] = [
	preload("res://assets/calendar/autumn.webp"),
	preload("res://assets/calendar/winter.webp"),
	preload("res://assets/calendar/spring.webp"),
	preload("res://assets/calendar/summer.webp")
]
var today: int
var draft: int
var month: int
var fixture: int
var confirm: String
var _double: bool


func _init(owner: PlayerScreen, invitation: bool = false) -> void:
	super(owner)
	today = player.save.day
	draft = FriendshipStory.DECEMBER if invitation else today
	var page: SchoolMenu = player.menu
	page.open("calendar", "Времена года", "Сегодня · " + School.date(today))
	page.activity = self
	_refresh(page, not invitation)


func _refresh(page: SchoolMenu, focus_month: bool) -> void:
	month = floori(draft / 7.0)
	fixture = School.MATCH_DAYS[month]
	confirm = "travel_day/%d" % draft if draft != today else ""
	page.description = "Квиддич · %s утром" % School.date(fixture)
	if _meeting():
		page.description = "Эмма ждёт у озера"
	page.entries.clear()
	page.hits.clear()
	for i: int in range(12):
		page.add("month/%d" % i, School.MONTHS[i])
	for i: int in range(month * 7, month * 7 + 7):
		page.add("day/%d" % i, School.date(i))
	if confirm:
		page.add(confirm, "Перейти · " + School.date(draft), "spark")
	var focus: String = "month/%d" % month if focus_month else confirm
	page.reset_focus(focus if focus else "day/%d" % draft)


func choose(owner: PlayerScreen, key: String) -> bool:
	var action: String = key.get_slice("/", 0)
	if action not in ["month", "day", "travel_day"]:
		return false
	if not owner.menu.has_action(key):
		return true
	var value: int = key.get_slice("/", 1).to_int()
	if action == "travel_day":
		return key != confirm
	draft = value * 7 + draft % 7 if action == "month" else value
	_refresh(owner.menu, action == "month")
	return true


func paint(page: SchoolMenu) -> void:
	_double = page.size.x < 540 and page.size.y > 366
	var dimensions: Vector2 = Vector2(855, 586)
	if _double:
		dimensions.y = 754
	layout(page, dimensions, page.subtitle)
	var columns: int = 2 if _double else 4
	var rows: int = 2 if _double else 1
	var spacing: float = 7 if small else 14
	var captions: float = 43 if tight else 62
	if inner.size.x < 430:
		captions += 14
	var numbers: float = 38 if tight else 48 if small else 63
	var travel: float = 34 if tight else 42 if small else 46
	var above: float = 5 if tight else 8
	var available: float = inner.size.y - numbers - captions - travel - above
	var extent: Vector2 = Vector2(
		(inner.size.x - spacing * (columns - 1)) / columns,
		(available - spacing * (rows - 1)) / rows
	)
	for i: int in range(4):
		var cell: Vector2 = Vector2(i % columns, floori(float(i) / columns))
		_season(page, i, Rect2(inner.position + cell * (extent + Vector2.ONE * spacing), extent))
	var y: float = inner.position.y + available + above
	_numbers(page, Rect2(inner.position.x, y, inner.size.x, numbers))
	_match(page, Rect2(inner.position.x, y + numbers, inner.size.x, captions))
	var width: float = minf(inner.size.x, 334)
	var jump: Rect2 = Rect2(inner.get_center().x - width * 0.5, inner.end.y - travel, width, travel)
	if confirm:
		page.button(
			confirm, jump, "Перейти · " + School.date(draft), true, "spark", 15 if small else 18
		)
	else:
		page.frame(jump, Color("090e20cb"), Color("ddc78963"), 13)
		page.words(jump, "Выбери месяц и число", 15 if small else 17, Color("d4d7e4"), page.BOLD)


func _season(page: SchoolMenu, index: int, rect: Rect2) -> void:
	var active: bool = floori(month / 3.0) == index
	var width: float = rect.size.x
	var row: float = clampf(rect.size.y * 0.21, 21, 39)
	row = minf(row, rect.size.y * 0.245)
	var painting: Rect2 = Rect2(rect.position, Vector2(width, rect.size.y - row * 3 - 5))
	var art: Texture2D = VIEWS[index]
	page.frame(rect, Color("0c1228bf"), Color.TRANSPARENT, 13)
	painting_at(page, art, painting, true)
	var caption: Rect2 = Rect2(
		painting.position.x,
		painting.end.y - minf(painting.size.y, 38),
		width,
		minf(painting.size.y, 38)
	)
	var start: float = maxf(painting.position.y, caption.position.y - 23)
	var shadow: PackedVector2Array = PackedVector2Array(
		[
			Vector2(painting.position.x, start),
			Vector2(painting.end.x, start),
			painting.end,
			Vector2(painting.position.x, painting.end.y)
		]
	)
	var fade: Color = Color("0c1228", 0.0)
	var base: Color = Color("0c1228", 0.96)
	page.draw_polygon(shadow, PackedColorArray([fade, fade, base, base]))
	var symbol: float = minf(minf(22, width * 0.17), caption.size.y * 0.67)
	var font_size: float = minf(minf(24, width * 0.207), caption.size.y * 0.8)
	var tint: Color = page.GOLD if active else page.PAPER
	var label: String = School.SEASON_NAMES[index]
	var size_x: float = (
		page.DISPLAY.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, roundi(font_size)).x
	)
	var offset: float = minf(size_x, width - symbol - 8) * 0.5 + symbol * 0.65
	page.icon(MOTIFS[index], caption.get_center() - Vector2(offset, 0), symbol, page.GOLD)
	page.words(
		caption.grow_individual(-symbol - 4, 0, 0, 0),
		label,
		font_size,
		tint,
		page.DISPLAY,
		HORIZONTAL_ALIGNMENT_CENTER,
		true
	)
	for j: int in range(3):
		var number: int = index * 3 + j
		var button: Rect2 = Rect2(
			rect.position.x + 4, painting.end.y + 2 + j * row, width - 8, row - 1
		)
		_month(page, button, number)
	var edge: Color = Color("f9b359") if active else Color("ad8d6958")
	page.frame(rect, Color.TRANSPARENT, edge, 10, 2 if active else 1)


func _month(page: SchoolMenu, rect: Rect2, number: int) -> void:
	var id: String = "month/%d" % number
	var selected: bool = month == number
	var focus: bool = page.highlighted(id)
	if selected or focus:
		page.frame(
			rect,
			Color("f7ad4d28") if selected else Color("f6ead61c"),
			page.GOLD if focus else Color.TRANSPARENT,
			8
		)
	var point: float = minf(17 if not small else 15, rect.size.y * 0.67)
	var tint: Color = page.GOLD if selected else page.PAPER
	var area: Rect2 = rect.grow_individual(-9, 0, -9, 0)
	page.words(area, School.MONTHS[number], point, tint, page.BOLD if selected else page.TEXT)
	if floori(today / 7.0) == number:
		badge(page, Vector2(rect.position.x + 7, rect.get_center().y), 4, page.GOLD)
		badge(page, Vector2(rect.end.x - 7, rect.get_center().y), 4, page.GOLD)
	page.hit(id, rect)


func _numbers(page: SchoolMenu, rect: Rect2) -> void:
	var step: float = minf(rect.size.x / 7, 62)
	var radius: float = minf(step * 0.407, minf(rect.size.y * 0.39, 21))
	var center: Vector2 = rect.get_center()
	for i: int in range(7):
		var day: int = month * 7 + i
		var id: String = "day/%d" % day
		var selected: bool = day == draft
		var focus: bool = page.highlighted(id)
		var at: Vector2 = center + Vector2(step * (i - 3), 0)
		var bright: bool = focus or day == today
		if selected:
			page.draw_circle(at, radius + 4, Color("ffd06823"))
		var fill: Color = Color("ffc86d") if selected else Color("293353" if focus else "101832d8")
		page.draw_circle(at, radius, fill, true, -1, true)
		var edge: Color = page.GOLD if bright else Color("d4a06994")
		page.draw_arc(
			at, radius + (2 if focus else 0), 0, TAU, 40, edge, 1.6 if bright else 1.0, true
		)
		var box: Rect2 = Rect2(at - Vector2.ONE * radius, Vector2.ONE * radius * 2)
		page.words(
			box,
			str(i + 1),
			minf(20, radius * 1.17),
			page.DARK if selected else page.PAPER,
			page.DISPLAY
		)
		if day == fixture:
			var dot: Vector2 = at + Vector2(0.79, -0.77) * radius
			var size: float = minf(11, radius * 0.58)
			page.draw_circle(dot, size, Color("0e1e33"))
			page.draw_arc(dot, size, 0, TAU, 32, page.MINT, 1, true)
			page.icon("broom", dot, size * 1.4, page.MINT)
		page.hit(id, Rect2(at - Vector2(step, rect.size.y) * 0.5, Vector2(step, rect.size.y)))


func _meeting() -> bool:
	return draft == FriendshipStory.DECEMBER and player.save.friendship.is_empty()


func _match(page: SchoolMenu, rect: Rect2) -> void:
	var title: Rect2 = Rect2(rect.position, Vector2(rect.size.x, 22))
	var text: String = page.description
	var title_size: int = 17 if small else 20
	var span: float = (
		page.DISPLAY.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, title_size).x
	)
	var motif: String = "heart" if _meeting() else "broom"
	page.icon(motif, title.get_center() - Vector2(12 + span * 0.5, 0), 19, page.MINT)
	page.words(title, text, title_size, page.MINT, page.DISPLAY)
	var detail: Rect2 = rect.grow_individual(0, -22, 0, 0)
	var directions: String = "Выйди на поле в первые 5 минут. Карта · Долина · Квиддич"
	if rect.size.x < 430:
		directions = "Выйди на поле в первые 5 минут.\nКарта · Долина · Квиддич"
	if _meeting():
		if player.save.lessons and draft != today:
			directions = "Начнётся новый день. Отметки об уроках обновятся."
		else:
			directions = "Утром матч. Поговори с Эммой у пристани на озере."
	page.lines(
		detail, directions, 12 if small else 14, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER
	)
