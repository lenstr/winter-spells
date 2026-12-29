class_name PantryShelf
extends CraftBench

## Five jars, five places and three torn notes. A full shelf is compared
## with every note, and only the ones that disagree are marked.
const LIFT: float = 0.13
var riddle: PantryRiddle
var held: int = -1
var _verdict: float = 0
var _broken: Array[int] = []
var _tip: float = 0
var _tip_jar: int = -1
var _tip_slot: int = -1


func _init(player: PlayerScreen) -> void:
	super(
		player,
		"Полка с банками",
		player.world.friends.bakery.shelf,
		Vector2(3.95, 3.0)
	)
	focus = Vector3(0, 1.15, 0.2)
	riddle = bakery.riddle
	won = riddle.solved(bakery.shelved)
	said = "Выбери банку, потом место на верхней полке."
	menu.reset_focus("jar/%d" % riddle.start[0])


func act(_player: PlayerScreen, key: String) -> bool:
	var id: int = key.get_slice("/", 1).to_int()
	if key.begins_with("jar/"):
		_take(id)
	elif key.begins_with("slot/"):
		_put(id)
	else:
		return false
	return true


func _take(jar: int) -> void:
	if won or jar < 0 or jar >= PantryRiddle.SIZE:
		return
	if held < 0 or held == jar:
		held = jar if held < 0 else -1
		stage.sound.play("pop", 0.5, 1.1 if held >= 0 else 0.86)
		if held >= 0:
			var free: int = bakery.shelved.find(-1)
			if free >= 0:
				menu.focus_action("slot/%d" % free)
		return
	var place: int = bakery.shelved.find(jar)
	if place < 0:
		held = jar
		stage.sound.play("pop", 0.5, 1.1)
		return
	# Swapping keeps a full shelf full, so one guess is easy to correct.
	var from: int = bakery.shelved.find(held)
	bakery.shelved[place] = held
	if from >= 0:
		bakery.shelved[from] = jar
	held = -1
	_settle()


func _put(slot: int) -> void:
	if won or slot < 0 or slot >= PantryRiddle.SIZE:
		return
	if held < 0:
		said = "Сначала выбери банку."
		return
	var from: int = bakery.shelved.find(held)
	if from >= 0:
		bakery.shelved[from] = -1
	bakery.shelved[slot] = held
	held = -1
	for jar: int in riddle.start:
		if jar not in bakery.shelved:
			menu.focus_action("jar/%d" % jar)
			break
	_settle()


func _settle() -> void:
	stage.sound.play("clank", 0.42, randf_range(0.96, 1.08))
	_broken.clear()
	_verdict = 0
	if -1 in bakery.shelved:
		said = "Выбери банку, потом место на верхней полке."
		return
	_broken = riddle.broken(bakery.shelved)
	if _broken.is_empty():
		won = true
		_tip = 0
		said = "Всё на своих местах!"
		stage.sound.play("seal")
		for jar: int in range(PantryRiddle.SIZE):
			var lid: Vector3 = BakeryChapter.slot(jar, true) + Vector3(0, 0.62, 0.2)
			stage.effects.burst(board.to_global(lid), Conjuring.AMBER, 16, 0.6, 1.1)
		bakery.finish("jars")
		menu.reset_focus("bench-done")
		return
	_verdict = 1.2
	said = (
		"Одна записка не сходится. Поменяй банки местами!"
		if _broken.size() == 1
		else "Не сходится записок: %d. Поменяй банки!" % _broken.size()
	)
	stage.sound.play("oops", 0.55)


func advise() -> void:
	var answer: Array = riddle.solutions()[0]
	for slot: int in [2, 3, 1, 4, 0]:
		if bakery.shelved[slot] != answer[slot]:
			_tip = 4.5
			_tip_slot = slot
			_tip_jar = answer[slot]
			said = "Попробуй так: %s — место %d." % [PantryRiddle.NAMES[_tip_jar], slot + 1]
			menu.focus_action("jar/%d" % _tip_jar if held != _tip_jar else "slot/%d" % slot)
			stage.sound.play("star", 0.5, 1.2)
			return


func work(delta: float) -> void:
	_verdict = maxf(0, _verdict - delta)
	_tip = maxf(0, _tip - delta)
	for jar: int in range(PantryRiddle.SIZE):
		var goal: Vector3 = bakery.jar_place(jar)
		if jar == held:
			goal += Vector3(0, LIFT + 0.02 * sin(age * 5), 0.16)
		var node: Node3D = bakery.jars[jar]
		var weight: float = 1 - exp(-delta * 13)
		node.position = node.position.lerp(goal, weight)
		var wobble: float = 0.0
		if _verdict > 0 and jar in bakery.shelved:
			wobble = 0.09 * _verdict * sin(age * 31 + jar)
		elif won:
			wobble = 0.05 * sin(age * 5 + jar)
		node.rotation.z = wobble


func paint(page: SchoolMenu) -> void:
	for slot: int in range(PantryRiddle.SIZE):
		var at: Vector3 = BakeryChapter.slot(slot, true)
		var place: Rect2 = area(at + Vector3(0, 0.27, 0.05), Vector2(0.56, 0.62))
		if bakery.shelved[slot] < 0:
			outline(page, place, "slot/%d" % slot)
			var ring: Color = page.GOLD if held >= 0 else Color(page.EDGE, 0.5)
			page.frame(place.grow(-5), Color("ffe7a914"), ring, 13)
			page.words(place, str(slot + 1), 25, Color(page.GOLD, 0.8), page.DISPLAY)
		if _tip > 0 and _tip_slot == slot:
			page.frame(place.grow(4), Color.TRANSPARENT, page.MINT, 16, 3)
	for jar: int in range(PantryRiddle.SIZE):
		var node: Node3D = bakery.jars[jar]
		var body: Rect2 = area(node.position + Vector3(0, 0.27, 0.1), Vector2(0.52, 0.62))
		if not won:
			outline(page, body, "jar/%d" % jar)
		if _tip > 0 and _tip_jar == jar:
			page.frame(body.grow(4), Color.TRANSPARENT, page.MINT, 16, 3)
	super.paint(page)


func content(page: SchoolMenu, rect: Rect2, short: bool) -> void:
	var point: float = 13 if short else 16
	var y: float = rect.position.y
	for i: int in range(riddle.notes.size()):
		var full: bool = -1 not in bakery.shelved
		var wrong: bool = full and i in _broken
		var right: bool = full and not wrong
		var width: float = rect.size.x - 44
		var text: String = riddle.notes[i].text
		var tall: float = (
			(
				page
				. BOLD
				. get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, width, int(point))
				. y
			)
			+ (9 if short else 18)
		)
		var sheet: Rect2 = Rect2(rect.position.x, y, rect.size.x, tall)
		var edge: Color = Color("d8503e") if wrong else Color("b98549")
		page.frame(sheet, Color("fbe6bd"), edge, 9, 2 if wrong else 1)
		page.lines(
			Rect2(sheet.position + Vector2(10, 4 if short else 9), Vector2(width, tall)),
			text,
			point,
			Color("5a2f22"),
			page.BOLD
		)
		if right or wrong:
			var mark: Vector2 = Vector2(sheet.end.x - 17, sheet.get_center().y)
			var tint: Color = Color("2c8a63") if right else Color("cf4a3a")
			page.icon("done" if right else "cross", mark, 18, tint)
		y += tall + (5 if short else 9)
	say(page, rect, y + 2, short)
