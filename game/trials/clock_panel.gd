class_name ClockPanel
extends RefCounted

const COLORS: Array[Color] = [Color("5bbcff"), Color("ffc455"), Color("ff739b")]
const SYMBOLS: Array[String] = ["snow", "star8", "heart"]


static func draw(page: GameOverlay, trial: ClockTrial) -> void:
	var size: Vector2 = page.size
	var center: float = size.x * 0.5
	var width: float = minf(360, size.x - 24)
	var short: bool = size.y < 505
	var height: float = 43 if short else 63
	var top: float = 12 if size.x > 1050 else 76
	if size.x <= 1050 and page.controls.device >= 0:
		top = 95
	var bounds: Rect2 = Rect2(center - width * 0.5, top, width, height)
	var label: String
	var tint: Color = page.PAPER
	match trial.place:
		"hall":
			var rest: float = maxf(0, ClockTrial.SECONDS - trial.elapsed)
			label = "Книги   %d / 5       %02d:%02d" % [trial.count, 0, ceili(rest)]
			if rest < 7:
				tint = Color("ff9b83")
		"stars":
			if trial.lifted and trial.aligned():
				tint = page.MINT
				label = "Отпусти сейчас!"
			elif trial.lifted and trial.height > ClockTrial.HEIGHTS[mini(trial.level, 2)] + 0.096:
				label = "Отпусти и начни снова"
			else:
				label = "Удерживай заклинание"
			label += "    %d / 3" % trial.level
		"bells":
			label = "Слушай" if trial.demonstration > 0 else "Твоя очередь"
			label += "   ·   Мелодия %d из 3" % mini(3, trial.level + 1)
			_keyboard(page, trial)
	if trial.won:
		label = "Печать получена!"
		tint = page.MINT
	page.frame(bounds, page.INK, page.EDGE, 16, 1, 7)
	if not short:
		page.words(
			Rect2(bounds.position + Vector2(4, 3), Vector2(width - 8, 25)),
			ClockTrial.NAMES[trial.place],
			19,
			page.GOLD,
			page.DISPLAY
		)
	var bottom: float = bounds.end.y - (height if short else 35)
	page.words(
		Rect2(bounds.position.x + 15, bottom, width - 30, height if short else 30.0),
		label,
		16,
		tint,
		page.BOLD
	)
	page.hit("trial_help", bounds)
	if trial.place == "stars":
		_gauge(page, trial, bounds.end.y + 8)


static func _keyboard(page: GameOverlay, trial: ClockTrial) -> void:
	var center: float = page.size.x * 0.5
	var cell: float = minf(66, (page.size.x - 98) / 4)
	var bottom: float = page.size.y - 74 if page.size.x > 530 else page.size.y - 142
	if page.touch_mode and page.size.x <= 530 and page.size.y > 460:
		bottom = page.size.y - 213
	for i: int in range(3):
		var r: Rect2 = Rect2(center + (i - 1.5) * cell - 18, bottom, cell - 7, 50)
		var impact: bool = trial.highlight == i
		var room: TrialRoom = page.stage.clock.room
		if room and room.targets.size() > i:
			impact = impact or room.targets[i].impulse < 0.21
		page.frame(r, COLORS[i] if impact else page.INK, COLORS[i], 14, 2 if impact else 1, 7)
		page.icon(SYMBOLS[i], r.get_center() - Vector2(0, 6), 24, page.INK if impact else COLORS[i])
		page.words(
			Rect2(r.position + Vector2(0, 31), Vector2(r.size.x, 16)),
			str(i + 1),
			13,
			page.INK if impact else page.PAPER,
			page.BOLD
		)
		page.hit("note/" + str(i), r)
	var replay: Rect2 = Rect2(center + cell * 1.5 - 15, bottom + 3, 43, 43)
	page.button("replay", replay, "", false, "switch")


static func _gauge(page: GameOverlay, trial: ClockTrial, top: float) -> void:
	var width: float = minf(268, page.size.x - 42)
	var left: float = (page.size.x - width) * 0.5
	var rect: Rect2 = Rect2(left, top, width, 9)
	page.frame(rect, page.INK, page.EDGE, 5)
	var mark: float = ClockTrial.HEIGHTS[mini(trial.level, 2)]
	var band: Rect2 = Rect2(left + (mark - 0.096) * width, top, width * 0.192, 9)
	page.frame(band, page.MINT if trial.aligned() else page.GOLD, Color.TRANSPARENT, 5)
	var moon: Vector2 = Vector2(left + trial.height * width, top + 4.5)
	page.draw_circle(moon, 8, page.INK)
	page.draw_circle(moon, 6, page.PAPER)


static func result(menu: SchoolMenu, save: Progress, trial: ClockTrial) -> void:
	var all: bool = trial.won and save.seals.size() == 3
	var title: String = "Время вышло"
	var body: String = "Поймано книг — %d из 5. Попробуй ещё раз!" % trial.count
	if trial.won:
		title = "Часы пробили полночь" if all else "Печать получена"
		body = (
			"Три печати собраны. Во дворе тебя ждут Эстель и праздничный салют."
			if all
			else "Печати лунных часов · %d из 3" % save.seals.size()
		)
		if trial.place == "hall":
			body += ("\nВремя  %.2f с     Рекорд  %.2f с" % [trial.elapsed, save.record]).replace(
				".", ","
			)
	menu.open("result", title, ClockTrial.NAMES[trial.place], body)
	if trial.won:
		menu.add(
			"to/yard" if all else "map",
			"Во двор к салюту" if all else "Карта долины",
			"yard" if all else "map",
			"",
			true
		)
		menu.add("trial", "Сыграть снова", trial.place)
	else:
		menu.add("trial", "Попробовать ещё раз", trial.place, "", true)
		menu.add("map", "Карта долины", "map")
	menu.add("close", "Остаться здесь", "right")
