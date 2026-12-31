class_name SpellPractice
extends SchoolActivity

## One page for a lesson, free practice and the trial of a closed passage.
## The exercise waits for the player to read the task and press Start.
enum Mode { LESSON, PRACTICE, TRIAL }
const HOLD: Array[StringName] = [&"use", &"jump", &"cast"]

var task: SpellTask
var mode: Mode
var started: bool = false
var content_bottom: float = 0
var spark: float = 0
var _player: PlayerScreen
var _passed: Callable
var _key: StringName = &""
var _finger: int = -42
var _sketch: SpellSketch


func _init(player: PlayerScreen, id: String, kind: Mode, passed: Callable = Callable()) -> void:
	_player = player
	_passed = passed
	mode = kind
	_deal(id)
	player.controls.clear()
	player.world.traveller.cancel()
	var back: String = ""
	if mode != Mode.TRIAL and id != SpellCourse.POTION:
		var tutor: int = SpellCourse.TUTORS[SpellCourse.subject(id)]
		back = "study/gym"
		if player.world.target == tutor:
			back = "study/list/%d" % SpellCourse.subject(id)
	player.menu.open("exercise", SpellCourse.TITLES[id], "", "", back)
	player.menu.activity = self
	player.menu.reset_focus("start")


func _deal(id: String) -> void:
	var chance: int = randi()
	match mode:
		Mode.LESSON:
			task = SpellTask.lesson(id, chance)
		Mode.TRIAL:
			task = SpellTask.trial(id, chance)
		_:
			task = SpellTask.new(id, 0, chance)
	_sketch = SpellSketch.new(task)
	spark = 0


func rest() -> void:
	task.release()
	_key = &""
	_finger = -42


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	spark = maxf(0, spark - delta * 1.8)
	if started:
		_react(task.advance(minf(delta, 0.1)))
		_sketch.advance(task, delta)


func choose(player: PlayerScreen, key: String) -> bool:
	match key:
		"start":
			started = true
			player.sound.play("wand", 0.5)
			player.menu.reset_focus("act/0")
		"again":
			_deal(task.spell)
			started = true
			player.menu.reset_focus("act/0")
		"free":
			mode = Mode.PRACTICE
			_deal(task.spell)
			started = true
			player.menu.reset_focus("act/0")
		"pass":
			player.command("close")
		_:
			if not key.begins_with("act/") or not started or task.won:
				return false
			# A click has no release. Holding exercises use press and sample.
			if not task.holds():
				_react(task.act(key.get_slice("/", 1).to_int()))
	player.menu.queue_redraw()
	return true


func press(_screen: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down:
		if action != _key:
			return false
		_key = &""
		task.act(0, false)
		return true
	if not started or task.won:
		return false
	var number: int = String(action).to_int()
	if number >= 1 and number <= task.labels().size():
		return _strike(number - 1, action)
	match task.kind:
		SpellTask.Kind.SNEAK, SpellTask.Kind.SOAR, SpellTask.Kind.LEAP:
			if action in HOLD or action == &"up":
				return _strike(0, action)
		SpellTask.Kind.TRACK:
			return _strike([&"left", &"up", &"down", &"right"].find(action), action)
		SpellTask.Kind.SWIM:
			return _strike([&"up", &"down"].find(action), action)
		SpellTask.Kind.WARD:
			return _strike([&"left", &"up", &"right"].find(action), action)
		SpellTask.Kind.DODGE:
			if action in [&"left", &"right"]:
				var side: int = -1 if action == &"left" else 1
				return _strike(clampi(task.lane + side, 0, 2), action)
	return false


func _strike(choice: int, action: StringName) -> bool:
	if choice < 0:
		return false
	if task.holds():
		_key = action
	else:
		_player.menu.focus_action("act/%d" % choice)
	_react(task.act(choice))
	return true


## A finger acts on contact. Waiting for the release would spoil the timing.
func captures_pointer(key: String) -> bool:
	return started and not task.won and key.begins_with("act/")


func sample(index: int, key: String, down: bool, point: Vector2, previous: Vector2) -> void:
	if not down:
		if index == _finger:
			_finger = -42
			task.act(0, false)
		return
	if _finger == index or point != previous or not key.begins_with("act/"):
		return
	_finger = index
	_player.menu.focus_action(key)
	_react(task.act(key.get_slice("/", 1).to_int()))


func _react(event: SpellTask.Event) -> void:
	match event:
		SpellTask.Event.GOOD:
			spark = 1
			_player.sound.play("star", 0.7, 0.86 + 0.05 * mini(task.streak, 8))
		SpellTask.Event.BAD:
			_player.sound.play("oops", 0.5)
		SpellTask.Event.WON:
			spark = 1
			rest()
			_finish()


func _finish() -> void:
	var save: Progress = _player.save
	_player.sound.play("seal")
	_player.world.effects.celebrate(_player.world.traveller.hero.position)
	if mode == Mode.TRIAL:
		_player.menu.reset_focus("pass")
		var opened: Callable = _passed
		_passed = Callable()
		if opened.is_valid():
			opened.call()
		return
	var daily: int = SpellCourse.POTIONS_DAILY
	if task.spell != SpellCourse.POTION:
		daily = SpellCourse.DAILY[SpellCourse.subject(task.spell)]
		if not save.knows(task.spell):
			save.learn(task.spell)
	if daily not in save.lessons:
		save.lessons.append(daily)
	_player.context.ledger.store()
	_player.menu.reset_focus("study/list/%d" % maxi(0, SpellCourse.subject(task.spell)))
	if task.spell == SpellCourse.POTION:
		_player.menu.reset_focus("free")


func status() -> String:
	if not started:
		return ["Урок", "Свободная практика", "Испытание"][mode]
	if mode == Mode.PRACTICE:
		return "Подряд %d   ·   Лучшая серия %d" % [task.streak, task.best]
	if task.won:
		return "Испытание пройдено" if mode == Mode.TRIAL else "Урок пройден"
	return "Шаг %d из %d" % [task.stage + 1, task.goal]


func text() -> String:
	if not task.won:
		return SpellCourse.TASKS[task.spell]
	return "Получилось! Проход открыт." if mode == Mode.TRIAL else SpellCourse.REWARDS[task.spell]


func paint(page: SchoolMenu) -> void:
	page.subtitle = status()
	var count: int = task.labels().size() if started and not task.won else 1
	var zone: Rect2 = workbook(page, 2 if count == 4 else 1)
	var small: bool = zone.size.x < 438
	var short: bool = zone.size.y < 348
	if task.goal > 0:
		var step: float = zone.size.x / task.goal
		for i: int in range(task.goal):
			page.frame(
				Rect2(zone.position.x + i * step + 2, zone.position.y, step - 4, 4),
				page.MINT if i < task.stage else Color("534e6b"),
				Color.TRANSPARENT,
				2
			)
	var columns: int = 2 if small and not short and count == 4 else count
	var rows: int = ceili(float(count) / columns)
	var high: float = 45.0 if short else 52.0
	var size: int = 13 if short else 15 if small else 17
	var words: String = text()
	if started and not task.won and task.message:
		words = task.message
	# Always leave room for the longest text of the page. The buttons must
	# not jump away from a finger when a hint appears.
	var tall: float = 0
	for line: String in [text(), task.message, _longest()]:
		tall = maxf(tall, _height(page, line, zone.size.x, size))
	var space: float = tall + rows * high + (18 if short else 34)
	var room: Rect2 = Rect2(
		zone.position + Vector2(0, 9), Vector2(zone.size.x, maxf(40, zone.size.y - space))
	)
	var factor: float = clampf(minf(room.size.x / 300.0, room.size.y / 130.0), 0.3, 1.9)
	var origin: Vector2 = Vector2(
		room.get_center().x - 150 * factor, room.get_center().y - 65 * factor
	)
	page.draw_set_transform(origin, 0, Vector2.ONE * factor)
	_sketch.draw(page, task, age, spark)
	page.draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	var cursor: float = room.end.y + (3 if short else 9)
	var tint: Color = page.PAPER
	if started and task.message and not task.won:
		tint = page.MINT if task.correct else page.GOLD
	page.lines(
		Rect2(zone.position.x, cursor, zone.size.x, tall),
		words,
		size,
		tint,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	cursor += tall + (4 if short else 10)
	content_bottom = cursor + rows * high - 5
	if not started:
		_wide(page, zone, cursor, [["start", "Начать", SpellCourse.icon(task.spell)]])
	elif task.won:
		_wide(page, zone, cursor, _ending())
	else:
		_controls(page, zone, cursor, columns, high)


func _longest() -> String:
	return "Кольцо было выше, чем крылья. Удерживай кнопку немного дольше обычного. Попробуй снова."


func _height(page: SchoolMenu, line: String, width: float, size: int) -> float:
	return (
		page
		. TEXT
		. get_multiline_string_size(line, HORIZONTAL_ALIGNMENT_CENTER, width, size)
		. y
	)


func _ending() -> Array:
	if mode == Mode.TRIAL:
		return [["pass", "Пройти", "right"]]
	if task.spell == SpellCourse.POTION:
		return [["free", "Практика", "potion"], ["close", "В класс", "right"]]
	return [
		["study/list/%d" % SpellCourse.subject(task.spell), "К чарам", "academy"],
		["free", "Практика", "switch"]
	]


func _wide(page: SchoolMenu, zone: Rect2, top: float, items: Array) -> void:
	var cell: float = zone.size.x / items.size()
	var width: float = minf(cell - 8, 240)
	for i: int in range(items.size()):
		var left: float = zone.position.x + cell * i + (cell - width) * 0.5
		var item: Array = items[i]
		page.button(
			str(item[0]),
			Rect2(left, top, width, 44),
			str(item[1]),
			i == 0,
			str(item[2]) if width >= 128 else "",
			15
		)


func _controls(page: SchoolMenu, zone: Rect2, top: float, columns: int, high: float) -> void:
	var labels: Array[String] = task.labels()
	var cell: float = zone.size.x / columns
	var width: float = minf(cell - 6, 280)
	for i: int in range(labels.size()):
		var at: Vector2 = Vector2(
			zone.position.x + (i % columns) * cell + (cell - width) * 0.5,
			top + floori(float(i) / columns) * high
		)
		var rect: Rect2 = Rect2(at, Vector2(width, high - 5))
		var active: bool = task.held or (task.kind == SpellTask.Kind.DODGE and task.lane == i)
		if task.kind == SpellTask.Kind.BREW and cell >= 124:
			page.button("act/%d" % i, rect, "", active)
			SpellSketch.ingredient(page, i, at + Vector2(18, rect.size.y / 2), 27)
			var text_box: Rect2 = rect.grow_individual(-33, 0, -6, 0)
			page.words(text_box, labels[i], 15, page.PAPER, page.BOLD)
		else:
			page.button("act/%d" % i, rect, labels[i], active, "", 13 if cell < 114 else 16)
