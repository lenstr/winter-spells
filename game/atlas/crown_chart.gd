class_name CrownChart
extends IllustratedBook

## The bridges are drawn from the same door masks as the walkable rooms.
## On portrait screens the west end of the drawing turns towards the top.
var _level: int
var _towers: CrownTowers
var _picked: int
var _here: int
var _vertical: bool
var _diagram: Rect2


func _init(owner: PlayerScreen, towers: CrownTowers) -> void:
	super(owner)
	_towers = towers
	_level = towers.level
	var position: Vector2 = owner.world.traveller.point
	var best: float = INF
	for index: int in range(CrownPlan.COUNT):
		var distance: float = position.distance_squared_to(CrownPlan.centre(index))
		if distance < best:
			_here = index
			best = distance
	_picked = _here
	var menu: SchoolMenu = owner.menu
	menu.open("map", "Десять башен")
	menu.activity = self
	for index: int in range(CrownPlan.COUNT):
		menu.add("crown-room/%d" % index, "")
	menu.add("crown-route", "Путь")
	menu.add("crown-ride", "Подъёмник")
	menu.add("crown-prev", "Ниже")
	menu.add("crown-next", "Выше")
	menu.add("crown-leave", "Во двор")
	menu.reset_focus("crown-room/%d" % _picked)


func choose(owner: PlayerScreen, key: String) -> bool:
	var menu: SchoolMenu = owner.menu
	if not menu.has_action(key):
		return false
	match key.get_slice("/", 0):
		"crown-room":
			_picked = key.get_slice("/", 1).to_int()
		"crown-prev", "crown-next":
			_level = posmod(_level + (1 if key == "crown-next" else -1), CrownPlan.STOREYS)
			_picked = CrownPlan.school_door(_level)
		"crown-ride":
			owner._close()
			if _towers.lift_open(_level):
				_towers.lift(_level)
			else:
				_towers.guide(_level * CrownPlan.COUNT + CrownPlan.lantern(_level))
				owner.ui.toast("Поймай пять светлячков, чтобы открыть подъёмник этажа", 4.5)
			return true
		"crown-route":
			var id: int = _level * CrownPlan.COUNT + _picked
			owner._close()
			_towers.guide(id)
			return true
		_:
			return false
	menu.focus_action(key)
	menu.queue_redraw()
	return true


func _centre(index: int) -> Vector2:
	var across: float = (index % CrownPlan.COLUMNS + 0.5) / CrownPlan.COLUMNS
	var lane: float = 0.2 if index < CrownPlan.COLUMNS else 0.8
	var ratio: Vector2 = Vector2(1 - lane, across) if _vertical else Vector2(across, lane)
	return _diagram.position + ratio * _diagram.size


func _links(page: SchoolMenu, index: int) -> void:
	var here: Vector2 = _centre(index)
	var col: int = index % CrownPlan.COLUMNS
	if col < CrownPlan.COLUMNS - 1 and CrownPlan.hall(_level, index).doors & NorthPlan.EAST:
		page.draw_line(here, _centre(index + 1), page.GOLD, 3.2, true)
	if index >= CrownPlan.COLUMNS:
		return
	var end: Vector2 = _centre(index + CrownPlan.COLUMNS)
	var other: int = CrownPlan.adjacent(_level, col)
	if other == _level:
		page.draw_line(here, end, page.GOLD, 3.2, true)
		return
	var up: bool = other > _level
	var mid: Vector2 = here.lerp(end, 0.5)
	var tint: Color = page.MINT if up else page.GOLD
	var side: Vector2 = (here if up else end).direction_to(mid)
	page.draw_line(end if up else here, mid + side * 13.0, tint, 2.5, true)
	page.icon("ascend", mid, 21, tint)
	page.words(Rect2(mid.x - 23, mid.y + 9, 46, 18), "%d" % (other + 1), 13, tint, page.BOLD)


func _room(page: SchoolMenu, index: int, size: float) -> void:
	var key: String = "crown-room/%d" % index
	var at: Vector2 = _centre(index)
	var lit: bool = _level * CrownPlan.COUNT + index in player.save.crown_lights
	var icon: String = NorthPlan.ICONS[CrownPlan.COLLECTION[CrownPlan.theme(_level, index)]]
	if CrownPlan.lantern(_level) == index:
		icon = "spark"
	elif CrownPlan.note_room(_level, index) >= 0:
		icon = "bells"
	elif CrownPlan.school_door(_level) == index:
		icon = "academy"
	elif _level == 0 and index == CrownPlan.ENTRY:
		icon = "yard"
	var rect: Rect2 = Rect2(at - Vector2.ONE * size / 2, Vector2.ONE * size)
	var selected: bool = index == _picked
	var color: Color = page.GOLD if selected else Color("194259") if lit else Color("292347")
	var border: Color = page.MINT if lit else page.EDGE
	if page.highlighted(key):
		border = page.PAPER
	page.frame(rect, color, border, 10, 2 if page.highlighted(key) else 1)
	page.icon(icon, at, size * 0.63, page.INK if selected else page.MINT if lit else page.PAPER)
	if _here == index and _level == _towers.level:
		page.draw_circle(rect.position + Vector2(3, 3), 6.0, page.INK)
		page.draw_circle(rect.position + Vector2(3, 3), 4.5, page.MINT)
	page.hit(key, rect)


func paint(page: SchoolMenu) -> void:
	var category: String = "Этаж %d из %d · %d м" % [_level + 1, CrownPlan.STOREYS, CrownPlan.height(_level)]
	layout(page, Vector2(910, 760 if page.size.y > page.size.x else 576), category)
	_vertical = inner.size.y > inner.size.x
	var row: float = 35 if tight else 43
	var margin: float = 7 if tight else 14
	var wide: float = 66 if tight else 93
	var bar := Rect2(inner.position, Vector2(inner.size.x, row))
	page.button("crown-prev", Rect2(bar.position, Vector2(wide, row)), "Ниже", false, "left", 14)
	var right := Rect2(bar.end.x - wide, bar.position.y, wide, row)
	page.button("crown-next", right, "Выше", false, "right", 14)
	var text: Rect2 = bar.grow_individual(-wide - 2, 0, -wide - 2, 0)
	page.words(text, CrownPlan.SIGNS[_level].capitalize(), 16 if small else 21, page.GOLD, page.BOLD)
	var foot := Rect2(inner.position.x, inner.end.y - row, inner.size.x, row)
	var journey: Rect2 = foot
	journey.size.x = foot.size.x * 0.33 - 5
	page.button("crown-route", journey, "Путь" if narrow else "Показать путь", true, "compass", 15)
	var lift := Rect2(journey.end.x + 5, foot.position.y, foot.size.x * 0.38, row)
	var key: String = "Подъёмник" if _towers.lift_open(_level) else "Светлячки"
	page.button("crown-ride", lift, key, false, "" if narrow else "spark", 15)
	var exit: Rect2 = foot.grow_individual(foot.position.x - lift.end.x - 5, 0, 0, 0)
	page.button("crown-leave", exit, "Во двор", false, "" if narrow else "yard", 15)
	var title: String = CrownPlan.title(_level, _picked)
	var door: String = CrownHalls.caption(_level, _picked)
	if door:
		title = "Дверь · " + door
	elif _picked == CrownPlan.lantern(_level):
		title = "Подъёмник светлячков"
	elif CrownPlan.has_balcony(_picked):
		title += " · Балкон"
	var label := Rect2(inner.position.x, foot.position.y - row, inner.size.x, row)
	page.words(label, title, 17 if small else 22, page.PAPER, page.BOLD)
	_diagram = bar.grow_individual(-margin, -row - margin, -margin, label.position.y - bar.end.y - margin)
	var length: float = _diagram.size.y if _vertical else _diagram.size.x
	var across: float = _diagram.size.x if _vertical else _diagram.size.y
	var size: float = minf(59, minf(length / 10 - 7, across * 0.42))
	for i: int in range(CrownPlan.COUNT):
		_links(page, i)
	for i: int in range(CrownPlan.COUNT):
		_room(page, i, size)
