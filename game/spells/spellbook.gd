class_name Spellbook
extends RefCounted

## Learned magic of one pupil. The wand itself is not a spell here. It
## always lights lanterns, collects and opens things without a lesson.
const SUMMONS: Array[String] = ["broom", "griffin"]
const LESSON_CHARMS: Array[String] = ["shield", "vision"]
const SKY_CHARMS: Array[String] = ["tailwind", "starstep"]
const CHARMS: Array[String] = LESSON_CHARMS + SKY_CHARMS
const FORMS: Array[String] = HeroForm.IDS
const TITLES: Dictionary[String, String] = {
	"broom": "Метла",
	"griffin": "Грифон",
	"shield": "Защита",
	"vision": "Прорицание",
	"tailwind": "Попутный ветер",
	"starstep": "Звёздный шаг",
	"form": "Облик",
	"mouse": "Мышка",
	"cat": "Кошка",
	"dog": "Собака",
	"eagle": "Орёл",
	"fox": "Лиса",
	"fish": "Рыба",
	"mole": "Крот",
	"book": "Книга",
}
const NOTES: Dictionary[String, String] = {
	"broom": "Прилетает на открытом месте",
	"griffin": "Прилетает на открытом месте",
	"shield": "Щит вокруг героя",
	"vision": "Показывает путь к цели",
	"tailwind": "Беги на 65 % быстрее · 20 с",
	"starstep": "Высокий прыжок и плавный спуск · 20 с",
	"mouse": "Пролезет в самую узкую щель",
	"cat": "Кошачий облик",
	"dog": "Собачий облик",
	"eagle": "Взлетает на открытом месте по кнопке прыжка",
	"fox": "Лисий облик",
	"fish": "Быстро плавает в озере и в реке",
	"mole": "Роет подземные ходы на открытом воздухе",
}
const SYMBOLS: Dictionary[String, String] = {
	"broom": "broom",
	"griffin": "wing",
	"shield": "shield",
	"vision": "vision",
	"tailwind": "wind",
	"starstep": "jump",
	"form": "form",
	"book": "spellbook",
}
const TINTS: Dictionary[String, Color] = {
	"broom": Color("ffc27a"),
	"griffin": Color("f7e3b0"),
	"shield": Color("8fd8ff"),
	"vision": Color("d9adff"),
	"tailwind": Color("7ffff3"),
	"starstep": Color("ffce66"),
	"form": Color("8ff0c4"),
	"book": Color("ffd28b"),
}
const LESSONS: Dictionary[String, String] = {
	"broom": "wind/broom",
	"griffin": "wind/griffin",
	"shield": "school/19",
	"vision": "school/20",
	"mouse": "school/18",
	"cat": "school/18",
	"dog": "school/18",
	"eagle": "school/18",
	"fox": "school/18",
	"fish": "school/18",
}
const SHIELD_TIME: float = 8.0
const VISION_TIME: float = 7.0

var burrow: BurrowMap
var _stage: Stage
var _left: Dictionary[String, float] = {}
var _answers: Array[Callable] = []
var _ward: WardSphere
var _trail: Glints
var _path: PackedVector3Array = []


func _init(stage: Stage) -> void:
	_stage = stage


static func symbol(id: String) -> String:
	return "beast-" + id if id in FORMS else SYMBOLS[id]


static func tint(id: String) -> Color:
	return TINTS["form" if id in FORMS else id]


## A sealed door or a story scene may use a charm in its own way. The
## callable takes (player: PlayerScreen, id: String) and returns true when
## it has handled the spell. Freed objects drop out by themselves.
func answer(listener: Callable) -> void:
	if listener not in _answers:
		_answers.append(listener)


func knows(id: String) -> bool:
	if id in SUMMONS:
		return _stage.airschool.can_summon(id)
	return _stage.save.knows(id)


func forms() -> Array[String]:
	return FORMS.filter(func(id: String) -> bool: return _stage.save.knows(id))


## Every spell which still has a lesson ahead. Animals are studied in a
## fixed order, so only the nearest one is offered.
func ahead() -> Array[String]:
	var result: Array[String] = []
	for id: String in SUMMONS + LESSON_CHARMS:
		if not knows(id):
			result.append(id)
	for id: String in SpellCourse.FORMS:
		if not _stage.save.knows(id):
			result.append(id)
			break
	return result


func active(id: String) -> bool:
	return left(id) > 0


## Fraction of the time remaining.
func left(id: String) -> float:
	if id in SKY_CHARMS:
		var sky: WindMagic = _stage.traveller.wind
		return sky.left(id) if sky else 0
	return _left.get(id, 0.0) / (SHIELD_TIME if id == "shield" else VISION_TIME)


func charm(player: PlayerScreen, id: String) -> void:
	if _stage.traveller.form:
		player.ui.toast("Сначала вернись в свой облик")
		return
	if id in SKY_CHARMS:
		if knows(id):
			WindMagic.cast(player, id)
		return
	if _handled(player, id):
		return
	var hero: Vector3 = _stage.traveller.hero.position + Vector3.UP
	if id == "vision" and not _foresee(player):
		return
	_left[id] = SHIELD_TIME if id == "shield" else VISION_TIME
	_stage.sound.play("star", 0.6, 0.74 if id == "shield" else 1.32)
	_stage.effects.burst(hero, tint(id), 34, 1.3, 0.9)


func _handled(player: PlayerScreen, id: String) -> bool:
	_answers = _answers.filter(func(item: Callable) -> bool: return item.is_valid())
	for listener: Callable in _answers:
		if listener.call(player, id):
			return true
	return false


func transform(player: PlayerScreen, id: String) -> void:
	var walker: Traveller = _stage.traveller
	if not id.is_empty() and id not in forms():
		return
	if id and id != walker.form and _handled(player, id):
		return
	walker.change_form("" if id == walker.form else id)
	if walker.form == "eagle" and not _stage.depths.active and not _stage.clouds.active:
		player.ui.toast("Орёл · На открытом месте нажми прыжок для взлёта", 4.2)
		return
	if walker.form:
		var key: String = "Коснись лапы внизу"
		if player.controls.device >= 0:
			key = "Крестовина вверх"
		elif not player.ui.touch_mode:
			key = "Нажми " + SpellBar.key_name("form", _stage.save.player)
		player.ui.toast("%s · %s, чтобы вернуться" % [TITLES[walker.form], key], 3.6)


## Used by places which call for another shape, such as a narrow gap.
func offer_forms(player: PlayerScreen) -> void:
	if forms().is_empty():
		SpellIndex.open(player, "mouse")
	elif _stage.traveller.form.is_empty():
		player.ui.spells.unfold()


func _foresee(player: PlayerScreen) -> bool:
	var walker: Traveller = _stage.traveller
	if walker.destination.is_empty():
		player.ui.toast("Выбери цель на карте или в дневнике, и чары покажут путь", 4)
		return false
	_path.clear()
	var points: PackedVector2Array = walker.route.duplicate()
	if points.is_empty():
		points.append(walker.goal)
	var last: Vector2 = walker.point
	var mask: int = walker.secret_mask
	for turn: Vector2 in points:
		var count: int = maxi(1, ceili(last.distance_to(turn) / 0.7))
		for i: int in range(1, count + 1):
			var at: Vector2 = last.lerp(turn, i / float(count))
			mask = walker.paths.settle(at, mask)
			_path.append(Vector3(at.x, walker.paths.height(at, mask) + 0.34, at.y))
			if _path.size() >= 60:
				return true
		last = turn
	return true


func advance(delta: float) -> void:
	if _stage.traveller.wind:
		_stage.traveller.wind.advance(delta)
	for id: String in _left.keys():
		_left[id] = maxf(0, _left[id] - delta)
		if _left[id] == 0:
			_left.erase(id)
	_shield()
	_sparkle()


func _shield() -> void:
	if not active("shield"):
		if _ward:
			_ward.hide()
		return
	if not _ward:
		_ward = WardSphere.new()
		_stage.add_child(_ward)
	var remaining: float = _left["shield"]
	_ward.present(_stage.traveller.hero, SHIELD_TIME - remaining, remaining)


func _sparkle() -> void:
	if not active("vision"):
		if _trail:
			_trail.hide()
		return
	if not _trail:
		_trail = Glints.new()
		_trail.setup(60, 1.6, 0.6)
		_stage.add_child(_trail)
	_trail.show()
	_trail.begin()
	var age: float = VISION_TIME - _left["vision"]
	var fade: float = smoothstep(0, 1.2, _left["vision"])
	for i: int in range(_path.size()):
		# The light runs ahead of the hero and then keeps pulsing.
		var shown: float = smoothstep(i * 0.04, i * 0.04 + 0.35, age) * fade
		var pulse: float = 0.6 + 0.4 * sin(age * 4.6 - i * 0.55)
		var lift: Vector3 = Vector3.UP * 0.09 * sin(age * 2.1 + i * 0.9)
		_trail.put(_path[i] + lift, 0.2 + 0.24 * pulse, Color(TINTS["vision"], shown * pulse))
	_trail.end()
