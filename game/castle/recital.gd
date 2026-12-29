class_name Recital
extends SchoolActivity

enum Phase { FREE, LISTEN, ANSWER, WON }
const PITCHES: Array[int] = [0, 2, 4, 5, 7, 9, 11, 12]
const BLACK: Array[int] = [0, 1, 3, 4, 5]
const NAMES: Array[String] = ["До", "Ре", "Ми", "Фа", "Соль", "Ля", "Си", "До"]
const SONGS: Array[String] = [
	"Первая капля",
	"Лунная дорожка",
	"Рассвет над заливом",
	"Зов башни",
	"Секрет часовщика",
	"Возвращение домой"
]
const NOTES: Array = [
	[0, 2, 4, 2],
	[4, 7, 6, 4, 5],
	[1, 3, 5, 4, 2, 0],
	[4, 2, 1, 0],
	[3, 5, 3, 2, 4],
	[7, 4, 5, 3, 1, 0]
]
const LABELS: Array[String] = ["Игра по памяти", "Сначала", "Послушать снова", "Другая мелодия"]
var harp: bool
var phase: Phase = Phase.FREE
var tune: int = 0
var correct: int = 0
var held: Dictionary[String,int] = {}
var hint: String
var _voice: RecitalVoice
var _lit: int = -1
var _shown: int = 0
var _save: Progress


func _init(player: PlayerScreen, strings: bool) -> void:
	harp = strings
	player.world.traveller.cancel()
	player.controls.clear()
	_save = player.save
	_voice = RecitalVoice.new(player.sound, harp)
	player.menu.open("recital", "Золотая арфа" if harp else "Волшебный орган", "Музыкальная башня")
	player.menu.activity = self
	player.menu.reset_focus("pitch/0")
	_free()


func melody() -> Array:
	return NOTES[tune + (0 if harp else 3)]


func title() -> String:
	return "«" + SONGS[tune + (0 if harp else 3)] + "»"


func rest() -> void:
	_voice.stop()
	held.clear()
	_lit = -1


func _free() -> void:
	rest()
	hint = (
		"Коснись струны или проведи по ним рукой" if harp else "Нажимай клавиши по одной или вместе"
	)
	phase = Phase.FREE


func _teach() -> void:
	rest()
	if phase == Phase.WON:
		tune = (tune + 1) % 3
	phase = Phase.LISTEN
	hint = title() + " · Запомни ноты"
	_shown = 0
	correct = 0
	age = 0.0


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	if phase != Phase.LISTEN:
		return
	var playing: float = age - 0.36
	var index: int = floori(playing / 0.58)
	var song: Array = melody()
	if index >= song.size():
		_release("demo")
		phase = Phase.ANSWER
		hint = title() + " · Теперь повтори"
		return
	if index < 0:
		return
	if fposmod(playing, 0.58) >= 0.4:
		_release("demo")
	elif _shown != index + 1:
		_shown = index + 1
		var key: int = song[index]
		_play("demo", PITCHES[key])


func _release(token: String) -> void:
	if held.has(token):
		held.erase(token)
		_voice.release(token)
	_lit = held.values()[-1] if not held.is_empty() else -1


func _play(token: String, pitch: int) -> void:
	if phase == Phase.LISTEN and token != "demo":
		return
	if held.get(token, -1) == pitch:
		return
	_release(token)
	_voice.press(token, pitch)
	held[token] = pitch
	_lit = pitch
	if phase != Phase.ANSWER:
		return
	var phrase: Array = melody()
	var expected: int = phrase[correct]
	if pitch != PITCHES[expected]:
		hint = "Попробуй ещё раз с первой ноты"
		correct = 0
		return
	correct += 1
	if correct == phrase.size():
		phase = Phase.WON
		hint = title() + " · Всё верно!"
	else:
		hint = title() + " · Продолжай"


func choose(player: PlayerScreen, key: String) -> bool:
	match key:
		"improvise":
			_free()
		"replay":
			_teach()
		"sound":
			rest()
			player.save.muted = not player.save.muted
			player.context.ledger.store()
		_:
			if not key.begins_with("pitch/"):
				return false
			_play("tap", key.get_slice("/", 1).to_int())
			_release("tap")
	return true


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	var key: String = String(action)
	if not down:
		var active: bool = held.has(key)
		_release(key)
		return active
	if key == "replay" or key == "sound":
		return choose(player, key)
	var note: int = key.to_int() - 1
	if note >= 0 and note < 8:
		_play(key, PITCHES[note])
		return true
	var focus: String = player.menu.focused
	if action in [&"left", &"right"] and focus.begins_with("pitch/"):
		var pitch: int = focus.get_slice("/", 1).to_int()
		var step: int = 1 if action == &"right" else -1
		if harp:
			pitch = PITCHES[posmod(PITCHES.find(pitch) + step, 8)]
		else:
			pitch = posmod(pitch + step, 13)
		player.menu.focus_action("pitch/%d" % pitch)
		return true
	if action in [&"use", &"jump"] and focus.begins_with("pitch/"):
		_play(key, focus.get_slice("/", 1).to_int())
		return true
	return false


func captures_pointer(key: String) -> bool:
	return key.begins_with("pitch/")


func pointer(index: int, key: String, down: bool) -> void:
	var token: String = "pointer%d" % index
	if down and key.begins_with("pitch/"):
		_play(token, key.get_slice("/", 1).to_int())
	else:
		_release(token)


func paint(page: SchoolMenu) -> void:
	var area: Rect2 = sheet(page, Vector2(794, 594))
	var small: bool = area.size.y < 348 or area.size.x < 469
	var top: float = 31 if small else 44
	var bottom: float = 74 if small else 116
	var body: Rect2 = area.grow_individual(0, -top, 0, -bottom)
	var sound: Rect2 = Rect2(area.position, Vector2.ONE * (28 if small else 37))
	page.button("sound", sound, "", false, "muted" if _save.muted else "sound")
	page.words(
		Rect2(
			area.position + Vector2(sound.size.x + 6, 0),
			Vector2(area.size.x - sound.size.x - 8, top)
		),
		hint,
		16 if small else 21,
		page.GOLD,
		page.BOLD
	)
	if harp:
		_harp(page, body)
	else:
		_organ(page, body)
	var middle: float = area.get_center().x
	var y: float = body.end.y + (18 if small else 31)
	if phase == Phase.FREE:
		var help: String = (
			"Ноты 1–8 · Мелодия R · Выход Esc"
			if not _save.player
			else "Цифровой блок 1–8 · Стрелки и Enter"
		)
		page.words(
			Rect2(area.position.x, y - 13, area.size.x, 26),
			help,
			13 if small else 16,
			page.GOLD,
			page.TEXT
		)
	else:
		var count: int = melody().size()
		var lit: int = _shown if phase == Phase.LISTEN else correct
		for i: int in range(count):
			var x: float = middle + (i - (count - 1) * 0.5) * 29
			badge(page, Vector2(x, y), 10, page.GOLD if i < lit else Color("4c577a"))
	var w: float = area.size.x * 0.5 - 6
	var h: float = 36 if small else 51
	page.button(
		"improvise",
		Rect2(area.position.x, area.end.y - h, w, h),
		"Своя музыка",
		phase == Phase.FREE,
		"",
		14 if small else 17
	)
	page.button(
		"replay",
		Rect2(middle + 6, area.end.y - h, w, h),
		LABELS[phase],
		phase != Phase.FREE,
		"",
		14 if small else 17
	)


func _harp(page: SchoolMenu, rect: Rect2) -> void:
	var cell: float = rect.size.x / 9.6
	var base: float = rect.end.y - 8
	var frame: PackedVector2Array = []
	for i: int in range(8):
		var x: float = rect.get_center().x + (i - 3.5) * cell
		var y: float = rect.position.y + rect.size.y * (0.255 + 0.111 * sin(i * 0.66) - i * 0.027)
		frame.append(Vector2(x, y))
		var pitch: int = PITCHES[i]
		var key: String = "pitch/%d" % pitch
		var down: bool = held.values().has(pitch)
		var lower: float = base - minf(44, rect.size.y * 0.18)
		var width: float = 3.8 if down else 1.8
		var color: Color = page.MINT if down else page.GOLD
		if down or page.highlighted(key):
			page.draw_line(Vector2(x, y), Vector2(x, lower), Color(color, 0.21), cell * 0.37, true)
		var chain: PackedVector2Array = []
		for part: int in range(18):
			var ratio: float = part / 17.0
			var wave: float = sin(ratio * PI) * sin(age * 68) * 3.3 if down else 0
			chain.append(Vector2(x + wave, lerpf(y, lower, ratio)))
		page.draw_polyline(chain, color, width, true)
		page.draw_circle(Vector2(x, lower), minf(8, cell * 0.19), color)
		page.words(
			Rect2(x - cell * 0.5, lower + 4, cell, base - lower), NAMES[i], 16, color, page.BOLD
		)
		page.hit(key, Rect2(x - cell * 0.46, y, cell * 0.92, base - y))
	var left: Vector2 = Vector2(frame[0].x - cell * 0.54, frame[0].y - 6)
	var right: Vector2 = Vector2(frame[-1].x + cell * 0.52, frame[-1].y - 7)
	frame.insert(0, left)
	frame.append(right)
	var outline: PackedVector2Array = [Vector2(left.x, base), left]
	outline.append_array(frame)
	outline.append(Vector2(right.x, base))
	outline.append(Vector2(left.x, base))
	for width: float in [19.0, 12.0, 5.0]:
		var color: Color = (
			Color("763725") if width > 14 else (Color("ce7f32") if width > 7 else Color("ffdd8e"))
		)
		page.draw_polyline(outline, color, width, true)
	for dot: Vector2 in frame:
		page.draw_circle(dot, 4, page.PAPER)
	badge(page, right, 17, page.GOLD, 6)
	badge(page, left, 15, page.GOLD, 6)


func _organ(page: SchoolMenu, rect: Rect2) -> void:
	var area: Rect2 = rect.grow_individual(5, 5, 5, 6)
	page.frame(area, Color("3e2038"), Color("aa6940"), 14, 2)
	var key_height: float = area.size.y * 0.52
	var keyboard: Rect2 = area.grow_individual(-11, -(area.size.y - key_height), -11, -8)
	var cell: float = keyboard.size.x / 8
	for i: int in range(13):
		var pitch_held: bool = held.values().has(i)
		var x: float = area.position.x + area.size.x * (i + 0.5) / 13
		var high: float = area.size.y * (0.23 + 0.19 * pow(absf(i - 6) / 6, 1.5))
		var width: float = area.size.x * 0.051
		var base: float = keyboard.position.y - 7
		var pipe: Rect2 = Rect2(x - width / 2, base - high, width, high)
		page.frame(pipe, Color("ffba50") if pitch_held else Color("a96847"), page.GOLD, 6)
		page.frame(
			pipe.grow_individual(-width * 0.16, -3, -width * 0.56, -3),
			Color("ffebbc99"),
			Color.TRANSPARENT,
			3
		)
		page.draw_line(
			Vector2(x - width * 0.37, base - high * 0.66),
			Vector2(x + width * 0.37, base - high * 0.66),
			Color("632d3b"),
			3
		)
		if pitch_held:
			badge(page, Vector2(x, base - high), 10, page.MINT)
	for i: int in BLACK:
		var x: float = keyboard.position.x + (i + 1) * cell
		var rect_black: Rect2 = Rect2(
			x - cell * 0.29, keyboard.position.y, cell * 0.58, keyboard.size.y * 0.58
		)
		page.hit("pitch/%d" % (PITCHES[i] + 1), rect_black)
	for i: int in range(8):
		var pitch: int = PITCHES[i]
		var key: String = "pitch/%d" % pitch
		var playing: bool = held.values().has(pitch)
		var iv: Rect2 = (
			Rect2(keyboard.position + Vector2(i * cell, 0), Vector2(cell, keyboard.size.y)).grow(-1)
		)
		var fill: Color = Color("ffd171") if playing else Color("ffefcb")
		page.frame(
			iv,
			fill,
			page.MINT if page.highlighted(key) else Color("9c573a"),
			6,
			3 if page.highlighted(key) else 1
		)
		var label: String = NAMES[i] if cell > 33 else str(i + 1)
		page.words(
			Rect2(
				iv.position.x,
				iv.end.y - minf(35, iv.size.y * 0.4),
				iv.size.x,
				minf(33, iv.size.y * 0.38)
			),
			label,
			15,
			page.DARK,
			page.BOLD
		)
		page.hit(key, iv)
	for i: int in BLACK:
		var pitch: int = PITCHES[i] + 1
		var key: String = "pitch/%d" % pitch
		var black: Rect2 = page.hits[key]
		var shade: Color = Color("d58c45") if held.values().has(pitch) else Color("1a1b37")
		page.frame(black, shade, page.MINT if page.highlighted(key) else Color("845e66"), 5, 2)
		page.frame(black.grow(-5), Color("ffffff11"), Color.TRANSPARENT, 3)
