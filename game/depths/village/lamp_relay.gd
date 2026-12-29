class_name LampRelay
extends VillageDeed

## A small flame accompanies the hero from lamp to lamp around the lake.
## It fades on the way, but always waits at the last lamp that was lit.
const SECONDS: float = 13.0
const REACH: float = 6.5

var _spark: Node3D
var _glare: OmniLight3D
var _flame: float = 0
var _next: int = 0
var _waiting: bool = false
var _throwing: bool = false


func setup() -> void:
	key = "lamps"
	title = "Огонёк по кругу"
	host = VillageResident.Villager.FITIL
	_spark = ArtPack.get_pack("village").make("spark")
	_glare = OmniLight3D.new()
	_glare.light_color = Color("ffd27a")
	_glare.omni_range = 5.5
	_spark.add_child(_glare)
	life.dive.level.add_child(_spark)
	_spark.hide()


func greeting() -> String:
	if active:
		return "Огонёк живёт недолго, но он терпеливый. Погаснет, жди его у последнего фонаря. От фонаря к фонарю, по солнышку вокруг дворца!"
	if done:
		return "Гляди, как улица сияет! Даже камбалы стали улыбаться. Хочешь, пробежим с огоньком ещё круг?"
	return "Эх, лампа моя старенькая до улицы не достаёт. Десять фонарей спят! Вот бы кто пронёс огонёк от одного к другому, пока он горит."


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	if resident != life.who(host):
		return
	if active:
		menu.add("reef-v/lamps/again", "Дай новый огонёк", "wand", "", true)
	else:
		menu.add("reef-v/lamps/start", "Я пронесу огонёк!", "wand", "", true)


func command(player: PlayerScreen, verb: String, _value: String) -> void:
	if verb not in ["start", "again"]:
		return
	player.command("close")
	if verb == "start":
		for lamp: ReefLantern in life.lanterns:
			lamp.light_up(false)
		_next = 0
		begin()
		stage.notice.emit("Первый фонарь у выхода. Подплыви и зажги его палочкой")
	_flame = 1
	_waiting = false
	_track()


func _track() -> void:
	if _next < life.lanterns.size():
		_lead(life.lanterns[_next])


## The flame waits at the last lamp, so the way turns back to it.
func _return() -> void:
	if stage.traveller.destination != "reef_lamp":
		return
	if _next > 0:
		_lead(life.lanterns[_next - 1])
	else:
		life.lead(life.who(host).home)


func _lead(lamp: ReefLantern) -> void:
	var post: Vector2 = SchoolPaths.flat(lamp.global_position)
	for i: int in range(8):
		# Start with the side of the lane and try the others around it.
		var turn: float = lamp.global_rotation.y + ceili(i * 0.5) * (PI / 4) * (1 if i % 2 else -1)
		var at: Vector2 = post + Vector2(sin(turn), cos(turn)) * 1.6
		if stage.traveller.paths.can_step(at, stage.traveller.secret_mask):
			if stage.traveller.guide("reef_lamp", "К фонарю", at, turn):
				return


func advance(delta: float, busy: bool) -> void:
	_spark.visible = active
	if not active:
		return
	if not busy and not _waiting and not _throwing:
		_flame -= delta / (SECONDS * (1.7 if _next == 0 else 1.0))
		if _flame <= 0:
			_waiting = true
			stage.sound.play("lift", 0.4, 0.7)
			stage.notice.emit(
				"Огонёк вернулся к фонарю. Забери его и плыви быстрее" if _next else "Огонёк ждёт у Фитиля"
			)
			_return()
	var home: Vector3 = _rest_place()
	if _waiting and gap(home) < 2.3 and not busy:
		_waiting = false
		_flame = 1
		stage.sound.play("star", 0.5, 1.3)
		_track()
	var goal: Vector3 = home
	if not _waiting:
		var spin: float = stage.time * 2.1
		goal = hero() + Vector3(cos(spin) * 0.62, 1.85 + 0.12 * sin(spin * 1.7), sin(spin) * 0.62)
	goal = life.dive.level.to_local(goal)
	_spark.position = _spark.position.lerp(goal, 1 - exp(-delta * 7))
	var size: float = lerpf(0.45, 1.15, _flame) if not _waiting else 0.8
	_spark.scale = Vector3.ONE * size * (1 + 0.08 * sin(stage.time * 11))
	_glare.light_energy = 2.2 * size
	var fade: Color = Color("ff7a45").lerp(Color("ffe08a"), clampf(_flame * 1.6, 0, 1))
	life.shine(_spark.global_position, 2.4 * size, Color(fade, 0.85))
	if _next < life.lanterns.size():
		var lamp: ReefLantern = life.lanterns[_next]
		var beat: float = 0.24 + 0.18 * sin(stage.time * 3.4)
		life.shine(lamp.bulb(), 1.7, Color(0.62, 0.95, 1, beat))


func _rest_place() -> Vector3:
	if _next > 0:
		return life.lanterns[_next - 1].bulb() + Vector3.UP * 0.35
	var keeper: VillageResident = life.who(host)
	return keeper.position_now() + Vector3.UP * 1.9


func _within() -> bool:
	if not active or _waiting or _throwing or _next >= life.lanterns.size():
		return false
	var bulb: Vector3 = life.lanterns[_next].bulb()
	# Stop short of the bulb, or the post would hide its own lamp.
	var edge: Vector3 = Vector3(bulb.x, hero().y, bulb.z).move_toward(hero(), 0.7)
	return gap(bulb) < REACH and life.dive.trial.clear(hero(), edge)


func hint() -> String:
	return "Зажечь фонарь" if _within() else ""


func use(_player: PlayerScreen) -> bool:
	return _throw()


## An aimed click must touch the lamp. The cast button finds it by itself.
func cast(cursor: Vector2, assist: bool) -> bool:
	if not _within():
		return false
	var bulb: Vector3 = life.lanterns[_next].bulb()
	if not assist:
		var eye: Vector3 = stage.camera.project_ray_origin(cursor)
		var ray: Vector3 = stage.camera.project_ray_normal(cursor)
		if (bulb - eye).cross(ray).length() > 0.9:
			return false
	return _throw()


func _throw() -> bool:
	if not _within():
		return false
	_throwing = true
	stage.fire(life.lanterns[_next].bulb(), Conjuring.AMBER, _light)
	return true


func _light() -> void:
	_throwing = false
	if not active:
		return
	life.lanterns[_next].light_up(true)
	stage.effects.burst(life.lanterns[_next].bulb(), Color("ffdc8f"), 34, 1.3, 0.9)
	stage.sound.play("bell", 0.3, 0.75 + 0.06 * _next)
	_next += 1
	_flame = 1
	if _next == life.lanterns.size():
		_spark.hide()
		stage.traveller.cancel()
		complete("Все фонари горят!")
	else:
		_track()


func guide() -> String:
	var total: int = life.lanterns.size()
	if _waiting:
		return "Забери огонёк у последнего фонаря" if _next else "Огонёк ждёт у Фитиля"
	return "Фонари · %d из %d · огонёк %d%%" % [_next, total, ceili(_flame * 100)]


func rest() -> void:
	_throwing = false
	if active:
		_waiting = true
