class_name HouseLife
extends RefCounted

## Each camera has its own locks and scene instance. The shared pathfinder
## receives a mask for the active residence and current landing on every query.
const OPENED: Dictionary[String,String] = {
	"wing": "Стеллаж открывается.",
	"grove": "Цветок проснулся, ветви расступились!",
	"star": "Астролябия открыла звёздный путь!",
	"tide": "Жемчужина раздвинула волны!",
}
var stage: Stage
var save: Progress
var walker: Traveller
var portals: Array[FacultyPortal] = []
var gate: FacultyPortal
var nearby: FacultyPortal
var suite: Campus
var amount: float = 0
var pearl: float = 0
var spell: float = 0
var room: String = ""
var spot: SchoolTrigger
var _lock_at: Vector3
var _closing: bool = false
## A riddle can open the door from the far end of its hall.
var _expected: bool = false
var _gift: bool = false
var _keepsakes: HouseKeepsakes
var _shell: bool = false
var _animation: CommonRoom
var _bookcase: WorldPiece
var _plate: Label3D
var _previous_bed: String = ""
var _riddles: Dictionary[FacultyPortal, SecretRiddle] = {}


func _init(world: Stage) -> void:
	stage = world
	save = world.save
	walker = world.traveller
	for campus: Campus in world.zones:
		portals.append_array(campus.portals)
	for portal: FacultyPortal in portals:
		var riddle: SecretRiddle = portal.get_node_or_null(portal.riddle) as SecretRiddle
		if riddle:
			_riddles[portal] = riddle
			riddle.setup(PupilVisitor.new(world))
			riddle.solved.connect(_solved.bind(portal))


## A plain door, or one that has already seen its riddle solved.
func familiar(portal: FacultyPortal) -> bool:
	return not _riddles.has(portal) or portal.house in save.passages


## The riddle of the visitor's own faculty, anywhere in its hall.
func challenge() -> SecretRiddle:
	for portal: FacultyPortal in _riddles:
		var riddle: SecretRiddle = _riddles[portal]
		if portal != gate and portal.house == save.house and riddle.inside():
			return riddle
	return null


func chosen_bed() -> int:
	return save.beds.get(str(save.hero), -1)


func at_bed() -> bool:
	return spot and spot.key == "bed" and chosen_bed() == spot.index


func can_change() -> bool:
	return room in ["", "passage", "lounge"]


func advance(delta: float) -> void:
	nearby = null
	var at: Vector3 = walker.hero.position
	for portal: FacultyPortal in portals:
		if portal.near(at):
			nearby = portal
			break
	if not gate and (not nearby or nearby.house != "tide"):
		_shell = false
	_puzzles(delta)
	pearl = move_toward(pearl, 1.0 if _shell else 0.0, delta / 0.65)
	if gate:
		_slide(delta, at)
	for portal: FacultyPortal in portals:
		if portal == gate or portal.house == "wing":
			continue
		var panel: WorldPiece = portal.entrance()
		if not panel:
			continue
		if portal.house == "tide":
			panel.phase = pearl * 0.5
		elif portal.house == "star":
			panel.phase = 0.5 * _dial(portal)
		else:
			panel.phase = 0
	spot = null
	room = ""
	if not suite:
		return
	if amount >= 0.96:
		var region: SceneLayout.Shape = walker.paths.surface(walker.point, walker.secret_mask)
		if region and region.required_mask & gate.access():
			room = region.zone
	for trigger: SchoolTrigger in suite.triggers:
		if not trigger.contains(at):
			continue
		if trigger.key == "magic" and room != "lounge":
			continue
		if trigger.key in ["bed", "brooms"] and room not in ["girls", "boys"]:
			continue
		spot = trigger
		if spot.key == "brooms":
			break
	spell = maxf(spell - delta, 0)
	_animation.animate(stage.time, spell)
	_remember(delta)
	_plate_update()
	if stage.context.ready_for_bed[save.player] and not at_bed():
		stage.context.cancel_sleep(save.player)


func _puzzles(delta: float) -> void:
	for portal: FacultyPortal in _riddles:
		var riddle: SecretRiddle = _riddles[portal]
		if riddle.is_visible_in_tree():
			riddle.advance(delta)
		elif portal != gate and riddle.state != SecretRiddle.State.IDLE:
			riddle.reset()
	var active: SecretRiddle = challenge()
	if not active:
		return
	if not save.house in save.passages:
		active.greet(delta)
	if save.house == "tide" and active.state == SecretRiddle.State.READY:
		_shell = true


## The dial follows the projected stars before the door knows its owner.
func _dial(portal: FacultyPortal) -> float:
	var centred: float = 1.0 - _offset(portal) if familiar(portal) else 0.0
	if not _riddles.has(portal) or not _riddles[portal] is StarRiddle:
		return centred
	var stars: StarRiddle = _riddles[portal]
	if not stars.active():
		return centred
	return maxf(centred, 1.0 - clampf(stars.error / 1.6, 0, 1))


## The keepsake wakes when its owner walks in, not behind the closed door.
func _remember(delta: float) -> void:
	if not _keepsakes:
		return
	var count: int = save.passages.get(gate.house, 0)
	_keepsakes.count = count - 1 if _gift else count
	_keepsakes.advance(delta)
	if not _gift or room != "lounge":
		return
	_gift = false
	_keepsakes.count = count
	stage.effects.burst(_keepsakes.place(count - 1), _keepsakes.tint, 52, 1.5, 1.3)
	stage.sound.play("star", 0.72, 1.2)
	var text: String = "%s · %d из %d" % [_keepsakes.caption, count, Progress.ROUNDS]
	if count < Progress.ROUNDS:
		text += ". " + _keepsakes.promise
	stage.advice.emit(text, 5.0)


func _solved(portal: FacultyPortal) -> void:
	var rounds: int = save.passages.get(portal.house, 0)
	if rounds < Progress.ROUNDS:
		save.passages[portal.house] = rounds + 1
		stage.context.ledger.store()
	walker.cancel()
	_open(portal)
	_expected = true
	_gift = rounds < Progress.ROUNDS
	stage.sound.play("seal", 0.86)
	stage.sound.play("lift", 0.74, 0.89)
	var ending: String = " Дверь тебя запомнила!" if rounds == 0 else " Проходи в гостиную!"
	stage.advice.emit(OPENED[portal.house] + ending, 3.6)


func _offset(door: FacultyPortal) -> float:
	if door != nearby or save.house != door.house:
		return 1
	var d: float = absf(door.to_local(walker.hero.position).x) - door.centre_width
	return 0 if d <= 0 else minf(1, d + 0.2)


func _slide(delta: float, at: Vector3) -> void:
	var local: Vector3 = gate.local_at(at)
	var away: bool = local.z > 7.46 or (local.z > 3.48 and absf(local.x) > 3.05)
	if _expected:
		_expected = away and local.z < 13.5
	elif away:
		_closing = true
	if _closing and local.z < 5.48 and absf(local.x) < 1.62:
		_closing = false
	amount = move_toward(amount, 0.0 if _closing else 1.0, delta / gate.opening_seconds)
	if gate.house == "wing":
		_bookcase.position = (
			_lock_at
			+ Vector3(-2.53 * smoothstep(0.16, 1, amount), 0, -0.87 * smoothstep(0, 0.26, amount))
		)
		_bookcase.visible = amount < 1.0
	else:
		gate.entrance().phase = 0.5 + amount
	if amount >= 0.96:
		walker.secret_mask |= gate.access()
	elif _closing:
		walker.secret_mask &= ~gate.access()
	if _closing and amount <= 0:
		reset()


func reset() -> void:
	if not gate:
		return
	if gate.house == "wing":
		_bookcase.position = _lock_at
		_bookcase.show()
	else:
		gate.entrance().phase = 0
	if gate.facade:
		gate.facade.show()
	if _riddles.has(gate):
		_riddles[gate].reset()
	suite.hide()
	stage.lights.sync_scene(suite)
	stage.zones.erase(suite)
	suite.queue_free()
	walker.secret_mask &= ~(SchoolPaths.FAMILY | SchoolPaths.UPSTAIRS)
	_animation = null
	suite = null
	gate = null
	spot = null
	_plate = null
	_previous_bed = ""
	amount = 0
	pearl = 0
	spell = 0
	_shell = false
	_closing = false
	_expected = false
	_gift = false
	_keepsakes = null
	room = ""


func _open(door: FacultyPortal) -> void:
	reset()
	gate = door
	if _riddles.has(gate):
		_riddles[gate].state = SecretRiddle.State.OPEN
	if gate.facade:
		gate.facade.hide()
	if gate.house == "wing":
		_bookcase = gate.entrance()
		_lock_at = _bookcase.position
	suite = gate.residence.instantiate() as Campus
	suite.transform = stage.global_transform.affine_inverse() * gate.global_transform
	stage.add_child(suite)
	stage.zones.append(suite)
	suite.set_season(School.SEASONS.find(walker.season))
	stage.lights.sync_scene(suite)
	_animation = CommonRoom.new(suite, gate.house)
	_keepsakes = suite.get_node_or_null("Keepsakes") as HouseKeepsakes
	if _keepsakes:
		_keepsakes.count = save.passages.get(gate.house, 0)


func hint() -> String:
	var active: SecretRiddle = challenge()
	if active and not (nearby and familiar(nearby) and not active.urgent()):
		var next: String = active.hint()
		if next:
			return next
	if nearby and nearby != gate:
		var prompt: String = "Вход"
		if nearby.house == save.house:
			match nearby.house:
				"wing":
					prompt = "Книга"
				_ when not familiar(nearby):
					prompt = "Осмотреть дверь"
				"star":
					prompt = "Повернуть диск" if _offset(nearby) == 0 else "Настроить диск"
				"grove":
					prompt = "Разбудить цветок"
				"tide":
					prompt = "Вставить жемчужину" if _shell else "Раскрыть раковину"
		return prompt + " · " + str(School.house(nearby.house).name)
	if spot:
		match spot.key:
			"magic":
				return spot.caption if spell <= 0 else ""
			"brooms":
				return "К полю «Квиддич»" if save.broom else spot.caption
			"bed":
				if chosen_bed() < 0:
					return "Выбрать кровать №%d" % (spot.index + 1)
				if at_bed():
					return (
						"Отменить ожидание" if stage.context.ready_for_bed[save.player] else "Спать"
					)
	return ""


func _unlock(player: PlayerScreen) -> void:
	if nearby.house != save.house:
		if not save.house:
			player.ui.toast("Сначала выбери факультет в меню 1 сентября.")
		else:
			player.ui.toast(
				(
					"Здесь живёт факультет «%s». Ищи свой герб на карте замка."
					% School.house(nearby.house).name
				),
				3.7
			)
		return
	if not familiar(nearby):
		stage.advice.emit(_riddles[nearby].invitation, 5.0)
		stage.sound.play("star", 0.4, 0.8)
		return
	if nearby.house == "star" and _offset(nearby) > 0:
		player.ui.toast("Шагни к середине ковра, чтобы звёзды совпали.")
		return
	walker.cancel()
	stage.fire(nearby.aim(), stage.effects.wand_color)
	if nearby.house == "tide" and not _shell:
		_shell = true
		stage.sound.play("star", 0.9, 1.26)
		player.ui.toast("Коснись жемчужины, чтобы открыть проход.")
		return
	_open(nearby)
	stage.sound.play("pages" if nearby.house == "wing" else "seal", 0.86)
	stage.sound.play("lift", 0.74, 0.89)
	player.ui.toast(OPENED[gate.house] + " Проходи в гостиную!", 2.8)


func _aim(point: Vector3, radius: float, cursor: Vector2) -> bool:
	return SecretRiddle.on_target(stage.camera, point, radius, cursor)


func use(player: PlayerScreen, cursor: Vector2 = Vector2.INF) -> bool:
	var active: SecretRiddle = challenge()
	if active and not (nearby and familiar(nearby) and not active.urgent()):
		if active.use(cursor):
			return true
	if nearby and nearby != gate:
		if not _aim(nearby.aim(), 0.7 if nearby.house == "wing" else 1.31, cursor):
			return false
		_unlock(player)
		return true
	if not suite or not room:
		return false
	if spot and spot.key == "magic" and spell <= 0:
		var target: WorldAnchor = spot.get_parent().get_node_or_null("Focus")
		if not target or not _aim(target.global_position, target.radius, cursor):
			return false
		spell = 6.0
		stage.fire(target.global_position, stage.effects.wand_color)
		stage.sound.play("star", 0.57)
		return true
	if room not in ["girls", "boys"]:
		return false
	if spot and spot.key == "brooms":
		var handle: WorldAnchor = spot.get_parent().get_node_or_null("Handle")
		if handle and _aim(handle.global_position, handle.radius, cursor):
			_acquire(player, handle.global_position)
			return true
	var marker: WorldAnchor = _pick_bed(cursor)
	if marker:
		_bed(player, marker)
		return true
	return false


func _pick_bed(cursor: Vector2) -> WorldAnchor:
	var best: float = INF
	var choice: WorldAnchor
	for marker: WorldAnchor in suite.anchors:
		if marker.key != "bed" or absf(marker.global_position.y - walker.floor_y) > 1.67:
			continue
		if (
			cursor == Vector2.INF
			and (not spot or spot.key != "bed" or spot.get_parent() != marker.get_parent())
		):
			continue
		var gap: float = marker.global_position.distance_squared_to(walker.hero.position)
		if gap < best and _aim(marker.global_position, marker.radius, cursor):
			best = gap
			choice = marker
	return choice


func _acquire(player: PlayerScreen, at: Vector3) -> void:
	var fresh: bool = not save.broom
	if fresh:
		save.broom = true
		stage.context.ledger.store()
		stage.fire(at, stage.effects.wand_color)
		stage.sound.play("star", 0.8, 1.16)
	player.command("to/pitch")
	var lead: String = "Метла твоя!" if fresh else "Квиддич"
	var button: String = "L" if save.player else "G"
	player.ui.toast(lead + " Иди по стрелке или удерживай " + button, 4.6)


func _bed(player: PlayerScreen, marker: WorldAnchor) -> void:
	if chosen_bed() < 0:
		save.beds[str(save.hero)] = marker.index
		stage.context.ledger.store()
		stage.fire(marker.global_position, stage.effects.wand_color)
		stage.sound.play("star", 0.8, 1.17)
		player.ui.toast("Кровать №%d теперь твоя!" % (marker.index + 1))
	elif chosen_bed() != marker.index:
		player.ui.toast("Твоя кровать №%d. Над ней светится имя." % (chosen_bed() + 1))
	elif not at_bed():
		player.ui.toast("Подойди к своей кровати, чтобы лечь спать.")
	else:
		walker.cancel()
		walker.velocity = Vector2.ZERO
		stage.context.sleep(save.player)


func _plate_update() -> void:
	var current: String = str(save.hero) + "_" + str(chosen_bed()) + "_" + save.hero_name()
	if _previous_bed != current:
		_previous_bed = current
		if _plate:
			_plate.queue_free()
			_plate = null
		for marker: WorldAnchor in suite.anchors:
			if marker.key != "nameplate" or marker.index != chosen_bed():
				continue
			var high: bool = suite.to_local(marker.global_position).y > 4
			if high != (save.hero == 1):
				continue
			_plate = Label3D.new()
			_plate.font = SpellPage.DISPLAY
			_plate.text = save.hero_name()
			_plate.font_size = 82
			_plate.pixel_size = minf(
				0.0058,
				(
					1.8
					/ maxf(
						1,
						(
							SpellPage
							. DISPLAY
							. get_string_size(_plate.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 82)
							. x
						)
					)
				)
			)
			_plate.modulate = Color("fff7a6")
			_plate.outline_modulate = Color("7e381e")
			_plate.outline_size = 11
			_plate.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
			marker.add_child(_plate)
			break
	if _plate:
		_plate.position.y = sin(stage.time * 1.78) * 0.043
