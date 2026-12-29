class_name LessonSheet
extends SchoolActivity

var lesson: Lesson
var content_bottom: float = 0


func _init(player: PlayerScreen, index: int) -> void:
	lesson = Lesson.new(index, player.save.day)
	player.controls.clear()
	player.world.traveller.cancel()
	player.menu.open("lesson", Lesson.TITLES[index])
	player.menu.activity = self
	player.menu.reset_focus("answer/0")


func choose(player: PlayerScreen, key: String) -> bool:
	if (not key.begins_with("answer/") and not key.begins_with("ray/")) or lesson.finished():
		return false
	var choice: int = key.get_slice("/", 1).to_int()
	if not lesson.answer(choice):
		player.menu.focus_action("answer/%d" % choice)
		player.sound.play("pages", 0.6)
	elif lesson.finished():
		if lesson.index not in player.save.lessons:
			player.save.lessons.append(lesson.index)
			player.context.ledger.store()
		player.world.effects.celebrate(player.world.traveller.hero.position)
		player.sound.play("seal")
		player.menu.reset_focus("schedule")
	else:
		player.sound.play("star", 0.76)
		player.menu.focus_action("answer/0")
	player.menu.queue_redraw()
	return true


func press(player: PlayerScreen, key: StringName, down: bool) -> bool:
	var number: int = String(key).to_int()
	if not down or number < 1 or number > lesson.choices.size():
		return false
	return choose(player, "answer/%d" % (number - 1))


func paint(page: SchoolMenu) -> void:
	var place: Dictionary = School.campus.places[lesson.index]
	var label: String = (
		"Урок пройден"
		if lesson.finished()
		else "Шаг %d из %d" % [lesson.step + 1, lesson.solution.size()]
	)
	page.subtitle = str(place.teacher) + "   ·   " + label
	var zone: Rect2 = sheet(page, Vector2(682, 529))
	var small: bool = zone.size.x < 438
	var short: bool = zone.size.y < 348
	var track_width: float = zone.size.x / lesson.solution.size()
	for i: int in range(lesson.solution.size()):
		var x: float = zone.position.x + i * track_width
		page.frame(
			Rect2(x + 2, zone.position.y, track_width - 4, 4),
			page.MINT if i < lesson.step else Color("534e6b"),
			Color.TRANSPARENT,
			2
		)
	var rows: int = 1
	var columns: int = lesson.choices.size()
	if small and (lesson.index == 0 or lesson.index == 1) and not short:
		columns = 1 if lesson.index == 0 else 2
		rows = ceili(float(lesson.choices.size()) / columns)
	var high: float = 45.0 if short else 49.0
	var line_size: int = 14 if short else 16 if small else 19
	var info_size: int = 13 if short else 15
	var prompt_height: float = (
		page
		. TEXT
		. get_multiline_string_size(
			lesson.question(), HORIZONTAL_ALIGNMENT_CENTER, zone.size.x, line_size
		)
		. y
	)
	# Reserve the longer hint even before a wrong answer. The buttons
	# remain in place when a child retries by touch.
	var feedback_height: float = (
		page
		. TEXT
		. get_multiline_string_size(
			lesson.hint(), HORIZONTAL_ALIGNMENT_CENTER, zone.size.x, info_size
		)
		. y
	)
	if lesson.message:
		feedback_height = maxf(
			feedback_height,
			(
				page
				. TEXT
				. get_multiline_string_size(
					lesson.message, HORIZONTAL_ALIGNMENT_CENTER, zone.size.x, info_size
				)
				. y
			)
		)
	var space: float = prompt_height + (44 if lesson.finished() else rows * high + feedback_height)
	space += 27 if short else 50
	var factor: float = clampf(minf(zone.size.x / 300.0, (zone.size.y - space) / 108.0), 0.38, 1.66)
	var origin: Vector2 = Vector2(zone.get_center().x - 150 * factor, zone.position.y + 11)
	page.draw_set_transform(origin, 0, Vector2.ONE * factor)
	match lesson.index:
		0:
			_bloom(page)
		1:
			_rune(page)
		2:
			_sky(page, origin, factor)
		3:
			_wind(page)
	page.draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	var cursor: float = origin.y + 108 * factor + (1 if short else 14)
	var question: Rect2 = Rect2(zone.position.x, cursor, zone.size.x, 71)
	cursor += page.lines(
		question, lesson.question(), line_size, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER
	)
	cursor += 8 if short else 15
	if lesson.finished():
		var w: float = zone.size.x * 0.5 - 5
		page.button(
			"schedule",
			Rect2(zone.position.x, cursor, w, 44),
			"Расписание",
			true,
			"academy" if w >= 132 else "",
			15
		)
		page.button(
			"close", Rect2(zone.get_center().x + 5, cursor, w, 44), "В класс", false, "right", 15
		)
		content_bottom = cursor + 44
		return
	var cell: float = zone.size.x / columns
	for i: int in range(lesson.choices.size()):
		var rect: Rect2 = Rect2(
			zone.position.x + (i % columns) * cell + 3,
			cursor + floori(float(i) / columns) * high,
			cell - 6,
			high - 5
		)
		var icon: String = "" if lesson.icons.is_empty() or cell < 158 else lesson.icons[i]
		var key: String = "answer/%d" % i
		var text: String = lesson.choices[i]
		if lesson.index == 1:
			page.button(key, rect, "" if cell < 93 else "    " + text, false, "", 15)
			var at: Vector2 = rect.get_center() if cell < 93 else rect.get_center() - Vector2(34, 0)
			arrow(page, at, Lesson.AXES[i], 8, page.GOLD)
		elif short and lesson.index == 0 and cell < 122:
			page.button(key, rect, "")
			var label_width: float = rect.size.x - 6
			var height: float = (
				page
				. BOLD
				. get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, label_width, 14)
				. y
			)
			var box: Rect2 = Rect2(
				rect.position.x + 3, rect.get_center().y - height * 0.5, label_width, height
			)
			page.lines(box, text, 14, page.PAPER, page.BOLD, HORIZONTAL_ALIGNMENT_CENTER)
		else:
			page.button(key, rect, text, false, icon, 14 if cell < 114 else 16)
	cursor += rows * high + 3
	content_bottom = cursor
	if lesson.message:
		var feedback: Rect2 = Rect2(zone.position.x, cursor, zone.size.x, 57)
		var tone: Color = page.MINT if lesson.correct else page.GOLD
		content_bottom += page.lines(
			feedback, lesson.message, info_size, tone, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER
		)


func _bloom(page: SpellPage) -> void:
	var colors: Array[Color] = [Color("ffc574"), Color("ad9bff"), Color("ff9fba")]
	var heights: Array[float] = [0, 24, 44, 55]
	var stem: float = heights[lesson.step]
	page.draw_colored_polygon(oval(Vector2(150, 99), Vector2(66, 5)), Color("06091899"))
	var pot: PackedVector2Array = PackedVector2Array(
		[Vector2(128, 74), Vector2(172, 74), Vector2(167, 96), Vector2(150, 99), Vector2(133, 96)]
	)
	page.draw_colored_polygon(pot, Color("924c44"))
	page.draw_polyline(pot, Color("f9ba80"), 1, true)
	page.frame(Rect2(123, 71, 54, 10), Color("bc714c"), Color("ffdaa3"), 4)
	badge(page, Vector2(150, 89), 6, page.GOLD)
	if lesson.step == 0:
		page.draw_colored_polygon(oval(Vector2(150, 68), Vector2(7, 4)), Color("e1cf9b"))
	else:
		var top: Vector2 = Vector2(150 + 1.6 * sin(age * 2.7), 80 - stem)
		var points: PackedVector2Array = PackedVector2Array()
		for i: int in range(12):
			points.append(
				Vector2(150, 78).bezier_interpolate(
					Vector2(144, 80 - stem * 0.32), Vector2(144, 80 - stem * 0.68), top, i / 11.0
				)
			)
		page.draw_polyline(points, page.MINT, 3, true)
		for side: int in [-1, 1]:
			var leaf: PackedVector2Array = oval(
				Vector2(145 + side * 16, 54 - side * 5), Vector2(21, 8), -side * 0.47
			)
			page.draw_colored_polygon(leaf, Color("79d6ac"))
			page.draw_polyline(leaf, Color("bafdd5"), 1, true)
		if lesson.step >= 2:
			var reach: float = 11 if lesson.finished() else 4
			for i: int in range(8):
				var angle: float = TAU * i / 8 + 0.07 * sin(age)
				var petal: PackedVector2Array = oval(
					top + Vector2(0, -reach).rotated(angle), Vector2(6, 4 + reach * 0.58), angle
				)
				page.draw_colored_polygon(petal, colors[lesson.day % 3])
				page.draw_polyline(petal, page.PAPER, 0.75, true)
			page.draw_circle(top, 5, Color("fffac2"))
	badge(page, Vector2(88, 45), 8 + sin(age * 2.5), page.GOLD)
	badge(page, Vector2(207, 65), 6, page.GOLD)


func _rune(page: SpellPage) -> void:
	var points: PackedVector2Array = [Vector2.ZERO]
	var at: Vector2 = Vector2.ZERO
	var low: Vector2 = Vector2.ZERO
	var high: Vector2 = Vector2.ZERO
	for i: int in range(lesson.solution.size()):
		var axis: Vector2 = Lesson.AXES[lesson.solution[i]]
		at += axis * 30
		low = low.min(at)
		high = high.max(at)
		points.append(at)
		var color: Color = (
			page.GOLD if i == lesson.step else (page.MINT if i < lesson.step else Color("a1a7be"))
		)
		arrow(page, Vector2(90 + i * 24, 96), axis, 7, color)
	var offset: Vector2 = Vector2(150, 40) - (low + high) * 0.5
	for i: int in range(points.size()):
		var p: Vector2 = offset + points[i]
		if i > 0:
			var from: Vector2 = offset + points[i - 1]
			if i <= lesson.step:
				page.draw_line(from, p, page.GOLD, 3.5, true)
			else:
				page.draw_dashed_line(from, p, Color("a8adcf"), 1.2, 3)
		page.draw_circle(
			p, 6 if i == lesson.step else 3, page.GOLD if i <= lesson.step else Color("908cb5")
		)


func _sky(page: SpellPage, origin: Vector2, factor: float) -> void:
	var positions: PackedVector2Array = []
	var levels: Array[float] = [65, 34, 72, 29, 60]
	for i: int in range(5):
		positions.append(Vector2(34 + i * 58, levels[i]))
	for i: int in range(1, lesson.step):
		page.draw_line(
			positions[lesson.solution[i - 1]],
			positions[lesson.solution[i]],
			Color("eac4fb"),
			1.5,
			true
		)
	for i: int in range(5):
		var p: Vector2 = positions[i]
		var outline: PackedVector2Array = star(lesson.counts[i], p, 21, 0.381)
		var lit: bool = lesson.solution.find(i) < lesson.step
		page.draw_colored_polygon(outline, Color("ffe396") if lit else Color("57417f"))
		outline.append(outline[0])
		page.draw_polyline(outline, page.PAPER if lit else Color("dec4ff"), 1.5, true)
		page.words(
			Rect2(p - Vector2.ONE * 8, Vector2.ONE * 16),
			lesson.choices[i],
			12,
			page.DARK if lit else page.PAPER,
			page.BOLD
		)
		if not lit:
			page.hit(
				"ray/" + str(i),
				Rect2(origin + (p - Vector2.ONE * 24) * factor, Vector2.ONE * 48 * factor)
			)


func _wind(page: SpellPage) -> void:
	var heights: Array[int] = [0]
	for step: int in lesson.solution:
		heights.append(heights[-1] + step - 1)
	var low: int = heights.min()
	var high: int = heights.max()
	var baseline: float = 54 - (low + high) * 16.5
	for i: int in range(low, high + 1):
		var y: float = baseline + i * 33
		page.draw_dashed_line(Vector2(0, y), Vector2(300, y), Color("acdaf933"), 1, 4)
	for i: int in range(heights.size()):
		var center: Vector2 = Vector2(24 + i * 42, baseline + heights[i] * 33)
		var next: bool = i == lesson.step + 1
		var tint: Color = (
			page.GOLD if next else (page.MINT if i <= lesson.step else Color("6c819c"))
		)
		page.draw_polyline(oval(center, Vector2(10, 13)), tint, 3.0 if next else 1.6, true)
		if i == lesson.step:
			var shape: PackedVector2Array = [
				center + Vector2(-17, -12),
				center + Vector2(19, 0),
				center + Vector2(-17, 12),
				center + Vector2(-11, 0)
			]
			page.draw_colored_polygon(shape, page.PAPER)
			page.draw_colored_polygon(
				PackedVector2Array([shape[3], shape[1], center + Vector2(-12, 7)]), Color("cea16b")
			)
