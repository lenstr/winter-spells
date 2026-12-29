class_name Pastime
extends SchoolActivity

const TITLES: Array[String] = [
	"Печенье на заказ", "Почтовые печати", "Ледяное кружево", "Луч рассвета"
]
const GIFTS: Array[String] = [
	"Медовое сердечко", "Марка с совой", "Вечная снежинка", "Осколок рассвета"
]
const ICONS: Array[String] = ["heart", "letter", "snow", "star8"]
const CLUES: Array[String] = [
	"За зимним садом на втором этаже спят зеркальные створки. Их разбудит солнечный зайчик.",
	"В коридоре за мастерской карт замёрз проход в тайник. Послушай, как поют сосульки.",
	"Эта снежинка не растает даже летом.",
	"Теперь у тебя с собой кусочек утреннего солнца."
]
const ORDERS: Array[String] = ["Луна", "Звёздочка", "Сердце", "Мёд", "Корица", "Вишня"]
const STAMPS: Array[String] = ["sleep", "star8", "heart", "honey", "cinnamon", "cherry"]
const PROMPTS: Array[String] = [
	"Испеки печенье по заказу из чайной.",
	"Открой письма и найди четыре пары одинаковых печатей.",
	"Повтори узор слева. Кнопки добавляют веточки на все шесть лучей от центра к краю.",
	"Направь луч солнца к звезде. Нажимай на зеркала, чтобы их повернуть."
]
var id: int
var note: String
var selected: Vector2i = Vector2i(-1, -1)
var request: Vector2i
var baking: bool = false
var cards: Array[String] = ["wing", "forest", "stars", "shell", "wing", "forest", "stars", "shell"]
var shown: Array[int] = []
var matched: Array[int] = []
var pattern: int = 0
var twigs: int = 0
var mirrors: Array[bool] = [false, false, true]


func _init(player: PlayerScreen, choice: int) -> void:
	id = choice
	match id:
		0:
			request = Vector2i(randi_range(0, 2), randi_range(0, 2))
			note = "Выбери форму и начинку"
		1:
			cards.shuffle()
		2:
			var bits: Array[int] = [1, 2, 4, 8, 16]
			bits.shuffle()
			pattern = bits[0] | bits[1] | bits[2]
	player.controls.clear()
	player.world.traveller.cancel()
	player.menu.open("pastime", TITLES[id], player.world.traveller.location)
	player.menu.activity = self
	player.menu.reset_focus("turn/0")


func _finish(player: PlayerScreen) -> void:
	if not player.save.souvenirs.has(id):
		player.save.souvenirs.append(id)
		player.context.ledger.store()
	player.sound.play("seal")
	player.world.effects.celebrate(player.world.traveller.hero.position)
	player.menu.open("gift", GIFTS[id], "Новый сувенир", CLUES[id])
	player.menu.add("close", "Продолжить", ICONS[id], "", true)
	player.menu.add("again/" + str(id), "Ещё раз", "switch")
	player.menu.add("inventory", "В инвентарь", "satchel")


func _card(page: SchoolMenu, index: int) -> bool:
	if index in matched:
		return false
	if shown.size() == 2:
		shown.clear()
	if index in shown:
		return false
	shown.append(index)
	if shown.size() == 2:
		if cards[shown[0]] != cards[shown[1]]:
			note = "Запомни печати и открой следующее письмо"
			return false
		matched.append_array(shown)
		shown.clear()
		for position: int in range(cards.size()):
			if position not in matched:
				page.focus_action("turn/%d" % position)
				break
	note = "Собрано пар · %d / 4" % (matched.size() >> 1)
	return matched.size() == 8


func needle() -> float:
	return pingpong(age / 1.85, 1.0) * 0.98


func _order(page: SchoolMenu, index: int) -> bool:
	if index < 6 and not baking:
		if index < 3:
			selected.x = index
		else:
			selected.y = index - 3
		note = (
			"Теперь можно печь!"
			if selected.x >= 0 and selected.y >= 0
			else "Выбери форму и начинку"
		)
		return false
	if index != 6:
		return false
	if not baking:
		if selected.x != request.x:
			note = "Сверь форму с заказом"
		elif selected.y != request.y:
			note = "Проверь начинку"
		else:
			page.focus_action("turn/6")
			age = 0.0
			baking = true
			note = "Достань, когда стрелка будет на золотой полоске"
		return false
	if needle() >= 0.465 and needle() <= 0.77:
		return true
	note = "Попробуй ещё раз. Поймай золотую полоску!"
	return false


func choose(player: PlayerScreen, key: String) -> bool:
	if not key.begins_with("turn/"):
		return false
	var index: int = key.get_slice("/", 1).to_int()
	var done: bool = false
	player.sound.play("star", 0.48, 0.86 + minf(4, index) * 0.1)
	match id:
		0:
			done = _order(player.menu, index)
		1:
			done = _card(player.menu, index)
		2:
			twigs ^= 1 << index
			done = twigs == pattern
		3:
			mirrors[index] = not mirrors[index]
			done = mirrors[0] and mirrors[1] and not mirrors[2]
	if done:
		_finish(player)
	player.menu.queue_redraw()
	return true


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down:
		return false
	var index: int = String(action).to_int() - 1
	if index >= 0 and player.menu.hits.has("turn/%d" % index):
		return choose(player, "turn/%d" % index)
	return false


func paint(page: SchoolMenu) -> void:
	var box: Rect2 = sheet(page, Vector2(638, 554))
	var short: bool = box.size.y < 318
	var size: int = 14 if short else 18
	var height: float = page.lines(
		box, PROMPTS[id], size, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER
	)
	var pad: float = 6 if short else 16
	var footer: float = 0 if id >= 2 else (35 if short else 54)
	var zone: Rect2 = box.grow_individual(0, -height - pad, 0, -footer)
	match id:
		0:
			_bakery(page, zone, short)
		1:
			_archive(page, zone)
		2:
			_snowflake(page, zone)
		3:
			_sunrise(page, zone)
	if not note.is_empty():
		var writing: Rect2 = Rect2(box.position.x, box.end.y - footer + 5, box.size.x, footer)
		page.lines(writing, note, size - 1, page.GOLD, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER)


func _bakery(page: SchoolMenu, zone: Rect2, short: bool) -> void:
	var line: String = ORDERS[request.x] + " · " + ORDERS[request.y + 3].to_lower()
	var label: Rect2 = Rect2(zone.position, Vector2(zone.size.x, 29 if short else 45))
	page.frame(label, Color("3c2a43"), page.EDGE, 13)
	page.icon("letter", label.get_center() - Vector2(98, 0), 21)
	page.words(label, line, 18 if short else 24, page.GOLD, page.DISPLAY)
	var bottom: float = 33 if short else 46
	var area: Rect2 = zone.grow_individual(0, -label.size.y - 6, 0, -bottom - 6)
	if baking:
		var gauge: Rect2 = Rect2(
			area.position.x + 14, area.get_center().y - 14, area.size.x - 28, 28
		)
		page.frame(gauge, Color("c14a32"), page.EDGE, 9)
		var bar: Rect2 = Rect2(
			gauge.position.x + gauge.size.x * 0.48, gauge.position.y, gauge.size.x * 0.29, 28
		)
		page.frame(bar, Color("ffc54b"), page.GOLD, 4)
		var pos: Vector2 = gauge.position + Vector2(gauge.size.x * needle(), -7)
		page.frame(Rect2(pos, Vector2(6, 42)), Color.WHITE, Color("71465c"), 3)
	else:
		var width: float = area.size.x / 3
		var h: float = area.size.y / 2
		for i: int in range(6):
			var x: float = area.position.x + (i % 3) * width
			var y: float = area.position.y + floori(i / 3.0) * h
			var rect: Rect2 = Rect2(x, y, width, h).grow(-3)
			var key: String = "turn/%d" % i
			var chosen: bool = (selected.x if i < 3 else selected.y) == i % 3
			page.frame(
				rect,
				Color("64405b") if chosen else Color("273252"),
				page.GOLD if chosen or page.highlighted(key) else page.EDGE,
				12,
				2 if chosen else 1
			)
			if h > 53:
				var pos: Vector2 = rect.get_center() - Vector2(0, 10)
				page.icon(STAMPS[i], pos, minf(50, h - 36))
			var at: Vector2 = rect.get_center()
			if h > 53:
				at.y = rect.end.y - 16
			page.words(
				Rect2(at - Vector2(rect.size.x / 2, 11), Vector2(rect.size.x, 22)),
				ORDERS[i],
				14 if short else 17,
				page.PAPER,
				page.BOLD
			)
			page.hit(key, rect)
	var valid: bool = selected.x >= 0 and selected.y >= 0
	var action: Rect2 = Rect2(zone.position.x, zone.end.y - bottom, zone.size.x, bottom)
	page.button("turn/6", action, "Достать" if baking else "В печь", valid)
	if not valid:
		page.hits.erase("turn/6")


func _archive(page: SchoolMenu, zone: Rect2) -> void:
	var cell: float = minf(zone.size.x / 4, zone.size.y / 2.2)
	var origin: Vector2 = zone.get_center() - Vector2(cell * 2, cell * 1.1)
	for i: int in range(8):
		var pos: Vector2 = origin + Vector2(i % 4 * cell, floori(i / 4.0) * cell * 1.1)
		var rect: Rect2 = Rect2(pos, Vector2(cell, cell * 1.1)).grow(-4)
		var lit: bool = i in shown or i in matched
		var key: String = "turn/%d" % i
		var color: Color = Color("314164") if lit else Color("7c3b52")
		var edge: Color = (
			page.MINT if i in matched else (page.GOLD if page.highlighted(key) else page.EDGE)
		)
		page.frame(rect, color, edge, 11, 2 if page.highlighted(key) else 1)
		page.frame(rect.grow(-6), Color.TRANSPARENT, Color(edge, 0.33), 8)
		page.icon(cards[i] if lit else "letter", rect.get_center(), cell * 0.46, edge)
		if i not in matched:
			page.hit(key, rect)


func _snowflake(page: SchoolMenu, zone: Rect2) -> void:
	var cell: float = minf(zone.size.x / 5, 76)
	var r: float = minf(zone.size.x * 0.205, (zone.size.y - 46) * 0.44)
	for side: int in [-1, 1]:
		var origin: Vector2 = zone.get_center() + Vector2(zone.size.x * 0.244 * side, -21)
		var bits: int = twigs if side > 0 else pattern
		var color: Color = page.GOLD if side > 0 else Color("a6e2ff")
		page.draw_arc(origin, r * 0.18, 0, TAU, 32, color, 2, true)
		for j: int in range(6):
			var aim: Vector2 = Vector2.DOWN.rotated(j * PI / 3)
			var edge: Vector2 = aim.orthogonal()
			page.draw_line(origin, origin + aim * r, color, 2.4, true)
			badge(page, origin + aim * r * 0.92, r * 0.097, color)
			for k: int in range(5):
				if bits & (1 << k):
					var base: Vector2 = origin + aim * r * (0.31 + 0.12 * k)
					for turn: int in [-1, 1]:
						page.draw_line(
							base, base + (aim + edge * 1.2 * turn) * r * 0.104, color, 2.3, true
						)
	for i: int in range(5):
		var x: float = zone.get_center().x + (i - 2.5) * cell
		page.button(
			"turn/%d" % i,
			Rect2(x + 3, zone.end.y - 44, cell - 6, 42),
			str(i + 1),
			(twigs & (1 << i)) != 0
		)


func _sunrise(page: SchoolMenu, zone: Rect2) -> void:
	var cell: float = minf(zone.size.x / 3.82, zone.size.y / 3.05)
	var origin: Vector2 = zone.get_center() - Vector2.ONE * cell * 1.5
	var obstacles: Array[int] = [6, 0, 2]
	for i: int in range(9):
		var index: int = obstacles.find(i)
		var pos: Vector2 = origin + Vector2(i % 3 * cell, floori(i / 3.0) * cell)
		var rect: Rect2 = Rect2(pos, Vector2.ONE * cell).grow(-3)
		var key: String = "turn/%d" % index
		var edge: Color = page.GOLD if page.highlighted(key) else page.EDGE
		page.frame(rect, Color("35496a") if index >= 0 else Color("111a32"), edge, 10)
		if index >= 0:
			page.hit(key, rect)
			var angle: Vector2 = Vector2(1, -1 if mirrors[index] else 1) * cell * 0.25
			var a: Vector2 = rect.get_center() - angle
			var b: Vector2 = rect.get_center() + angle
			page.draw_line(a, b, Color("91c2f6"), cell * 0.09, true)
			page.draw_line(a, b, Color.WHITE, cell * 0.025, true)
		if i == 8:
			page.icon("star8", rect.get_center(), cell * 0.61, page.GOLD)
	var beam: PackedVector2Array = [Vector2(0, 2.5), Vector2(0.5, 2.5)]
	if not mirrors[0]:
		beam.append(Vector2(0.5, 3))
	else:
		beam.append(Vector2(0.5, 0.5))
		if mirrors[1]:
			beam.append(Vector2(2.5, 0.5))
			beam.append(Vector2(2.5, 0.0 if mirrors[2] else 2.5))
		else:
			beam.append(Vector2(0, 0.5))
	for i: int in range(beam.size()):
		beam[i] = origin + beam[i] * cell
	page.icon("summer", beam[0] - Vector2(0.18 * cell, 0), cell * 0.38, page.GOLD)
	page.draw_polyline(beam, Color("ffc35152"), 10, true)
	page.draw_polyline(beam, Color("ffe994"), 3.5, true)
