class_name VolumeMixer
extends SchoolActivity

## Tracks are owned by the initiating finger until it is lifted. The
## controls can also be stepped, held or set to a limit from a keyboard.
const TITLES: Array[String] = ["Музыка", "Ветер и камин", "Заклинания и шаги"]
const SYMBOLS: Array[String] = ["bells", "wind", "wand"]
const COLORS: Array[Color] = [Color("ffcc80"), Color("7ee3ca"), Color("cea0ff")]
const ROWS: Array[String] = [
	"gain/score", "gain/environment", "gain/effects", "sound", "restore", "pause"
]

var _owner: PlayerScreen
var _rails: Dictionary[String,Rect2] = {}
var _fingers: Dictionary[int,String] = {}
var _timer: float = 0.0
var _slider: String
var _step: int = 0
var _changed: bool = false


func _init(player: PlayerScreen) -> void:
	_owner = player
	var label: String = "Звук игры"
	if player.context.ledger.duo:
		label = "Игрок %d · %s" % [player.save.player + 1, player.save.hero_name()]
	player.menu.open("mix", "Громкость", label)
	player.menu.activity = self
	player.menu.reset_focus(ROWS[0])
	player.sound.listen(player.world, player._audio_mode())


func choose(player: PlayerScreen, key: String) -> bool:
	match key:
		"sound":
			player.save.muted = not player.save.muted
			player.context.ledger.store()
			player.menu.queue_redraw()
		"restore":
			for channel: String in Progress.CHANNELS:
				player.save.levels[channel] = 100
			_changed = true
			_commit("")
			player.menu.queue_redraw()
		_:
			if not captures_pointer(key):
				return false
			player.menu.focus_action(key)
			if key == ROWS[2]:
				player.sound.play("star", 0.41)
	return true


func advance(_page: SchoolMenu, delta: float) -> void:
	if not _step:
		return
	_timer -= delta
	if _timer <= 0:
		_timer += 0.038
		_delta(_slider, _step)


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	var menu: SchoolMenu = player.menu
	if not down:
		if _step and action == (&"left" if _step < 0 else &"right"):
			_release()
		return false
	match action:
		&"up", &"down", &"hero":
			_release()
			var step: int = (
				-1
				if action == &"up" or (action == &"hero" and Input.is_key_pressed(KEY_SHIFT))
				else 1
			)
			var index: int = posmod(ROWS.find(menu.focused) + step, ROWS.size())
			menu.focus_action(ROWS[index])
			return true
		&"sound":
			return choose(player, "sound")
		&"left", &"right", &"minimum", &"maximum":
			if not captures_pointer(menu.focused):
				menu.focus_action(ROWS[0])
			_release()
			_slider = menu.focused
			if action == &"minimum" or action == &"maximum":
				_set_level(_slider, 0 if action == &"minimum" else 100)
				_release()
			else:
				var step: int = -1 if action == &"left" else 1
				_delta(_slider, step)
				# Analog menu navigation already repeats while a stick is held.
				if not player.controls.held(action):
					_release()
				else:
					_timer = 0.34
					_step = step
			return true
	return false


func _delta(key: String, step: int) -> void:
	var channel: String = key.get_slice("/", 1)
	_set_level(key, clampi(_owner.save.levels[channel] + step, 0, 100))


func _set_level(key: String, value: int) -> void:
	var channel: String = key.get_slice("/", 1)
	if _owner.save.levels[channel] != value:
		_owner.save.levels[channel] = value
		_owner.menu.queue_redraw()
		_changed = true


func _commit(key: String) -> void:
	if _changed:
		_owner.context.ledger.store()
		_changed = false
		if key == ROWS[2]:
			_owner.sound.play("star", 0.41)


func _release() -> void:
	_commit(_slider)
	_step = 0
	_slider = ""


func rest() -> void:
	_release()
	_fingers.clear()


func captures_pointer(key: String) -> bool:
	return key in ROWS and key.begins_with("gain/")


func sample(index: int, key: String, down: bool, point: Vector2, _last: Vector2) -> void:
	if not _fingers.has(index):
		if not down or not captures_pointer(key) or not _rails.has(key):
			return
		_release()
		_fingers[index] = key
		_owner.menu.focus_action(key)
	var id: String = _fingers[index]
	var rail: Rect2 = _rails[id]
	var amount: float = clampf((point.x - rail.position.x) / rail.size.x, 0, 1)
	_set_level(id, roundi(100 * amount))
	if not down:
		_fingers.erase(index)
		_commit(id)


func paint(page: SchoolMenu) -> void:
	var area: Rect2 = sheet(page, Vector2(584, 521))
	var compact: bool = area.size.y < 318
	var tight: bool = area.size.x < 372
	var buttons: float = 38 if compact else (100 if tight else 110)
	var height: float = (area.size.y - buttons) / 3.0
	for i: int in range(3):
		var row: Rect2 = Rect2(
			area.position + Vector2(0, i * height), Vector2(area.size.x, height - 4)
		)
		_channel(page, i, row)
	var y: float = area.end.y - buttons
	var width: float = area.size.x
	var audio: String = "Включить звук" if _owner.save.muted else "Выключить звук"
	var icon: String = "muted" if _owner.save.muted else "sound"
	var reset: String = "Сбросить" if compact or tight else "Сбросить громкость"
	if compact:
		var step: float = (width + 6) / 3.0
		page.button(
			"sound",
			Rect2(area.position.x, y, step - 6, 36),
			audio if width > 470 else "Звук",
			false,
			icon,
			13
		)
		page.button("restore", Rect2(area.position.x + step, y, step - 6, 36), reset, false, "", 14)
		page.button(
			"pause", Rect2(area.position.x + step * 2, y, step - 6, 36), "В меню", true, "", 14
		)
	else:
		var left: float = width * (0.6 if tight else 0.5)
		var button_height: float = (buttons - 15) * 0.5
		page.button(
			"sound",
			Rect2(area.position.x, y + 3, left - 5, button_height),
			audio,
			false,
			icon,
			14 if tight else 16
		)
		page.button(
			"restore",
			Rect2(area.position.x + left + 5, y + 3, width - left - 5, button_height),
			reset,
			false,
			"",
			15
		)
		page.button(
			"pause",
			Rect2(area.position.x, area.end.y - button_height, width, button_height),
			"В меню",
			true,
			"left",
			17
		)


func _channel(page: SchoolMenu, index: int, row: Rect2) -> void:
	var key: String = ROWS[index]
	var unit: String = Progress.CHANNELS[index]
	var value: int = _owner.save.levels[unit]
	var color: Color = COLORS[index]
	var selected: bool = page.highlighted(key)
	var small: bool = row.size.y < 65
	var gap: float = 18 if small or row.size.x < 370 else 25
	var top: float = row.position.y + (15 if small else 24)
	var rail: Rect2 = Rect2(
		row.position.x + gap, row.end.y - (16 if small else 26), row.size.x - 2 * gap, 6
	)
	_rails[key] = rail
	if selected:
		page.frame(row, Color("3c4564bb"), Color(color, 0.68), 14)
	var label: Rect2 = Rect2(rail.position.x + 26, top - 12, rail.size.x - 90, 24)
	page.icon(SYMBOLS[index], Vector2(rail.position.x + 7, top), 19, color)
	page.words(
		label, TITLES[index], 14 if small else 17, page.PAPER, page.BOLD, HORIZONTAL_ALIGNMENT_LEFT
	)
	page.words(
		Rect2(rail.end.x - 60, top - 12, 60, 24),
		"%d %%" % value,
		14 if small else 16,
		color,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_RIGHT
	)
	page.frame(rail, Color("0c1226"), Color("544c65"), 3)
	var filled: Rect2 = rail
	filled.size.x *= value * 0.01
	if value > 0:
		page.frame(filled, color, Color.TRANSPARENT, 3)
	var knob: Vector2 = Vector2(filled.end.x, rail.get_center().y)
	var radius: float = 8 if small else 10
	page.draw_circle(knob, radius + 3, Color("10162e"), true, -1, true)
	page.draw_circle(knob, radius, page.PAPER if selected else color, true, -1, true)
	page.draw_circle(knob, radius - 3, color, true, -1, true)
	page.hit(key, row)
