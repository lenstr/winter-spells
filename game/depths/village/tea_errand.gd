class_name TeaErrand
extends VillageDeed

## Every tea changes the bubbles for a while. One full cup has to cross the
## village to Aster, and it only stays full in unhurried hands.
class Blend:
	var id: String
	var name: String
	var tint: Color
	var line: String

	func _init(code: String, title: String, color: Color, effect: String) -> void:
		id = code
		name = title
		tint = color
		line = effect


const CALM: float = 5.0
const EFFECT: float = 75.0

var _menu: Array[Blend] = []
var _tray: Node3D
var _surface: Node3D
var _full: float = 0
var _spilt: bool = false
var _speed: Vector2 = Vector2.ZERO
var _tilt: Vector2 = Vector2.ZERO
var _mood: Blend
var _seconds: float = 0


func setup() -> void:
	key = "tea"
	title = "Чай для Астера"
	host = VillageResident.Villager.MARTA
	_menu.append(Blend.new("rose", "Коралловый", Color("ff8fb0"), "Розовые пузырьки! От кораллового чая мысли становятся добрее."))
	_menu.append(Blend.new("mint", "Мятный прилив", Color("7dffc8"), "Мятный прилив бодрит до кончиков плавников. Смотри, и пузырьки зелёные!"))
	_menu.append(Blend.new("gold", "Янтарный", Color("ffcf5a"), "Янтарный я берегу для храбрецов. Каждый пузырёк как монетка!"))
	_tray = ArtPack.get_pack("village").make("tea_tray")
	_surface = ArtPack.get_pack("village").make("tea_level")
	_tray.add_child(_surface)
	life.dive.level.add_child(_tray)
	_tray.hide()


func greeting() -> String:
	if active and _spilt:
		return "Расплескался? Не беда, чайник у меня бездонный. Плыви не торопясь и поворачивай плавно."
	if active:
		return "Чай ещё дымится! Дом Астера напротив, через площадь. Главное, не торопись."
	if done:
		return "Заходи, заходи! Восемь рук, и в каждой по чашке. Какой чай сегодня по настроению?"
	return "Добро пожаловать в «Чайную у прилива»! Астер опять всю ночь смотрел на звёзды и не выпил ни глотка. Отнесёшь ему чашку, пока горячая?"


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	var guest: VillageResident = resident as VillageResident
	if not guest:
		return
	if guest.neighbour == host:
		if active:
			if _spilt:
				menu.add("reef-v/tea/fill", "Налей ещё чашку", "potion", "", true)
			return
		if not done:
			menu.add("reef-v/tea/carry", "Отнесу, не расплескаю!", "potion", "", true)
		menu.add("reef-v/tea/menu", "Выпить чаю", "potion")
	elif guest.neighbour == VillageResident.Villager.ASTER and active and not _spilt:
		menu.add("reef-v/tea/serve", "Чай от Марты!", "potion", "", true)


func command(player: PlayerScreen, verb: String, value: String) -> void:
	var guest: WaterResident = life.dive.speaker
	if not guest:
		return
	match verb:
		"carry", "fill":
			player.command("close")
			_full = 1
			_spilt = false
			_speed = stage.traveller.velocity
			begin()
			_place_tray(1)
			stage.notice.emit("Плыви спокойно. От рывков и спешки чай расплёскивается")
			life.lead("stargazer")
		"menu":
			life.dive._page(player.menu, "Коралловый для нежности, мятный для бодрости, янтарный для храбрости. Что налить?")
			for blend: Blend in _menu:
				player.menu.add("reef-v/tea/sip/" + blend.id, blend.name, "potion", "", player.menu.entries.is_empty())
			player.menu.add("close", "В другой раз", "right")
		"sip":
			for blend: Blend in _menu:
				if blend.id == value:
					_mood = blend
					_seconds = EFFECT
					stage.sound.play("star", 0.5, 0.86)
					life.speak(player, guest, blend.line)
		"serve":
			if not active or _spilt:
				return
			var left: float = _full
			active = false
			_tray.hide()
			life.speak(player, guest, _praise(left))
			complete("Чай доставлен!")


func _praise(left: float) -> String:
	if left > 0.85:
		return "Полнёхонькая! Ни капли мимо. С такой твёрдой рукой тебе бы звёзды с неба снимать."
	if left > 0.45:
		return "Ого, ещё горячий! Чуть-чуть отпила дорога, но ей тоже нужно согреться."
	return "На донышке самый крепкий и самый сладкий. Спасибо, дружок, глаза сразу открылись!"


func advance(delta: float, busy: bool) -> void:
	_bubbles(delta)
	_tray.visible = active and not busy
	if not active or busy:
		return
	var velocity: Vector2 = stage.traveller.velocity
	var jerk: Vector2 = velocity - _speed
	_speed = velocity
	_tilt = _tilt.lerp(Vector2.ZERO, 1 - exp(-delta * 4.5)) - jerk * 0.055
	_tilt = _tilt.limit_length(0.5)
	_place_tray(1 - exp(-delta * 13))
	if _spilt:
		return
	var rush: float = maxf(0, velocity.length() - CALM) * 0.085
	var slosh: float = maxf(0, _tilt.length() - 0.23) * 0.5
	var lost: float = (rush + slosh) * delta
	if lost > 0:
		_full -= lost
		if randf() < delta * 14:
			stage.effects.burst(_tray.global_position + Vector3.UP * 0.25, Color("d98a4a"), 3, 0.5, 0.6, 0.6)
	if _full <= 0:
		_full = 0
		_spilt = true
		stage.sound.play("lift", 0.42, 0.72)
		stage.notice.emit("Чашка пустая. Марта нальёт ещё")
		# The arrows must not lead to Aster with an empty cup.
		if stage.traveller.destination == "reef_stargazer":
			life.lead(life.who(host).home)


func _place_tray(weight: float) -> void:
	var body: SchoolActor = stage.traveller.hero
	# Beside the shoulder, where the camera behind the hero can see it.
	var at: Vector3 = body.position - body.basis.z * 0.42 + body.basis.x * 0.74
	at.y += 1.32 + 0.035 * sin(stage.time * 2.6)
	var goal: Vector3 = life.dive.level.to_local(at)
	_tray.position = goal if weight >= 1 else _tray.position.lerp(goal, weight)
	_tray.rotation = Vector3(-_tilt.y, body.rotation.y, _tilt.x)
	_surface.visible = _full > 0.02
	_surface.position.y = lerpf(0.09, 0.225, _full)
	_surface.scale = Vector3.ONE * lerpf(0.62, 1.0, _full)


func _bubbles(delta: float) -> void:
	if _seconds <= 0:
		return
	_seconds -= delta
	var fade: float = clampf(_seconds / 4.0, 0, 1)
	for i: int in range(5):
		var phase: float = fposmod(stage.time * 0.55 + i * 0.2, 1.0)
		var spin: float = stage.time * 1.4 + i * 1.26
		var at: Vector3 = hero() + Vector3(cos(spin) * 0.55, 0.3 + phase * 2.3, sin(spin) * 0.55)
		life.shine(at, 0.42 * (1 - phase * 0.4), Color(_mood.tint, 0.8 * fade * sin(PI * phase)))
	if _seconds <= 0:
		stage.notice.emit(_mood.name + " чай выпит до дна. Марта нальёт ещё")


func guide() -> String:
	if _spilt:
		return "Вернись к Марте за новой чашкой"
	return "Чай для Астера · в чашке %d%%" % ceili(_full * 100)


func rest() -> void:
	if active:
		_spilt = true
		_full = 0
	_tray.hide()
