class_name ThicketQuest
extends RefCounted

## Each side of the screen owns its trees, visitors, loan and route.
const SEPTEMBER_SIXTH: int = 5
const ARCHES: Vector2 = Vector2(12, 97.5)
const MEADOW: Vector2 = Vector2(12, 82)
const FIELD: Vector2 = Vector2(19, 143)
const ROOTS: Vector2 = Vector2(8.76, 106.37)
const TITLE: String = "Заросшие арки"

var lada: SchoolActor
var gnome: Buravchik
var hat: MeshInstance3D
var trees: Node3D
var mark: MeshInstance3D
var _stage: Stage
var _bridge: RailBridge
var _keeper: Centaur
var _cry: MeshInstance3D
var _echo: float = 0
var _on_meadow: bool = false
var _scouting: bool = false
var _searching: bool = false
var _land_first: bool = false
var _piers: PackedVector3Array = []
var _save: Progress:
	get:
		return _stage.save
var _walker: Traveller:
	get:
		return _stage.traveller


func _init(world: Stage) -> void:
	_stage = world
	_bridge = world.valley.get_node("Railway")
	for resident: Centaur in world.forest.residents:
		if resident.index == 0:
			_keeper = resident
			break


## A pupil can have collected a house broom without taking the flying
## lesson yet. In that case Lada helps them summon their own broom.
static func can_fly(save: Progress) -> bool:
	return (
		save.thicket in ["flight", "centaur", "gnome", "hat", "return"]
		and (save.borrowed_broom or save.broom)
	)


func _needs_broom() -> bool:
	return not (_save.broom or _save.knows("broom") or _save.knows("griffin"))


func _ready() -> bool:
	return _save.day >= SEPTEMBER_SIXTH or not _save.thicket.is_empty()


func _record(step: String) -> void:
	_save.thicket = step
	_stage.context.ledger.store()


func _on_foot() -> bool:
	return (
		not _stage.flight.active
		and not _stage.assembly
		and not _stage.in_dialogue()
		and not _stage.clock.current
		and not _stage.depths.active
		and not _stage.finale.active
		and not _stage.airschool.active
		and _stage.rail.place == RailJourney.Place.GROUNDS
		and _walker.paths == _stage.context.paths
	)


func _overgrow() -> void:
	trees = Node3D.new()
	trees.name = "Заросли"
	_bridge.add_child(trees)
	for pier: RailPier in _bridge.supports():
		var tree: MeshInstance3D = ThicketCraft.make(trees, "tangle")
		tree.transform = _bridge.local_pose(pier)
		_piers.append(tree.global_position)
		tree.scale.y = 0.96 + 0.14 * sin(tree.position.x)
		tree.visibility_range_end = 86
		tree.visibility_range_end_margin = 8
		tree.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mark = ThicketCraft.make(_stage.valley, "mark")
	_unlit(mark)
	mark.hide()


func _unlit(mesh: MeshInstance3D) -> void:
	var paint: StandardMaterial3D = mesh.material_override as StandardMaterial3D
	paint.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	paint.disable_fog = true
	mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func _near_span() -> bool:
	if not trees.is_visible_in_tree() or absf(_walker.point.y - 96) > 40:
		return false
	for pier: Vector3 in _piers:
		if pier.distance_squared_to(_walker.hero.position) < 14.5 * 14.5:
			return true
	return false


func _meet_lada() -> void:
	if not lada:
		lada = SchoolActor.new()
		lada.name = "Лада"
		lada.scale = Vector3.ONE * 0.97
		_stage.valley.add_child(lada)
	var paths: SchoolPaths = _stage.context.paths
	var hero: Vector2 = _walker.point
	var start: Vector2 = ARCHES + Vector2(-1.71, 3.75)
	if hero.distance_to(start) > 14 or not paths.clear_segment(hero, start):
		# The same encounter can start under a different arch.
		for i: int in range(8):
			var offset: Vector2 = Vector2.UP.rotated(-_walker.yaw + i * PI / 4) * 5.3
			if paths.clear_segment(hero, hero + offset):
				start = hero + offset
				break
	lada.position = paths.ground(start)
	lada.show_model("hero_school", "2_0_1_" + School.season(_save.day))
	lada.show()
	if _save.thicket.is_empty():
		_record("canopy")


func _approach(delta: float) -> void:
	if _stage.in_dialogue():
		return
	if not _near_span() or not _on_foot():
		if lada:
			lada.hide()
		return
	if not lada or not lada.visible:
		_meet_lada()
	var paths: SchoolPaths = _stage.context.paths
	var from: Vector2 = SchoolPaths.flat(lada.position)
	var offset: Vector2 = _walker.point - from
	var distance: float = offset.length()
	# Leave room beside the hero's shoulder, even if they were running
	# towards her when she set off. Keep the two faces clear on a phone.
	var greeting: Vector2 = _walker.point + Vector2(1.44, -1.72).rotated(-_walker.yaw)
	if not paths.can_step(greeting):
		greeting = _walker.point - offset.normalized() * 1.91
	var stride: float = minf(from.distance_to(greeting), delta * 4.65)
	if stride > 0:
		var step: Vector2 = from.direction_to(greeting) * stride
		lada.position = paths.ground(paths.slide(from, step, 0))
	lada.pace = move_toward(lada.pace, 1.0 if stride > 0.002 else 0.0, delta * 7.0)
	lada.rotation.y = atan2(-offset.x, -offset.y)
	lada.target = _walker.hero.position + Vector3.UP * 1.41
	lada.greet = 0.93 if distance < 3.3 else 0.0
	lada.animate(delta)


func _wait_at_arch(delta: float) -> void:
	if not lada or not lada.visible:
		return
	var offset: Vector2 = _walker.point - SchoolPaths.flat(lada.position)
	if offset.length_squared() > 25 * 25:
		lada.hide()
		return
	lada.greet = move_toward(lada.greet, 0, delta * 0.6)
	lada.pace = move_toward(lada.pace, 0, delta * 7.0)
	lada.rotation.y = lerp_angle(lada.rotation.y, atan2(-offset.x, -offset.y), delta * 4.0)
	lada.target = _walker.hero.position + Vector3.UP * 1.41
	lada.animate(delta)


func _woods(delta: float) -> void:
	var local: bool = _walker.point.distance_squared_to(Buravchik.HOME) < 60 * 60
	if not local and _save.thicket != "done":
		if gnome:
			gnome.hide()
		return
	if not gnome:
		gnome = Buravchik.new()
		_stage.valley.add_child(gnome)
		gnome.position = _stage.context.paths.ground(Buravchik.HOME)
	gnome.show()
	gnome.advance(_stage, delta)


func _search() -> void:
	if not hat:
		hat = ThicketCraft.make(_bridge, "hat")
		hat.global_position = _stage.context.paths.ground(ROOTS) + Vector3.UP * 0.13
		hat.rotation = Vector3(-0.15, 2.8, 0.17)
		hat.scale = Vector3.ONE * 1.16
		hat.material_override = FacetModel.paint(Color.WHITE, 0.11)
	# The compass stops at the search area. Neither the route nor the
	# exclamation mark ever reveals the hat, even on a second visit.
	var here: bool = _walker.point.distance_squared_to(ARCHES) < 3.1 * 3.1
	if here and not _searching and _on_foot():
		_stage.advice.emit("Под арками · Поищи красную шляпку среди корней", 4.5)
	_searching = here


func _flight() -> void:
	var pilot: Pilot = _stage.flight
	if _stage.airschool.active or _stage.cup.playing or pilot.race.active or pilot.voyage >= -1:
		return
	if not pilot.active:
		_scouting = false
		var ready: bool = _walker.point.distance_to(MEADOW) < 2.25
		if ready and not _on_meadow:
			_stage.advice.emit("Призови метлу или грифона и лети к полю за арками", 4.4)
		_on_meadow = ready
		return
	if not _scouting:
		_scouting = true
		if _walker.destination.is_empty() and _walker.point.distance_to(ARCHES) < 38:
			pilot.guide("thicket-scout", "Облети поле", FIELD, PI)
	var near: bool = _walker.point.distance_to(Vector2(51, 146)) < 45
	if not near or pilot.altitude() < 1.7:
		return
	_record("centaur")
	_echo = 3.4
	_cry = ThicketCraft.make(_stage.valley, "call")
	_unlit(_cry)
	ThicketCall.play(_stage.sound)
	_stage.advice.emit("А-а-а!.. Кто-то кричит в лесу! Спроси у Яра", 5.2)
	var guided: bool = _walker.destination in ["thicket-scout", "pitch"] and pilot.landing.is_finite()
	if guided:
		# Redirect the assisted flight before it touches down at the pitch.
		pilot.landing = Vector2.INF
	if pilot.landing.is_finite():
		_land_first = true
		return
	_follow_cry()
	if guided:
		pilot.land(true)


func _follow_cry() -> void:
	var clearing: Dictionary = _stage.context.paths.waypoints.glade0
	var point: Vector2 = SchoolPaths.flat(School.point(clearing))
	var angle: float = clearing.angle
	if _stage.flight.active:
		_stage.flight.guide("thicket-yar", "Яр", point, angle)
	else:
		_walker.guide("thicket-yar", "Яр", point, angle)


func _echo_marks(delta: float) -> void:
	_echo -= delta
	if _echo <= 0:
		_cry.queue_free()
		_cry = null
		return
	var camera: Camera3D = _stage.camera
	var direction: Vector3 = camera.to_local(_keeper.piece.global_position).normalized()
	var size: float = 0.78 + 0.21 * cos(10 * _echo)
	var offset: Vector3 = Vector3(direction.x * 2.3, 0.13, -9)
	_cry.global_transform = Transform3D(
		camera.basis.scaled(Vector3.ONE * size), camera.to_global(offset)
	)


func _target() -> Node3D:
	match _save.thicket:
		"canopy":
			return lada
		"centaur":
			return _keeper.piece
		"gnome", "return":
			return gnome
		"hat":
			return hat
	return null


func _signal() -> void:
	var subject: Node3D = _target()
	mark.hide()
	if not subject or subject == hat or not subject.is_visible_in_tree() or _stage.in_dialogue():
		return
	var distance: float = _walker.hero.position.distance_to(subject.global_position)
	if distance > 37:
		return
	var high: float = 3.61 if subject == _keeper.piece else 2.26 if subject == lada else 1.89
	var height: float = high + 0.079 * sin(_stage.time * 3.85)
	mark.global_position = subject.global_position + Vector3.UP * height
	var size: float = clampf(distance * 0.11, 0.86, 2.45)
	mark.global_basis = _stage.camera.global_basis.scaled(Vector3.ONE * size)
	mark.show()


func advance(delta: float) -> void:
	if not _ready():
		if trees:
			trees.hide()
		return
	if _save.thicket == "done":
		if gnome and gnome.visible:
			_woods(delta)
		return
	if not trees:
		_overgrow()
	elif not trees.visible:
		trees.show()
	if _stage.rail.away():
		mark.hide()
		return
	if _cry:
		_echo_marks(delta)
	if _save.thicket not in ["", "canopy"]:
		_wait_at_arch(delta)
	match _save.thicket:
		"", "canopy":
			_approach(delta)
		"flight":
			_flight()
		"centaur":
			if _land_first and _on_foot():
				_land_first = false
				_follow_cry()
		"gnome", "return":
			_woods(delta)
		"hat":
			_woods(delta)
			_search()
	_signal()


func hint() -> String:
	var subject: Node3D = _target()
	if not subject or not subject.is_visible_in_tree() or not _on_foot():
		return ""
	if subject == _keeper.piece:
		return "Поговорить · Яр" if _stage.forest.nearest == _keeper else ""
	var range_now: float = 1.86 if subject == hat else 3.45
	if subject.global_position.distance_to(_walker.hero.position) > range_now:
		return ""
	match _save.thicket:
		"canopy":
			return "Поговорить · Лада"
		"gnome":
			return "Поговорить · Гном"
		"hat":
			return "Поднять шляпку"
		"return":
			return "Вернуть шляпку"
	return ""


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if hint().is_empty():
		return false
	var node: Node3D = _target()
	var height: float = 1.95 if node == _keeper.piece else 1.06 if node == lada else 0.61
	var at: Vector3 = node.global_position + Vector3.UP * (0.18 if node == hat else height)
	var radius: float = 0.51 if node == hat else maxf(0.82, height * 0.73)
	var aim: bool = SecretRiddle.on_target(_stage.camera, at, radius, cursor)
	if not aim and mark.visible:
		aim = SecretRiddle.on_target(_stage.camera, mark.global_position, 0.48, cursor)
	return aim and use(player)


func _line(player: PlayerScreen, speaker: String, text: String) -> void:
	player.menu.open("thicket", speaker, TITLE, text)
	player.menu.conversation = true
	_stage.reply()
	_stage.sound.play("pages", 0.42)


func _offer(menu: SchoolMenu, label: String) -> void:
	menu.add("thicket-accept", label, "right", "", true)
	menu.add("close", "Не сейчас", "left")


func use(player: PlayerScreen) -> bool:
	if hint().is_empty():
		return false
	player.controls.clear()
	_walker.cancel()
	_walker.velocity = Vector2.ZERO
	if _save.thicket == "hat":
		hat.hide()
		_stage.effects.burst(hat.global_position, ThicketCraft.GOLD)
		_stage.sound.play("star", 0.76)
		_record("return")
		_guide(player)
		_stage.notice.emit("Шляпка найдена! Буравчик ждёт тебя в чаще")
		return true
	mark.hide()
	match _save.thicket:
		"canopy":
			_stage.talk(-1, lada)
			var alone: String = "один" if _save.hero == 1 else "одна"
			_line(player, "Лада", (
				"Сегодня под арками вырос целый лес! Учителя заняты, у меня экзамены, "
				+ "у всех полно дел. Только ты %s здесь гуляешь. Поможешь?" % alone
			))
			player.menu.add("thicket-ask", "Что случилось?", "conversation", "", true)
			player.menu.add("close", "Не сейчас", "left")
		"centaur":
			_keeper.speaking = 0
			_stage.talk(-1, _keeper.rig, Vector3(0, 2.354, -0.634), 1.22)
			_line(player, _keeper.name, (
				"К нам недавно гном заехал, и тут же всё заросло! "
				+ "Наверняка он что-то натворил. Не люблю я этих гномов… "
				+ "Найдёшь его в чаще?"
			))
			_offer(player.menu, "Найду")
		"gnome":
			gnome.surprised = false
			_stage.talk(-1, gnome, Vector3.UP * 0.82, 0.74)
			_line(player, "Гном", (
				"А-а-а! Я потерял волшебную шляпку! "
				+ "Где она упадёт, там всё зарастёт. Ни туда ни сюда не пройти! "
				+ "Все волшебники в опасности!"
			))
			player.menu.add("thicket-gasp", "Эй! Я здесь!", "conversation", "", true)
		"return":
			_stage.talk(-1, gnome, Vector3.UP * 0.97, 0.92)
			gnome.hat.show()
			var news: String = "Арки теперь свободны."
			if _save.borrowed_broom:
				news = "Арки свободны, а метла уже летит к Ладе."
			_line(player, "Буравчик", (
				"Моя шляпка! Спасибо тебе! " + news
				+ " Дарю тебе заклинание. Превратись в крота и рой подземные ходы!"
			))
			player.menu.add("thicket-secret", "А зачем мне ходы?", "conversation", "", true)
			_reward()
	return true


func _reward() -> void:
	_save.learn("mole")
	_save.borrowed_broom = false
	_record("done")
	trees.queue_free()
	trees = null
	_stage.effects.burst(gnome.position + Vector3.UP, ThicketCraft.GOLD, 43, 0.75)
	_stage.sound.play("star", 0.68, 1.17)


func command(player: PlayerScreen, key: String) -> void:
	if key == "thicket-guide" and _ready() and _save.thicket != "done":
		_guide(player)
		return
	var menu: SchoolMenu = player.menu
	if not menu.visible or menu.page != "thicket" or not menu.has_action(key):
		return
	match key:
		"thicket-ask":
			var request: String = "Слетаешь за арки, к полю для квиддича? Проверь, всё ли там хорошо."
			if _needs_broom():
				request = "Ой, у тебя же нет метлы! Дам тебе свою, фиолетовую. " + request
			elif _save.broom and not _save.knows("broom"):
				request = "Я помогу тебе призвать твою метлу. " + request
			_line(player, "Лада", request)
			_offer(menu, "Слетаю")
		"thicket-accept":
			match _save.thicket:
				"canopy":
					_save.borrowed_broom = _needs_broom()
					_record("flight")
					_stage.advice.emit("Выйди из-под арок на луг, там можно взлететь", 4.2)
				"centaur":
					_record("gnome")
				"gnome":
					_record("hat")
					_stage.advice.emit("Стрелка приведёт к аркам. Дальше ищи под деревьями", 4.8)
			_guide(player)
		"thicket-gasp":
			gnome.surprised = true
			_stage.sound.play("oops", 0.57)
			_line(player, "Буравчик", (
				"Ой, прости, я тебя не заметил! Меня зовут Буравчик. "
				+ "Поищешь мою красную шляпку? Я обронил её под арками у станции, "
				+ "там, где поезд ходит."
			))
			_offer(menu, "Поищу")
		"thicket-secret":
			_line(player, "Буравчик", (
				"Превращение тебе ещё пригодится! Ведь в подземном мире "
				+ "без него никак… Ой! Прости, проболтался!"
			))
			menu.add("close", "До встречи!", "right", "", true)


func _guide(player: PlayerScreen) -> void:
	match _save.thicket:
		"", "canopy":
			_route(player, "Лада у арок", ARCHES, PI)
		"flight":
			if _stage.flight.active:
				_route(player, "Облети поле", FIELD, PI)
			else:
				_route(player, "Место для взлёта", MEADOW, PI)
		"centaur":
			player.go_to("thicket-yar", "Яр", _stage.context.paths.waypoints.glade0)
		"gnome", "return":
			_route(player, "Гном в чаще", Buravchik.MEETING, 0)
		"hat":
			_route(player, "Заросшие арки", ARCHES, PI)


func _route(player: PlayerScreen, label: String, point: Vector2, angle: float) -> void:
	var id: String = "thicket-scout" if point == FIELD else "thicket"
	player.go_to(id, label, {"x": point.x, "z": point.y, "angle": angle})


func journal(menu: SchoolMenu) -> void:
	if not _ready():
		menu.add("calendar", TITLE, "forest", "С 6 сентября · У железнодорожных арок")
		return
	if _save.thicket == "done":
		menu.add("spellbook/mole", TITLE, "forest", "Буравчик научил превращаться в крота", false, true)
		return
	var note: String = "Поговори с Ладой у заросших арок"
	match _save.thicket:
		"flight":
			note = "Взлети с луга и облети поле за мостом"
		"centaur":
			note = "Крик в лесу · Поговори с Яром"
		"gnome":
			note = "Найди гнома в лесной чаще"
		"hat":
			note = "Ищи красную шляпку в корнях под арками у станции"
		"return":
			note = "Верни шляпку Буравчику"
	menu.add("thicket-guide", TITLE, "forest", note, true)
