class_name LessonSheet
extends SchoolActivity

const Art = preload("res://game/academy/lesson_art.gd")

var lesson: Lesson
var content_bottom: float = 0
var _art: Art
var _changed: float = -1


func _init(player: PlayerScreen, index: int) -> void:
	lesson = Lesson.new(index, player.save.day)
	_art = Art.new(index)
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
	if lesson.correct:
		_changed = age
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
	var portrait_rows: int = 1
	if not lesson.finished():
		if lesson.index == 0:
			portrait_rows = 3
		elif lesson.index == 1:
			portrait_rows = 2
	var zone: Rect2 = workbook(page, portrait_rows)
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
	if small and not short:
		rows = portrait_rows
		columns = ceili(float(lesson.choices.size()) / rows)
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
	var factor: float = clampf(minf(zone.size.x / 300.0, (zone.size.y - space) / 108.0), 0.38, 2.1)
	var origin: Vector2 = Vector2(zone.get_center().x - 150 * factor, zone.position.y + 11)
	page.draw_set_transform(origin, 0, Vector2.ONE * factor)
	_art.backdrop(page, age)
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
	if lesson.step == 0:
		Art.seed(page, age)
		return
	var growth: float = smoothstep(0, 0.43, age - _changed)
	var heights: Array[float] = [1, 21, 33, 40]
	var stem: float = lerpf(heights[lesson.step - 1], heights[lesson.step], growth)
	var top := Vector2(150 + 1.6 * sin(age * 2.7), 70 - stem)
	var path: PackedVector2Array = []
	for i: int in range(13):
		path.append(
			Vector2(150, 70).bezier_interpolate(
				Vector2(158, 70 - stem * 0.32), Vector2(143, 70 - stem * 0.68), top, i / 12.0
			)
		)
	page.draw_polyline(path, Color("18463e"), 4, true)
	page.draw_polyline(path, Color("94e896"), 2, true)
	Art.leaf(page, path[5], -1, clampf(stem / 30.0, 0.05, 1))
	Art.leaf(page, path[6], 1, clampf(stem / 27.0, 0.05, 1))
	if lesson.step > 1:
		var size: float = lerpf(0.64, 1, growth) if lesson.finished() else lerpf(0.1, 0.64, growth)
		Art.blossom(page, top, size, lesson.day)
	if lesson.finished():
		Art.bee(page, age)


func _rune(page: SpellPage) -> void:
	Art.candle(page, age)
	var points: PackedVector2Array = [Vector2.ZERO]
	var at := Vector2.ZERO
	var low := Vector2.ZERO
	var high := Vector2.ZERO
	for i: int in range(lesson.solution.size()):
		var axis: Vector2 = Lesson.AXES[lesson.solution[i]]
		at += axis * 24
		low = low.min(at)
		high = high.max(at)
		points.append(at)
		var center := Vector2(90 + i * 24, 91)
		var tint: Color = page.MINT if i < lesson.step else Color("b9aecb")
		if i == lesson.step:
			tint = page.GOLD
		page.draw_circle(center, 10.4, Color("221638"))
		page.draw_circle(center, 10.4, tint, false, 1, true)
		arrow(page, center, axis, 5.8, tint)
	var offset: Vector2 = Vector2(150, 40) - (low + high) * 0.5
	var tip: Vector2 = offset
	for i: int in range(1, points.size()):
		var start: Vector2 = offset + points[i - 1]
		var end: Vector2 = offset + points[i]
		page.draw_dashed_line(start, end, Color("a99fca"), 1.3, 3)
		if i <= lesson.step:
			var progress: float = smoothstep(0, 0.26, age - _changed) if i == lesson.step else 1.0
			tip = start.lerp(end, progress)
			page.draw_line(start, tip, Color("ffc95455"), 7, true)
			page.draw_line(start, tip, page.GOLD, 2.5, true)
	for i: int in range(points.size()):
		var color: Color = page.GOLD if i <= lesson.step else Color("c2baf4")
		badge(page, offset + points[i], 5.5, color)
	Art.wand(page, tip, age)


func _sky(page: SpellPage, origin: Vector2, factor: float) -> void:
	var positions: PackedVector2Array = []
	var levels: Array[float] = [61, 34, 77, 32, 59]
	for i: int in range(5):
		positions.append(Vector2(34 + i * 58, levels[i]))
	for i: int in range(1, lesson.step):
		var past: Vector2 = positions[lesson.solution[i - 1]]
		var next: Vector2 = positions[lesson.solution[i]]
		if i == lesson.step - 1:
			next = past.lerp(next, smoothstep(0, 0.3, age - _changed))
		page.draw_line(past, next, Color("ffe6ac55"), 6, true)
		page.draw_line(past, next, page.GOLD, 1.6, true)
	for i: int in range(5):
		var p: Vector2 = positions[i]
		var lit: bool = lesson.solution.find(i) < lesson.step
		Art.gem(page, p, lesson.counts[i], lit)
		if not lit:
			var rect := Rect2(origin + (p - Vector2.ONE * 25) * factor, Vector2.ONE * 50 * factor)
			page.hit("ray/" + str(i), rect)
	# Rasterize the letters at screen resolution, even in a large window.
	page.draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	var diameter: float = maxf(13, 18 * factor)
	for i: int in range(positions.size()):
		var centre: Vector2 = origin + positions[i] * factor
		var box := Rect2(centre - Vector2.ONE * diameter / 2, Vector2.ONE * diameter)
		page.words(box, lesson.choices[i], 13 * factor, Color.WHITE, page.BOLD)


func _wind(page: SpellPage) -> void:
	var heights: Array[int] = [0]
	for step: int in lesson.solution:
		heights.append(heights[-1] + step - 1)
	var baseline: float = 54 - (heights.min() + heights.max()) * 16.5
	var route: PackedVector2Array = []
	for i: int in range(heights.size()):
		var center := Vector2(27 + i * 41, baseline + heights[i] * 33)
		route.append(center)
		if i > 0 and i != lesson.step:
			Art.ring(page, center, i == lesson.step + 1, i < lesson.step, age)
	var at: Vector2 = route[lesson.step]
	if lesson.step > 0:
		var progress: float = smoothstep(0, 0.34, age - _changed)
		at = route[lesson.step - 1].lerp(at, progress)
		at.y -= 4.5 * sin(progress * PI)
	at.y += sin(age * 3) * 1.7
	Art.letter(page, at, age)
