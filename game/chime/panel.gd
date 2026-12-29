class_name ChimePanel
extends RefCounted

const VILLAIN: String = "Барон Тишины"


static func draw(game: BellQuest, page: SchoolMenu) -> void:
	var duel: EchoDuel = game.duel
	_heading(page, game)
	if duel:
		_show_duel(page, duel, game.story.stage.save.player)
	elif game.question == 3:
		_dialogue(
			page,
			"Чернила ожили!",
			"На записке проступил Круг камней. Из-за озера донёсся знакомый смех. Скорее туда!",
			"К Кругу камней"
		)
	else:
		var riddle: Dictionary = ChimeStory.data.riddles[game.question]
		var hint: String = riddle.hint if game.mistake else "Ответь звоном одного из трёх колоколов"
		_choices(page, str(riddle.text), hint, game.story.stage.save.player, null)
		page.button("regular", Rect2(10, 11, 119, 40), "Мелодии", false, "bells", 15)


static func _heading(page: SchoolMenu, game: BellQuest) -> void:
	var duel: EchoDuel = game.duel
	var width: float = minf(page.size.x - 32, 488)
	if not duel:
		width = minf(width, page.size.x - 215)
	var x: float = (page.size.x - width) * 0.5
	if not duel and x < 142:
		x = 142
	var ribbon: Rect2 = Rect2(x, 10, width, 45)
	var at: Vector2 = ribbon.get_center()
	var label: String = VILLAIN if duel and duel.phase != EchoDuel.Phase.WON else ChimeStory.TITLE
	page.frame(ribbon, page.INK, page.EDGE, 20, 1, 7)
	var count: int = duel.hits if duel else game.question
	var total: int = EchoDuel.REFLECTIONS if duel else 3
	var width_icon: float = clampf(width * 0.042, 13, 22)
	var score: float = total * width_icon + 16
	var lives: float = width_icon * 3 + 16 if duel else 0
	if not duel and width < 265:
		lives = 0
		score = width
		width_icon = width * 0.25
	else:
		page.words(
			ribbon.grow_individual(-lives, 0, -score, 0), label, 20, page.PAPER, page.DISPLAY
		)
	for i: int in range(total):
		var spot: Vector2 = Vector2(ribbon.end.x - 9 - width_icon * (total - i - 0.5), at.y)
		page.icon(
			"star8" if duel else "bells",
			spot,
			minf(21, width_icon - 2),
			page.GOLD if i < count else Color("626897")
		)
	if duel:
		for i: int in range(3):
			var spot: Vector2 = Vector2(ribbon.position.x + 9 + width_icon * (i + 0.5), at.y)
			page.icon(
				"heart",
				spot,
				width_icon - 2,
				Color("ff89a6") if i < 3 - duel.misses else Color("655477")
			)
	page.button("back", Rect2(page.size.x - 54, 11, 41, 41), "", false, "cross")


static func _show_duel(page: SchoolMenu, duel: EchoDuel, slot: int) -> void:
	match duel.phase:
		EchoDuel.Phase.CHALLENGE:
			_dialogue(
				page,
				"Слышишь, как я смеюсь?",
				"Смех Феликса уже в моих часах. К утру замолчит вся школа! Хочешь меня остановить? Отрази пять заклинаний. Выбирай тот же знак, что летит в тебя.",
				"К бою!",
				true
			)
		EchoDuel.Phase.CHARGE:
			_choices(page, "Барон колдует…", "Приготовься отразить знак", slot, duel)
		EchoDuel.Phase.ATTACK:
			_choices(
				page,
				str(ChimeStory.data.tones[duel.symbol].name),
				"Выбери такой же знак",
				slot,
				duel
			)
		EchoDuel.Phase.HURT:
			var shape: String = str(ChimeStory.data.tones[duel.symbol].name)
			_choices(
				page,
				"Щит треснул",
				"Это " + shape.to_lower() + ". Смотри на знак в центре чар.",
				slot,
				duel
			)
		EchoDuel.Phase.COUNTER:
			_choices(
				page,
				"Отражено!",
				"В цель · %d из %d" % [duel.hits, EchoDuel.REFLECTIONS],
				slot,
				duel
			)
		EchoDuel.Phase.LOST:
			_dialogue(
				page,
				"Чары пробили щит",
				"Теперь ты знаешь его секрет. Выбери такой же знак до того, как он долетит до тебя.",
				"Ещё раз",
				true
			)
		EchoDuel.Phase.VANISH:
			page.words(
				Rect2(10, page.size.y - 71, page.size.x - 20, 44),
				"Заклятие рассыпается…",
				28,
				page.PAPER,
				page.DISPLAY,
				HORIZONTAL_ALIGNMENT_CENTER,
				true
			)
		EchoDuel.Phase.WON:
			_dialogue(
				page,
				"Тишина разбита!",
				"Из треснувших часов вылетел золотой бубенчик. Внутри звенит смех Феликса!",
				"Вернуть смех"
			)


static func _dialogue(
	page: SchoolMenu, headline: String, line: String, primary: String, fight: bool = false
) -> void:
	var short: bool = page.size.y < 495
	var width: float = minf(page.size.x - 27, 624)
	var point: int = 16 if short or width < 505 else 18
	var rows: float = (
		page.TEXT.get_multiline_string_size(line, HORIZONTAL_ALIGNMENT_CENTER, width - 40, point).y
	)
	var height: float = rows + (111 if short else 135)
	var card: Rect2 = Rect2(
		(page.size.x - width) * 0.5, page.size.y - height - (9 if short else 22), width, height
	)
	page.frame(card, page.INK, page.GOLD, 22, 1, 10, true)
	var box: Rect2 = card.grow_individual(-20, -8, -20, 0)
	page.words(Rect2(box.position, Vector2(box.size.x, 34)), headline, 27, page.GOLD, page.DISPLAY)
	page.lines(
		box.grow_individual(0, -39, 0, 0),
		line,
		point,
		page.PAPER,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	var y: float = card.end.y - (55 if short else 68)
	var span: float = minf(box.size.x, 417)
	var x: float = card.get_center().x - span / 2
	var h: float = 43 if short else 48
	if fight:
		page.button("fight", Rect2(x, y, span * 0.57 - 5, h), primary, true, "wand", 17)
		page.button(
			"close", Rect2(x + span * 0.57 + 5, y, span * 0.43 - 5, h), "Уйти", false, "left", 16
		)
	else:
		page.button("toward", Rect2(x, y, span, h), primary, true, "right")


static func _choices(
	page: SchoolMenu, text: String, hint: String, slot: int, duel: EchoDuel
) -> void:
	var short: bool = page.size.y < 490
	var width: float = minf(page.size.x - 24, 618)
	var height: float = 118 if short else 156
	var left: float = roundf((page.size.x - width) * 0.5)
	var card: Rect2 = Rect2(left, page.size.y - height - (10 if short else 20), width, height)
	page.frame(card, page.INK, page.EDGE, 20, 1, 12)
	var live: bool = not duel or duel.phase == EchoDuel.Phase.ATTACK
	var accent: Color = page.GOLD
	if duel and live:
		accent = ChimeStory.tint(duel.symbol)
		var bar: Rect2 = Rect2(
			left + 10, card.position.y - 8, (width - 20) * (1 - duel.travel()), 4
		)
		page.frame(bar, accent)
	var headline: Rect2 = Rect2(left + 12, card.position.y + 7, width - 24, 26 if short else 34)
	if width < 448 and text.length() > 30:
		page.lines(headline, text, 14, accent, page.BOLD, HORIZONTAL_ALIGNMENT_CENTER)
		headline.size.y += 9
	else:
		page.words(headline, text, 20 if short else 25, accent, page.DISPLAY)
	page.words(
		Rect2(left + 12, headline.end.y, width - 24, 22), hint, 15 if short else 17, page.PAPER
	)
	var labels: PackedStringArray = PackedStringArray(
		["1", "2", "3"] if slot == 0 else ["[", "]", "\\"]
	)
	var w: float = (width - 40) / 3
	var h: float = 41 if short else 60
	for i: int in range(3):
		var entry: Dictionary = ChimeStory.data.tones[i]
		var tint: Color = Color.from_string(str(entry.color), page.PAPER)
		var rect: Rect2 = Rect2(left + 12 + i * (w + 8), card.end.y - h - 12, w, h)
		var key: String = "tone/%d" % i
		var focus: bool = page.highlighted(key)
		var fill: Color = Color(tint, 0.27 if focus else 0.083)
		page.frame(rect, fill, page.PAPER if focus else Color(tint, 0.69), 15, 2 if focus else 1)
		var center: Vector2 = rect.get_center()
		var icon_size: float = 25 if short else 34
		var point: Vector2 = Vector2(rect.position.x + icon_size * 0.88, center.y)
		page.icon(str(entry.icon), point if w > 124 else center, icon_size, tint)
		var label: Rect2 = rect.grow_individual(-icon_size * 1.52, 0, -21, 0)
		if w > 124:
			page.words(label, str(entry.name), 16, page.PAPER, page.BOLD)
		page.words(Rect2(rect.end.x - 23, center.y - 11, 19, 22), labels[i], 14, tint, page.BOLD)
		page.hit(key, rect)
