class_name SchoolHandbook
extends SchoolActivity

const KEYS: Array[Array] = [
	["Движение", "W A S D", "Стрелки"],
	["Камера", "Q и E", "Home и End"],
	["Бег и разгон", "Левый Shift", "/"],
	["Прыжок и подъём", "Пробел", "Правый Shift"],
	["Заклинание и спуск", "C", "Backspace"],
	["Действие и выбор", "F", "Enter"],
	["Идти по маршруту", "Держать G", "Держать L"],
	["Грифон", "B", "N"],
	["Метла и выход из матча", "X", "0"],
	["Защита", "1", "["],
	["Прорицание", "2", "]"],
	["Выбрать облик", "3", "\\"],
	["Карта", "M", "O"],
	["Дневник", "J", "Y"],
	["Календарь", "K", "I"],
	["Инвентарь", "Минус", "="],
	["Расписание", "T", "Z"],
	["Смена героя", "Tab", "U"],
	["Колокола", "1, 2, 3", "[  ]  \\"],
	["Повтор мелодии", "R", "Точка с запятой"],
	["Звук", "V", "Запятая"],
	["Фоторежим", "P", "Точка"],
	["Пауза и возврат", "Esc", "H"],
]
const PAD: Array[Array] = [
	["Движение", "Левый стик"],
	["Камера", "Правый стик"],
	["Бег и разгон", "LT / L2"],
	["Заклинание и спуск", "RT / R2"],
	["Прыжок и подъём", "A / крестик"],
	["Действие", "X / квадрат"],
	["Грифон", "Y / треугольник"],
	["Метла", "B / круг"],
	["Идти по маршруту", "Держать LB / L1"],
	["Инвентарь", "RB / R1"],
	["Карта", "Back / Share"],
	["Дневник", "Крестовина вниз"],
	["Выбор заклинания", "Крестовина влево, вправо"],
	["Выбранное заклинание", "Крестовина вверх"],
	["Колокола", "Вверх, влево, вправо"],
	["Смена героя", "Нажать левый стик"],
	["Фоторежим", "Нажать правый стик"],
	["Пауза", "Start / Options"],
	["Выбор в меню", "A / крестик"],
	["Назад в меню", "B / круг"],
]
const TOUCH: Array[Array] = [
	["Движение", "Потяни слева"],
	["Бег и разгон", "Стик до края"],
	["Поворот камеры", "Проведи по миру"],
	["Магия", "Коснись цели"],
	["Автоприцел", "Нажми на палочку"],
	["Прыжок", "Стрелка вверх"],
	["Действие", "Кнопка внизу"],
	["Путь", "Удерживай компас"],
	["Смена героя", "Портрет"],
	["Заклинания", "Панель внизу"],
	["Облик зверя", "Лапа, затем зверь"],
	["Грифон", "Крылья на панели"],
	["Полёт", "Стрелки высоты"],
	["Фоторежим", "Открой паузу"],
	["Увеличение снимка", "Разведи пальцы"],
	["Панель предметов", "Перетащи за край"],
]
const TABS: Array[String] = ["Клавиши", "Геймпад", "Касания"]
var selected: int = 0
var _row: float = 39
var _slot: int = 0


func _init(player: PlayerScreen) -> void:
	quiet = true
	_slot = player.save.player
	selected = 1 if player.controls.device >= 0 else 2 if player.ui.touch_mode else 0
	var menu: SchoolMenu = player.menu
	var subtitle: String = "" if PhoneGraphics.enabled else "Игрок %d" % (_slot + 1)
	menu.open("controls", "Управление", subtitle, "", "pause")
	menu.activity = self
	menu.reset_focus("help/%d" % selected)


func advance(_page: SchoolMenu, _delta: float) -> void:
	pass


func choose(player: PlayerScreen, key: String) -> bool:
	if not key.begins_with("help/"):
		return false
	selected = clampi(key.get_slice("/", 1).to_int(), 0, 2)
	player.menu.reset_focus("help/%d" % selected)
	return true


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down:
		return false
	match action:
		&"up", &"down":
			player.menu.scroll_by(_row * (1.0 if action == &"down" else -1.0))
		&"left", &"right":
			var next: int = posmod(selected + (1 if action == &"right" else -1), 3)
			choose(player, "help/%d" % next)
		_:
			return false
	return true


func paint(page: SchoolMenu) -> void:
	var area: Rect2 = sheet(page, Vector2(686, 725))
	var small: bool = area.size.x < 486
	var low: bool = area.size.y < 344
	var width: float = (area.size.x - 12) / 3
	for i: int in range(3):
		var place: Rect2 = Rect2(
			area.position + Vector2((width + 6) * i, 0), Vector2(width, 37 if low else 43)
		)
		page.button("help/%d" % i, place, TABS[i], i == selected, "", 14 if small else 17)
	var y: float = area.position.y + (44 if low else 55)
	var hint: String
	match selected:
		0:
			hint = "Буквы на английской раскладке. В одиночку работают и стрелки, Enter и I для инвентаря."
		1:
			if PhoneGraphics.enabled:
				hint = "В меню выбирай стиком или крестовиной."
			else:
				hint = "Один геймпад управляет вторым участником. Два подключённых одновременно идут по порядку. В меню выбирай стиком или крестовиной."
		2:
			hint = "Можно вести героя одной рукой и колдовать другой. Снимай палец с компаса, чтобы остановиться."
	if not low:
		var caption: Rect2 = Rect2(area.position.x + 6, y, area.size.x - 12, 80)
		y += (
			page.lines(
				caption,
				hint,
				13 if small else 15,
				Color("d8cde0"),
				page.TEXT,
				HORIZONTAL_ALIGNMENT_CENTER
			)
			+ 8
		)
	var both: bool = not PhoneGraphics.enabled and selected == 0 and area.size.x >= 461
	var list: Array[Array] = KEYS if selected == 0 else PAD if selected == 1 else TOUCH
	var half: float = (area.size.x - 9) * (0.42 if both else 0.51)
	var value_width: float = (area.size.x - 9 - half) / (2.0 if both else 1.0)
	var labels: Array[String] = ["Действие"]
	if both:
		labels.append("Игрок 1")
		labels.append("Игрок 2")
	else:
		labels.append(
			TABS[selected] if selected or PhoneGraphics.enabled else "Игрок %d" % (_slot + 1)
		)
	_draw_row(
		page, Rect2(area.position.x, y, area.size.x - 9, 28), half, value_width, labels, small, true
	)
	y += 30
	_row = 35 if small or low else 40
	var limit: float = area.end.y - y
	page.max_scroll = maxf(0, list.size() * _row - limit)
	page.scroll = clampf(page.scroll, 0, page.max_scroll)
	var cursor: float = y - page.scroll
	for i: int in range(list.size()):
		var source: Array = list[i]
		var line: Array[String] = [str(source[0]), str(source[1])]
		if both:
			line.append(str(source[2]))
		elif selected == 0:
			line[1] = str(source[1 + _slot])
		var box: Rect2 = Rect2(area.position.x, cursor, area.size.x - 9, _row - 1)
		if cursor >= y - 0.1 and box.end.y <= area.end.y + 0.1:
			if i % 2 == 0:
				page.frame(box, Color("ffffff0b"), Color.TRANSPARENT, 8)
			_draw_row(page, box, half, value_width, line, small, false)
		cursor += _row
	if page.max_scroll > 0:
		var track: Rect2 = Rect2(area.end.x - 4, y, 4, limit)
		var bar: float = maxf(18, limit * limit / (limit + page.max_scroll))
		var slide: float = (limit - bar) * page.scroll / page.max_scroll
		page.frame(track, Color("3e4764"), Color.TRANSPARENT, 2)
		page.frame(
			Rect2(track.position + Vector2.DOWN * slide, Vector2(4, bar)),
			page.GOLD,
			Color.TRANSPARENT,
			2
		)


func _draw_row(
	page: SchoolMenu,
	rect: Rect2,
	left: float,
	step: float,
	fields: Array[String],
	small: bool,
	heading: bool
) -> void:
	var at: Rect2 = Rect2(rect.position + Vector2(7, 0), Vector2(left - 9, rect.size.y))
	var point: int = 14 if small else 16
	page.words(
		at,
		fields[0],
		point,
		page.GOLD if heading else page.PAPER,
		page.BOLD if heading else page.TEXT,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	for i: int in range(1, fields.size()):
		var value: Rect2 = Rect2(
			rect.position.x + left + step * (i - 1), rect.position.y, step, rect.size.y
		)
		var colour: Color = (
			page.GOLD
			if heading
			else page.MINT if fields.size() == 2 or i - 1 == _slot else Color("cccbd1")
		)
		page.words(value, fields[i], point, colour, page.BOLD)
