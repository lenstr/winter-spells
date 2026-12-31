class_name Pastime
extends SchoolActivity

const Art = preload("res://game/castle/pastime_art.gd")
const READY: float = 0.465
const BURNT: float = 0.77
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
const PROMPTS: Array[String] = [
	"Испеки печенье по заказу из чайной.",
	"Открывай письма по два. Найди четыре пары одинаковых гербов.",
	"Повтори узор слева. Выбирай веточки от центра к краю.",
	"Поворачивай зеркала, чтобы луч солнца зажёг звезду."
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
			note = "Открой первое письмо"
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
	if shown.size() == 1:
		note = "Найди такой же герб"
		return false
	if cards[shown[0]] != cards[shown[1]]:
		note = "Запомни гербы и открой другое письмо"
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


func _ready_to_serve() -> bool:
	var level: float = needle()
	return level >= READY and level <= BURNT


func _order(page: SchoolMenu, index: int) -> bool:
	if index < 6 and not baking:
		if index < 3:
			selected.x = index
			note = "Теперь выбери начинку"
		else:
			selected.y = index - 3
			note = "Теперь выбери форму"
		if selected.x >= 0 and selected.y >= 0:
			note = "Сверь с заказом и отправь в печь"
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
			note = "Достань печенье на золотой полоске"
		return false
	if _ready_to_serve():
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
	var size: int = 14 if short else 16 if box.size.x < 390 else 18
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
		if baking and _ready_to_serve():
			page.lines(writing, "Пора доставать!", size, page.MINT, page.BOLD, HORIZONTAL_ALIGNMENT_CENTER)
		else:
			page.lines(writing, note, size - 1, page.GOLD, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER)


func _bakery(page: SchoolMenu, zone: Rect2, short: bool) -> void:
	var line: String = ORDERS[request.x] + " · " + ORDERS[request.y + 3].to_lower()
	var label := Rect2(zone.position, Vector2(zone.size.x, 30 if short else 48))
	page.frame(label, Color("f5d399"), Color("a96d45"), 12)
	var slot: float = label.size.y * 0.88
	var centre: Vector2 = label.get_center()
	Art.treat(page, Vector2(label.position.x + slot * 0.69, centre.y), slot, request.x)
	Art.treat(page, Vector2(label.end.x - slot * 0.69, centre.y), slot, request.y + 3)
	var title: Rect2 = label.grow_individual(-slot * 1.28, 0, -slot * 1.28, 0)
	page.words(title, line, 17 if short else 22, page.DARK, page.DISPLAY)
	var bottom: float = 34 if short else 46
	var area: Rect2 = zone.grow_individual(0, -label.size.y - 6, 0, -bottom - 6)
	if baking:
		_kiln(page, area)
	else:
		var step := Vector2(area.size.x / 3, area.size.y / 2)
		for i: int in range(6):
			var at: Vector2 = area.position + Vector2(i % 3, floori(i / 3.0)) * step
			_choice(page, Rect2(at, step).grow(-3), i)
	var valid: bool = selected.x >= 0 and selected.y >= 0
	var action := Rect2(zone.position.x, zone.end.y - bottom, zone.size.x, bottom)
	page.button("turn/6", action, "Достать" if baking else "В печь", valid)
	if not valid:
		page.hits.erase("turn/6")


func _choice(page: SchoolMenu, rect: Rect2, item: int) -> void:
	var key: String = "turn/%d" % item
	var chosen: bool = (selected.x if item < 3 else selected.y) == item % 3
	var edge: Color = page.MINT if chosen else page.GOLD if page.highlighted(key) else page.EDGE
	var fill := Color("244752") if chosen else Color("42304b") if item < 3 else Color("2c3352")
	page.frame(rect, fill, edge, 12, 2 if chosen or page.highlighted(key) else 1)
	var title: Rect2 = rect.grow(-3)
	var width: float = minf(rect.size.x * 0.72, rect.size.y - 36)
	var at := Vector2(rect.get_center().x, rect.get_center().y - 11)
	if width < 32 and rect.size.x > 118:
		width = minf(40, rect.size.y - 4)
		at = Vector2(rect.position.x + width * 0.6 + 4, rect.get_center().y)
		title = title.grow_individual(-width - 4, 0, -6, 0)
	else:
		title.position.y = rect.end.y - 27
		title.size.y = 23
	if width >= 19:
		var bounce: float = sin(age * 3.5) * 1.6 if chosen else 0
		Art.treat(page, at + Vector2.UP * bounce, width, item)
	else:
		title = rect
	page.words(title, ORDERS[item], 15 if rect.size.x < 120 else 17, page.PAPER, page.BOLD)
	if chosen:
		page.icon("done", Vector2(rect.end.x - 12, rect.position.y + 12), 15, page.MINT)
	page.hit(key, rect)


func _kiln(page: SchoolMenu, area: Rect2) -> void:
	var level: float = needle()
	var height: float = minf(24, area.size.y * 0.22)
	var oven: Rect2 = area.grow_individual(0, -3, 0, -height - 24)
	Art.oven(page, oven, request, level, age)
	var gauge := Rect2(area.position.x + 14, area.end.y - height - 9, area.size.x - 28, height)
	page.frame(gauge, Color("b24633"), page.EDGE, 9)
	var start: float = gauge.position.x + gauge.size.x * READY
	var bar := Rect2(start, gauge.position.y, gauge.size.x * (BURNT - READY), height)
	page.frame(bar, Color("ffc54b"), page.GOLD, 4)
	var x: float = gauge.position.x + gauge.size.x * level
	var now: bool = _ready_to_serve()
	var pin := Rect2(x - 3, gauge.position.y - 6, 6, height + 12)
	page.frame(pin, page.MINT if now else Color.WHITE, Color("462343"), 3)
	if now:
		badge(page, Vector2(x, pin.position.y), 8, page.MINT)


func _archive(page: SchoolMenu, zone: Rect2) -> void:
	var width: float = minf(zone.size.x / 4, zone.size.y * 0.43)
	var height: float = minf(width * 1.43, zone.size.y / 2)
	var origin: Vector2 = zone.get_center() - Vector2(width * 2, height)
	for i: int in range(8):
		var pos: Vector2 = origin + Vector2(i % 4 * width, floori(i / 4.0) * height)
		var rect := Rect2(pos, Vector2(width, height))
		var key: String = "turn/%d" % i
		var paired: bool = i in matched
		var open: bool = i in shown or paired
		if not paired:
			page.hit(key, rect)
		var paper: Rect2 = rect.grow(-6)
		if page.highlighted(key):
			page.frame(rect.grow(-1), Color("ffdd9640"), page.GOLD, 12, 2)
		if i in shown:
			paper.position.y -= 2.8 + 1.1 * sin(age * 4)
		Art.letter(page, paper, cards[i] if open else "", paired)


func _snowflake(page: SchoolMenu, zone: Rect2) -> void:
	var cell: float = minf(zone.size.x / 5, 76)
	var area: Rect2 = zone.grow_individual(0, -21, 0, -52)
	var radius: float = minf(area.size.x * 0.204, area.size.y * 0.44)
	for side: int in [-1, 1]:
		var at: Vector2 = area.get_center() + Vector2(area.size.x * 0.246 * side, 0)
		var sample: bool = side < 0
		var label := Rect2(at.x - radius, at.y - radius * 1.11 - 25, radius * 2, 22)
		var tint := Color("86e4ff") if sample else page.GOLD
		page.words(label, "Образец" if sample else "Твой узор", 15, tint, page.BOLD)
		Art.crystal(page, at, radius, pattern if sample else twigs, not sample, age)
	for i: int in range(5):
		var x: float = zone.get_center().x + (i - 2.5) * cell
		var rect := Rect2(x + 3, zone.end.y - 44, cell - 6, 42)
		var on: bool = (twigs & (1 << i)) != 0
		page.button("turn/%d" % i, rect, "", on)
		var tint: Color = page.DARK if on else page.PAPER
		var centre: Vector2 = rect.get_center()
		page.words(Rect2(centre.x - 19, centre.y - 10, 18, 20), str(i + 1), 16, tint, page.BOLD)
		for k: int in range(5):
			var point := Vector2(centre.x + 8, centre.y + 12 - k * 6)
			if i == k:
				var tips := Vector2(5, 4)
				page.draw_polyline([point - tips, point, point + Vector2(5, -4)], tint, 2, true)
			else:
				page.draw_circle(point, 1.5, Color(tint, 0.53), true, -1, true)


func _sunrise(page: SchoolMenu, zone: Rect2) -> void:
	var cell: float = minf(zone.size.x / 3.9, zone.size.y / 3.13)
	var origin: Vector2 = zone.get_center() - Vector2(1.28, 1.5) * cell
	Art.glasshouse(page, zone, age)
	var places: Array[Vector2] = [Vector2(0.5, 2.5), Vector2(0.5, 0.5), Vector2(2.5, 0.5)]
	for index: int in range(places.size()):
		var at: Vector2 = origin + places[index] * cell
		var key: String = "turn/%d" % index
		page.hit(key, Rect2(at - Vector2.ONE * cell * 0.5, Vector2.ONE * cell))
		Art.mirror(page, at, cell, mirrors[index], page.highlighted(key))
	var target: Vector2 = origin + Vector2(2.5, 2.5) * cell
	var glow: float = (0.4 + sin(age * 2) * 0.06) * cell
	page.draw_circle(target, glow, Color("ffb44241"), true, -1, true)
	badge(page, target, cell * 0.37, page.GOLD, 8)
	badge(page, target, cell * 0.24, Color("fff9d8"))
	var sun := Vector2(-0.31, 2.5)
	var route: PackedVector2Array = [sun, places[0]]
	if not mirrors[0]:
		route.append(Vector2(0.5, 3))
	else:
		route.append(places[1])
		if mirrors[1]:
			route.append(places[2])
			route.append(Vector2(2.5, 0.0 if mirrors[2] else 2.5))
		else:
			route.append(Vector2(0, 0.5))
	for i: int in range(route.size()):
		route[i] = origin + route[i] * cell
	Art.beam(page, route, cell, age)
	Art.sun(page, route[0], cell, age)
