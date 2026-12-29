class_name HideAndSeek
extends VillageDeed

## Three seahorses choose new places every time. A found one joins a merry
## procession behind the hero, and the last one brings everybody home.
const NAMES: Array[String] = ["Рыжик", "Капитошка", "Сирень"]
const FOUND: Array[String] = [
	"Рыжик выпрыгнул с криком «Ку-ку!»",
	"Капитошка хихикает пузырями",
	"Сирень делает вид, что пряталась лучше всех"
]
const TRAIL: float = 1.15

var _horses: Array[SeaFigure] = []
var _places: Array[HidingPlace] = []
var _found: Array[bool] = [false, false, false]
var _nest: Array[Vector3] = []
var _trail: PackedVector3Array = []
var _near: int = -1
var _giggle: float = 0
var _dance: float = 0


func setup() -> void:
	key = "hide"
	title = "Прятки"
	host = VillageResident.Villager.BUSINKA
	for i: int in range(3):
		var horse: SeaFigure = SeaFigure.new(SeaFigure.Kind.SEAHORSE, "seahorse%d" % i, i)
		life.dive.level.add_child(horse.model)
		_horses.append(horse)
	_home()


## Between games they circle over the twins.
func _home() -> void:
	_nest.clear()
	var girl: VillageResident = life.who(host)
	var centre: Vector3 = girl.global_position if girl else Vector3.ZERO
	for i: int in range(3):
		_nest.append(centre + Vector3(0, 1.4 + i * 0.28, 0))


func count() -> int:
	return _found.count(true)


func greeting() -> String:
	if active and count() == 3:
		return "Все трое! Раз, два, три, Рыжик, Капитошка, Сирень! Мама считала дольше, а она взрослая!"
	if active:
		return "Нашлось %d из трёх. Коньки не умеют долго молчать. Плыви на хихиканье и пузырьки!" % count()
	if done:
		return "Коньки всё утро шептались про новые места. Поводишь ещё разок? Ну пожа-а-алуйста!"
	return "Мы с Капом играем в прятки с коньками. Только водить уже никто не хочет. Ты умеешь считать до десяти?"


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	var twin: VillageResident = resident as VillageResident
	if not twin or twin.neighbour not in [host, VillageResident.Villager.KAP]:
		return
	if active and count() == 3:
		menu.add("reef-v/hide/home", "Вот все трое!", "heart", "", true)
	elif active:
		menu.add("reef-v/hide/riddle", "Подскажи, где искать", "conversation", "", true)
	else:
		menu.add("reef-v/hide/start", "Раз, два, три… десять!", "star8", "", true)


func command(player: PlayerScreen, verb: String, _value: String) -> void:
	var twin: WaterResident = life.dive.speaker
	if not twin:
		return
	match verb:
		"start":
			if active:
				return
			_scatter()
			begin()
			life.speak(player, twin, _riddles())
		"riddle":
			life.speak(player, twin, _riddles())
		"home":
			if not active or count() < 3:
				return
			player.command("close")
			_dance = 9.0
			complete("Коньки дома!")


func _scatter() -> void:
	var pool: Array[HidingPlace] = life.hideouts.duplicate()
	pool.shuffle()
	_places.assign(pool.slice(0, 3))
	_found = [false, false, false]
	_trail.clear()


func _riddles() -> String:
	var lines: PackedStringArray = []
	for i: int in range(_places.size()):
		if not _found[i]:
			lines.append(NAMES[i] + " " + _places[i].riddle)
	return "\n".join(lines)


func advance(delta: float, busy: bool) -> void:
	_near = -1
	_dance = maxf(0, _dance - delta)
	if active and not busy:
		_seek(delta)
	for i: int in range(3):
		_pose(i, delta)


func _seek(delta: float) -> void:
	var at: Vector3 = hero()
	if _trail.is_empty() or _trail[-1].distance_to(at) > 0.12:
		_trail.append(at)
		if _trail.size() > 60:
			_trail.remove_at(0)
	_giggle -= delta
	var nearest: float = 11.0
	for i: int in range(_places.size()):
		if _found[i]:
			continue
		var away: float = gap(_places[i].global_position)
		if away < nearest:
			nearest = away
			if away < 1.9 and _reachable(i):
				_near = i
	# The laugh grows louder and more frequent as the seeker comes closer.
	if nearest < 11.0 and _giggle <= 0:
		_giggle = lerpf(0.9, 3.2, nearest / 11.0)
		stage.sound.play("star", lerpf(0.44, 0.09, nearest / 11.0), 1.62 + 0.2 * randf())


func _reachable(i: int) -> bool:
	return life.dive.trial.clear(hero(), hero().lerp(_places[i].global_position, 0.6))


func hint() -> String:
	return "Заглянуть · кто-то хихикает" if _near >= 0 else ""


func use(_player: PlayerScreen) -> bool:
	if _near < 0:
		return false
	var i: int = _near
	_found[i] = true
	_near = -1
	stage.effects.burst(_horses[i].model.global_position, Color("ffe3a8"), 40, 1.1, 0.9)
	stage.sound.play("lift", 0.5, 1.66)
	var left: int = 3 - count()
	stage.notice.emit(FOUND[i] + (" · осталось %d" % left if left else " · плывите к Бусинке!"))
	return true


func _pose(i: int, delta: float) -> void:
	var horse: SeaFigure = _horses[i]
	var before: Vector3 = horse.model.position
	var goal: Vector3 = _orbit(i)
	var rate: float = 3.2
	var hidden: bool = active and i < _places.size() and not _found[i]
	if hidden:
		var peek: float = pow(maxf(0, sin(stage.time * 0.72 + i * 2.1)), 6)
		var spot: HidingPlace = _places[i]
		goal = spot.to_global(spot.peek * lerpf(0.12, 1.0, peek))
		rate = 30
		var tint: Color = Color(1, 0.87, 0.55, 0.12 + 0.5 * peek)
		if gap(goal) < 14:
			life.shine(goal + Vector3.UP * 0.5, 0.9, tint)
	elif active:
		var back: int = maxi(0, _trail.size() - 1 - roundi((i + 1) * TRAIL / 0.12))
		if not _trail.is_empty():
			goal = _trail[back] + Vector3.UP * (0.75 + 0.14 * sin(stage.time * 2.4 + i * 1.8))
		rate = 5.0
	var local: Vector3 = life.dive.level.to_local(goal)
	horse.model.visible = goal.distance_to(hero()) < 30
	horse.model.position = before.lerp(local, 1 - exp(-delta * rate))
	var way: Vector3 = before - horse.model.position
	var fast: float = way.length() / maxf(0.001, delta)
	horse.pace = lerpf(horse.pace, clampf(fast / 2.0, 0, 1), 1 - exp(-delta * 5))
	if fast > 0.12 and not hidden:
		var turn: float = angle_difference(horse.model.rotation.y, atan2(way.x, way.z))
		horse.model.rotation.y += turn * (1 - exp(-delta * 6))
	elif hidden:
		horse.model.rotation.y = _places[i].global_rotation.y + 0.4 * sin(stage.time * 0.9 + i)
	if horse.model.visible:
		horse.animate(stage.time + i * 1.3, delta, false)


func _orbit(i: int) -> Vector3:
	var spin: float = stage.time * (1.9 if _dance > 0 else 0.62) + i * TAU / 3
	var wide: float = 1.3 + 0.35 * sin(stage.time * 0.5 + i)
	return _nest[i] + Vector3(cos(spin) * wide, 0.16 * sin(stage.time * 1.7 + i), sin(spin) * wide)


func guide() -> String:
	if count() == 3:
		return "Отведи коньков к Бусинке"
	return "Прятки · %d из 3 · ищи пузырьки" % count()


func rest() -> void:
	_trail.clear()
	_near = -1
