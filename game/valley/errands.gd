class_name ValleyErrands
extends RefCounted

signal unlocked(marker: SchoolTrigger)

const LIGHTS: Array[String] = ["stones", "crystals", "mill"]

var beacons: Array[SchoolTrigger] = []
var mail: SchoolTrigger
var garden: SchoolTrigger
var nearby: SchoolTrigger
var lake: LakeGame
var _stage: Stage
var _save: Progress
var _origins: Dictionary[SchoolTrigger,Transform3D] = {}
var _carried: Node3D
var _rose_size: float = 0


func _init(stage: Stage) -> void:
	_stage = stage
	_save = stage.save
	lake = LakeGame.new(stage)
	for area: Campus in [stage.court, stage.valley]:
		for volume: SchoolTrigger in area.triggers:
			match volume.key:
				"beacon":
					beacons.append(volume)
					var beacon: WorldPiece = volume.get_node("Star")
					_origins[volume] = beacon.transform
				"owls":
					mail = volume
					var envelope: WorldPiece = volume.get_node("Magic")
					_origins[volume] = envelope.transform
				"garden":
					garden = volume
					var rose: WorldPiece = volume.get_node("Magic")
					_origins[volume] = rose.transform
	_rose_size = 1 if "letter" in _save.medals else 0
	advance(0)


func destination() -> String:
	if _save.errands:
		for i: int in range(LIGHTS.size()):
			if i not in _save.beacons:
				return LIGHTS[i]
	return "hut"


func advance(delta: float) -> void:
	var t: float = _stage.time
	var hero: SchoolActor = _stage.traveller.hero
	lake.advance(delta)
	nearby = null
	for marker: SchoolTrigger in beacons:
		var lit: bool = marker.index in _save.beacons
		var gem: WorldPiece = marker.get_node("Star")
		gem.visible = lit or _save.errands
		if not gem.visible:
			continue
		var model: String = "lit" if lit else "beacon"
		if gem.model != model:
			gem.model = model
		gem.transform = _origins[marker]
		gem.rotation.y += t * 0.94
		gem.position.y += sin(2 * t + marker.index) * 0.23
		var lantern: OmniLight3D = gem.get_node("Spark")
		lantern.light_color = Conjuring.AMBER if lit else Conjuring.BLUE
		if not lit and marker.contains(hero.position):
			nearby = marker
	var delivered: bool = "letter" in _save.medals
	if mail:
		var envelope: WorldPiece = mail.get_node("Magic")
		envelope.visible = not delivered and not _save.letter
		if envelope.visible:
			envelope.transform = _origins[mail]
			envelope.position.y += sin(t * 2.63) * 0.073
			envelope.rotation.z += sin(t * 1.67) * 0.15
			if mail.contains(hero.position):
				nearby = mail
	if garden:
		var bloom: WorldPiece = garden.get_node("Magic")
		bloom.visible = delivered
		if delivered:
			_rose_size = lerpf(_rose_size, 1, 1 - exp(-delta * 4))
			bloom.transform = _origins[garden]
			bloom.scale *= maxf(0.001, _rose_size * (1.08 + 0.07 * sin(t * 2.9)))
			bloom.rotation.z += 0.28 * sin(t * 0.92)
		elif _save.letter and garden.contains(hero.position):
			nearby = garden
	if _save.letter and not delivered and not _stage.assembly and hero.visible:
		if not _carried:
			_carried = ArtPack.get_pack("magic").make("letter")
			_stage.add_child(_carried)
			_carried.scale = Vector3.ONE * 0.53
		_carried.show()
		var offset: Vector3 = Vector3(0.68, 1.79 + 0.073 * sin(t * 2.63), -0.15)
		_carried.position = hero.position + offset.rotated(Vector3.UP, hero.rotation.y)
		_carried.rotation = Vector3(0, hero.rotation.y, 0.15 * sin(t * 1.67))
	elif _carried:
		_carried.hide()


func hint() -> String:
	if lake.active:
		return "Поймать светлячка"
	return nearby.caption if nearby else ""


func cast(cursor: Vector2, assist: bool) -> bool:
	if lake.active:
		lake.cast(cursor, assist)
		return true
	if not nearby or _stage.clock.current:
		return false
	var marker: SchoolTrigger = nearby
	if marker == mail:
		var message: Node3D = marker.get_node("Magic")
		_stage.fire(message.global_position, Conjuring.AMBER)
		_save.letter = true
		_stage.sound.play("pages")
		_stage.context.ledger.store()
		advance(0)
	unlocked.emit(marker)
	return true


func restore_light(marker: SchoolTrigger) -> void:
	if marker == garden:
		if not _save.letter or "letter" in _save.medals:
			return
		var rose: Node3D = marker.get_node("Magic")
		_stage.fire(rose.global_position, Conjuring.ROSE)
		award("letter", "Совиная почта")
		advance(0)
		return
	if marker not in beacons or not _save.errands or marker.index in _save.beacons:
		return
	var gem: Node3D = marker.get_node("Star")
	_stage.fire(gem.global_position, Conjuring.AMBER)
	_save.beacons.append(marker.index)
	_stage.sound.play("star", 0.78)
	if _save.beacons.size() == LIGHTS.size():
		_stage.notice.emit("Маяки горят! Вернись к лесничему.")
	else:
		_stage.notice.emit("Маяк зажжён · %d / %d" % [_save.beacons.size(), LIGHTS.size()])
	_stage.context.ledger.store()
	advance(0)


func award(id: String, name: String) -> void:
	if not _save.award(id):
		return
	if id != "brew":
		_stage.effects.celebrate(_stage.traveller.hero.position)
	_stage.sound.play("seal")
	_stage.context.ledger.store()
	var text: String = "Награда · " + name
	if _save.has_all():
		text = "Семь наград! Открой дневник, чтобы увидеть финал."
	_stage.notice.emit(text)


func talk(menu: SchoolMenu, id: int) -> void:
	var info: Dictionary = School.inhabitants[id]
	var speaker: String = info.name
	var role: String = info.role
	if id == 1:
		var griffin: String = "Сумрак" if _save.player else "Иней"
		if not _save.errands:
			(
				menu
				. open(
					"talk",
					speaker,
					role,
					(
						griffin
						+ " возвращается по свету маяков. Они погасли у древних камней, на поляне кристаллов и у мельницы. В каждом есть маленькое небо с зеркалами. Помоги месяцу дотянуться лучом до звёзд!"
					)
				)
			)
			menu.add("errand", "Взять задание", "star8", "", true)
		elif _save.beacons.size() == LIGHTS.size():
			menu.open(
				"talk",
				speaker,
				role,
				(
					"Смотри, как светится долина! Теперь даже в метель "
					+ griffin
					+ " найдёт дорогу домой."
				)
			)
			if "keeper" not in _save.medals:
				menu.add("keeper", "Получить знак лесничего", "hut", "", true)
		else:
			(
				menu
				. open(
					"talk",
					speaker,
					role,
					"Подойди к голубой звезде и взмахни палочкой. Поворачивай зеркала, пока не загорятся все звёзды. Розовый кристалл делит луч надвое."
				)
			)
			menu.add("to/" + destination(), "К следующему маяку", "star8", "", true)
	else:
		if _save.lake_best > 0 and "skater" not in _save.medals:
			menu.open(
				"talk",
				speaker,
				role,
				"Все семеро на месте! Теперь озеро будет светиться до самого утра."
			)
			menu.add("skater", "Забрать лунную звезду", "star8", "", true)
		else:
			menu.open(
				"talk",
				speaker,
				role,
				"Помоги вернуть огоньки в мой фонарь. Поймай палочкой 7 светлячков за 30 секунд!"
			)
			menu.add(
				"ice",
				"Улучшить время" if _save.lake_best > 0 else "Ловить светлячков",
				"waves",
				"",
				true
			)
	menu.add("close", "До встречи", "right")
	menu.conversation = true
