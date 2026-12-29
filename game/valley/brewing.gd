class_name Brewing
extends SchoolActivity

## Every kettle belongs to one camera. Only the resulting medal and
## sky preference outlive this activity.
var recipe: Recipe = Recipe.new()
var _world: Stage
var _page: SchoolMenu
var _hud: GameOverlay
var _finger: int = -42
var _node_size: float = 22
var _points: Dictionary[int,Vector2] = {}
var _wiggle: float = 0


func _init(player: PlayerScreen) -> void:
	player.controls.clear()
	_world = player.world
	_page = player.menu
	_hud = player.ui
	_page.open("craft", "Северное сияние")
	_page.activity = self
	_page.reset_focus("vial/0")
	_hud.hide()
	_world.buildings.crafting(true)
	_world.sound.play("pages", 0.48)


func rest() -> void:
	_finger = -42


func finish() -> void:
	rest()
	_world.buildings.crafting(false)
	_hud.show()


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	_wiggle = maxf(0, _wiggle - delta)
	_world.buildings.show_formula(delta)


func choose(_player: PlayerScreen, key: String) -> bool:
	var index: int = key.get_slice("/", 1).to_int()
	if key.begins_with("vial/"):
		_apply(recipe.select(index))
	elif key.begins_with("rune/"):
		_apply(recipe.trace(index))
	else:
		return false
	return true


func press(_player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down:
		return false
	var digit: int = String(action).to_int()
	if digit < 1 or digit > 9:
		return false
	if recipe.phase == Recipe.Phase.TRACE:
		_apply(recipe.trace(digit))
	elif digit <= 3:
		_apply(recipe.select(digit - 1))
	return true


func captures_pointer(key: String) -> bool:
	return recipe.phase == Recipe.Phase.TRACE and (key.begins_with("rune/") or key.is_empty())


func sample(index: int, _key: String, down: bool, point: Vector2, previous: Vector2) -> void:
	if _finger != -42 and _finger != index:
		return
	_finger = index if down else -42
	if not down or recipe.phase != Recipe.Phase.TRACE:
		return
	# A fast touch may jump over a target between two events. Count the
	# missing intersections in stroke order, including a repeated first dot.
	var start: Vector2 = previous
	while recipe.phase == Recipe.Phase.TRACE and _points.has(recipe.next()):
		var target: Vector2 = _points[recipe.next()]
		var nearest: Vector2 = start
		if point != start:
			nearest = Geometry2D.get_closest_point_to_segment(target, start, point)
		if nearest.distance_to(target) > _node_size:
			break
		_apply(recipe.trace(recipe.next()))
		start = nearest
		if start == point:
			break


func _apply(result: Recipe.Result) -> void:
	match result:
		Recipe.Result.WAIT:
			return
		Recipe.Result.MISTAKE:
			_world.sound.play("pages", 0.41, 0.72)
			_wiggle = 0.3
		Recipe.Result.SELECTED:
			_world.buildings.infuse(School.color(recipe.current().colour))
			_world.sound.play("star", 0.67)
			_page.focus_action("rune/%d" % recipe.next())
		Recipe.Result.POINT:
			_world.sound.play("star", 0.34, 0.81 + 0.12 * recipe.progress)
			_page.focus_action("rune/%d" % recipe.next())
		Recipe.Result.STAGE:
			_world.buildings.infuse(SpellPage.MINT)
			_world.sound.play("seal", 0.59, 1.14)
			_page.reset_focus("vial/0")
			rest()
		Recipe.Result.COMPLETE:
			_world.buildings.infuse(Color("b09aff"))
			_world.save.aurora = true
			_world.errands.award("brew", "Северное сияние")
			_world.context.ledger.store()
			_world.quality()
			_page.reset_focus("to/lake")
			rest()
	_page.queue_redraw()


func paint(page: SchoolMenu) -> void:
	var wide: bool = page.size.aspect() > 1.18
	var tiny: bool = page.size.y < 465
	var margin: float = 10 if tiny else 21
	var width: float = minf(434, page.size.x - 2 * margin)
	if wide:
		width = minf(width, maxf(315, page.size.x * 0.42))
	var height: float = minf(486, page.size.y - 2 * margin)
	if not wide:
		height = minf(height, maxf(322, page.size.y * 0.58))
	if recipe.phase != Recipe.Phase.TRACE:
		height = minf(height, 391 if recipe.phase == Recipe.Phase.INGREDIENT else 318)
	var x: float = page.size.x - width - margin if wide else (page.size.x - width) / 2
	var y: float = (page.size.y - height) * 0.5 if wide else page.size.y - height - margin
	var frame: Rect2 = Rect2(x + _wiggle * 14 * cos(79 * _wiggle), y, width, height)
	page.frame(frame, Color("141932ef"), Color("eac783"), 25, 1.3, 18, true)
	page.frame(frame.grow(-6), Color.TRANSPARENT, Color("e6ad7145"), 20, 1, 0, true)
	var pad: float = 17 if tiny or width < 368 else 24
	var box: Rect2 = frame.grow(-pad)
	var size: float = 23 if tiny else 31
	var top: Rect2 = Rect2(box.position, Vector2(box.size.x - 38, size * 1.25))
	page.words(top, page.title, size, page.PAPER, page.DISPLAY, HORIZONTAL_ALIGNMENT_LEFT)
	page.button("back", Rect2(box.end.x - 34, box.position.y, 34, 34), "×", false, "", 22)
	var done: int = recipe.step + (1 if recipe.phase == Recipe.Phase.COMPLETE else 0)
	var bar: float = (box.size.x - 14) / 3
	for i: int in range(3):
		var fill: Color = page.MINT if i < done else page.GOLD if i == done else Color("495479")
		page.frame(Rect2(box.position.x + i * (bar + 7), top.end.y + 8, bar, 3), fill)
	var body: Rect2 = box.grow_individual(0, -top.size.y - 21, 0, 0)
	match recipe.phase:
		Recipe.Phase.INGREDIENT:
			_bottles(page, body, tiny)
		Recipe.Phase.TRACE:
			_constellation(page, body, tiny)
		Recipe.Phase.COMPLETE:
			_complete(page, body)


func _bottles(page: SchoolMenu, box: Rect2, tiny: bool) -> void:
	var hint: String = "Выберите ингредиент" if not recipe.mistakes else "Ещё раз"
	var color: Color = page.GOLD
	if recipe.mistakes > 1:
		hint = "Подсказка · " + str(recipe.current().name)
		color = page.MINT
	page.words(Rect2(box.position, Vector2(box.size.x, 25)), hint, 16, color, page.BOLD)
	var text: Rect2 = box.grow_individual(-2, -32, -2, 0)
	var paragraph: float = page.lines(
		text,
		str(recipe.current().riddle),
		16 if tiny else 19,
		page.PAPER,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	var y: float = text.position.y + paragraph + (7 if tiny else 14)
	var w: float = (box.size.x - 16) / 3
	for i: int in range(3):
		var item: Dictionary = Recipe.ingredients[i]
		var key: String = "vial/%d" % i
		var active: bool = page.highlighted(key)
		var tile: Rect2 = Rect2(box.position.x + i * (w + 8), y, w, box.end.y - y)
		var accent: Color = School.color(item.colour)
		page.frame(
			tile,
			Color(accent, 0.13 if active else 0.045),
			page.GOLD if active else Color(accent, 0.39),
			15,
			2 if active else 1
		)
		var icon_size: float = minf(w * 0.72, (tile.size.y - 48) * 0.79)
		var center: Vector2 = tile.get_center() + Vector2.UP * (19 + sin(age * 2.7 + i) * 2)
		if icon_size > 12:
			page.icon("vial-" + str(item.key), center, icon_size, Color.WHITE, true)
		var name_box: Rect2 = Rect2(tile.position.x + 2, tile.end.y - 44, w - 4, 38)
		page.lines(
			name_box,
			str(item.name).replace(" ", "\n"),
			14 if w < 100 else 16,
			page.PAPER,
			page.BOLD,
			HORIZONTAL_ALIGNMENT_CENTER
		)
		page.words(
			Rect2(tile.position.x + 3, tile.position.y + 6, 21, 19),
			str(i + 1),
			14,
			page.GOLD,
			page.BOLD
		)
		page.hit(key, tile)


func _constellation(page: SchoolMenu, box: Rect2, tiny: bool) -> void:
	var heading: String = "Руна «%s»" % recipe.current().rune
	page.words(
		Rect2(box.position, Vector2(box.size.x, 26)),
		heading,
		20 if tiny else 24,
		page.GOLD,
		page.DISPLAY
	)
	var bottom: Rect2 = Rect2(box.position.x, box.end.y - 22, box.size.x, 22)
	page.words(bottom, "Веди по звёздам или нажимай цифры", 15, page.PAPER)
	var area: Rect2 = box.grow_individual(-5, -28, -5, -22)
	var spacing: float = minf(area.size.x / 3.3, area.size.y / 3.0)
	var radius: float = spacing * 0.21
	_node_size = spacing * 0.388
	var center: Vector2 = area.get_center()
	var path: PackedVector2Array = []
	var past: PackedVector2Array = []
	var reached: Dictionary[int,bool] = {}
	_points.clear()
	for i: int in range(recipe.pattern().size()):
		var n: int = School.integer(recipe.pattern()[i])
		var relative: Vector2 = Vector2((n - 1) % 3 - 1, floori((n - 1) / 3.0) - 1)
		var point: Vector2 = center + relative * Vector2(spacing * 1.08, spacing)
		_points[n] = point
		path.append(point)
		if i < recipe.progress:
			past.append(point)
			reached[n] = true
	page.draw_arc(center, spacing * 1.36, 0, TAU, 82, Color("ffc07154"), 1, true)
	page.draw_polyline(path, Color("ffe6aa94"), 2, true)
	if past.size() > 1:
		page.draw_polyline(past, page.MINT, 3.8, true)
	for n: int in _points:
		var point: Vector2 = _points[n]
		var key: String = "rune/%d" % n
		var lit: bool = recipe.next() == n
		var tint: Color = page.GOLD if lit else page.MINT if reached.has(n) else Color("adb1d2")
		if lit:
			page.draw_circle(
				point, radius * (1.71 + 0.17 * sin(age * 4.52)), Color(tint, 0.24), true, -1, true
			)
		if page.highlighted(key):
			page.draw_circle(point, radius * 1.42, tint, false, 1.55, true)
		badge(page, point, radius * (1.33 if lit else 1.0), tint, 8)
		page.words(
			Rect2(point.x + radius * 0.78, point.y - radius - 8, 20, 20),
			str(n),
			16,
			tint,
			page.BOLD
		)
		page.hit(key, Rect2(point - Vector2.ONE * _node_size, Vector2.ONE * _node_size * 2))


func _complete(page: SchoolMenu, box: Rect2) -> void:
	page.words(
		Rect2(box.position, Vector2(box.size.x, 35)), "Небо ожило", 27, page.MINT, page.DISPLAY
	)
	page.lines(
		box.grow_individual(-6, -43, -6, 0),
		"Выйди из дома и посмотри на небо. Сияние можно включить снова в меню паузы.",
		16,
		page.PAPER,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	var y: float = box.end.y - 48
	var first: float = box.size.x * 0.59
	page.button("to/lake", Rect2(box.position.x, y, first, 48), "К озеру", true, "waves", 16)
	page.button(
		"close",
		Rect2(box.position.x + first + 8, y, box.size.x - first - 8, 48),
		"Остаться",
		false,
		"",
		16
	)
