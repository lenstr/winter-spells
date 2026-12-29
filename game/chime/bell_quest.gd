class_name BellQuest
extends SchoolActivity

var duel: EchoDuel
var question: int = 0
var mistake: bool = false
var story: ChimeStory
var echo: RuneEcho
var reward: Node3D
var _gold: Glints
var _stars: Glints
var _stage: Stage
var _hud: GameOverlay
var _page: SchoolMenu
var _arena: SchoolSector
var _lens: Camera3D
var _origin: Vector3
var _mark: Vector3
var _bell_eye: Marker3D
var _hidden: Array[Node3D] = []


func _init(player: PlayerScreen, at_bells: bool) -> void:
	player.controls.clear()
	_stage = player.world
	_page = player.menu
	_hud = player.ui
	story = _stage.chime
	_lens = _stage.camera
	_stage.traveller.cancel()
	_hud.hide()
	_page.open("thirteen", ChimeStory.TITLE)
	_page.activity = self
	_stage.sound.play("pages", 0.73)
	if at_bells:
		var step: SchoolTrigger = story.landing
		_stage.traveller.place(SchoolPaths.flat(step.global_position), step.global_rotation.y)
		_stage.clock.pick_room()
		_bell_eye = _stage.clock.room.get_node("Mechanism/RiddleCamera")
		_page.reset_focus("tone/0")
		_bells()
	else:
		_start()


func _start() -> void:
	duel = EchoDuel.new()
	_arena = story.stones.get_parent() as SchoolSector
	var pupil: Marker3D = _arena.get_node("Pupil")
	var wand: Marker3D = pupil.get_node("Wand")
	var anchor: Marker3D = story.magician.get_node("Origin")
	_origin = anchor.global_position
	_mark = wand.global_position
	_stage.traveller.place(SchoolPaths.flat(pupil.global_position), pupil.global_rotation.y)
	echo = RuneEcho.new()
	_stage.add_child(echo)
	reward = ArtPack.get_pack("chime").make("bell")
	_stage.add_child(reward)
	reward.hide()
	_gold = Glints.new()
	_gold.setup(1, 1.42, 0.07)
	_stage.add_child(_gold)
	_stars = Glints.new()
	_stars.setup(13, 1.3, 1.0)
	_stage.add_child(_stars)
	for id: int in _stage.pupils.indices():
		_hide(_stage.people[id])
	for sign: SchoolTrigger in _stage.errands.beacons:
		if sign.index == 0:
			_hide(sign)
	_hide(_stage.traveller.pet)
	_page.reset_focus("fight")
	_duel()


func _hide(node: Node3D) -> void:
	if node and node.visible:
		_hidden.append(node)
		node.hide()


func finish() -> void:
	for node: Node3D in _hidden:
		node.show()
	for object: Node3D in [echo, reward, _stars, _gold]:
		if object:
			object.hide()
			object.queue_free()
	_hud.show()
	story.walk()
	_stage.traveller.follow(0)


func choose(player: PlayerScreen, key: String) -> bool:
	if key.begins_with("tone/"):
		cast(key.get_slice("/", 1).to_int())
		return true
	match key:
		"fight":
			if duel and duel.phase in [EchoDuel.Phase.CHALLENGE, EchoDuel.Phase.LOST]:
				duel.start()
				_stage.sound.play("wand", 0.68)
				_page.reset_focus("tone/0")
		"toward":
			player._close()
			story.guide(player)
		"regular":
			player.command("trial")
		_:
			return false
	return true


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down:
		return false
	if action in [&"1", &"2", &"3"]:
		cast(String(action).to_int() - 1)
		return true
	if action in [&"jump", &"use"] and _page.focused:
		return choose(player, _page.focused)
	return false


func captures_pointer(key: String) -> bool:
	return key == "" and not duel and question < 3


func sample(_index: int, _key: String, down: bool, point: Vector2, previous: Vector2) -> void:
	if down and point == previous and _stage.clock.room:
		var screen: Vector2 = point * _lens.get_viewport().get_visible_rect().size / _page.size
		var bell: EnchantedProp = _stage.clock.room.pick(_lens, screen, false, null)
		if bell:
			cast(bell.index)


func cast(index: int) -> void:
	if index < 0 or index >= 3:
		return
	if duel:
		if not duel.cast(index):
			return
		if duel.hits == EchoDuel.REFLECTIONS:
			story.save_step("return")
		_changed()
	elif question < 3:
		_stage.clock.note(index)
		mistake = School.integer(ChimeStory.data.riddles[question].answer) != index
		if not mistake:
			question += 1
		if question == 3:
			story.save_step("stones")
			_stage.sound.play("seal")
			_stage.effects.celebrate(_stage.traveller.hero.position)
			_page.reset_focus("toward")
	_page.queue_redraw()


func _changed() -> void:
	match duel.phase:
		EchoDuel.Phase.ATTACK:
			_stage.sound.play("wand", 0.66, 0.84)
		EchoDuel.Phase.COUNTER:
			_stage.effects.cast(
				_stage.traveller.hero,
				_origin,
				ChimeStory.tint(duel.symbol),
				Callable(),
				EchoDuel.RETURN_TIME
			)
			_stage.sound.play("bell", 0.9, LunarClock.BELL_NOTES[duel.symbol] / 2033.0)
		EchoDuel.Phase.HURT:
			_stage.effects.burst(_mark, Color("d559a9"), 70, 1.0)
			_stage.sound.play("pages", 0.6)
		EchoDuel.Phase.LOST:
			_page.reset_focus("fight")
		EchoDuel.Phase.VANISH:
			_stage.sound.play("seal")
			_stage.effects.burst(_origin, Color("ffcf70"), 150, 1.8, 1.8)
		EchoDuel.Phase.WON:
			_page.reset_focus("toward")
			_stage.effects.burst(
				_origin + _arena.global_basis.z * 0.52, Color("ffe2a5"), 41, 1.24, 1.13
			)
			_stage.sound.play("bell", 0.9, LunarClock.BELL_NOTES[2] / 2033.0)


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	_stage.time += delta
	var hero: SchoolActor = _stage.traveller.hero
	if duel:
		var before: EchoDuel.Phase = duel.phase
		duel.advance(delta)
		if duel.phase != before:
			_changed()
		_duel()
	else:
		_stage.clock.advance(delta)
		_bells()
	hero.animate(delta)
	_stage.effects.advance(delta, hero)
	_stage.lights.around(_lens.position - _lens.basis.z * 4.05, _stage.time, _stage.save.economy)
	_stage.contact.update(_stage)


func _frame(eye: Vector3, at: Vector3, span: float) -> void:
	_lens.position = eye
	_lens.look_at(at)
	_lens.fov = rad_to_deg(2 * atan(span / 2))


func _bells() -> void:
	var aspect: float = _page.size.aspect()
	var at: Vector3 = Vector3.ZERO
	for prop: EnchantedProp in _stage.clock.room.targets:
		at += prop.aim()
	at /= maxi(1, _stage.clock.room.targets.size())
	at.y -= 1.17 if _page.size.y < 500 else 0.87
	_frame(_bell_eye.global_position, at, maxf(0.69, 1.04 / aspect))


func _at(key: String) -> Vector3:
	var marker: Marker3D = _arena.get_node(key)
	return marker.global_position


func _camera(defeat: float) -> void:
	var aspect: float = _page.size.aspect()
	if duel.phase in [EchoDuel.Phase.CHALLENGE, EchoDuel.Phase.LOST]:
		_frame(
			_at("Talk"),
			story.magician.global_position + Vector3.UP * 1.61,
			maxf(1.17, 0.69 / aspect)
		)
		return
	var wide: float = smoothstep(0.46, 1.45, aspect)
	var reveal: float = School.smooth(0.12, 1, defeat)
	var eye: Vector3 = _at("Narrow").lerp(_at("Wide"), wide).lerp(_at("CloseUp"), reveal)
	var focus: Vector3 = _at("Center") + _arena.global_basis.z * (1.01 * wide)
	focus = focus.lerp(_origin - Vector3.UP * 0.19, reveal)
	var span: float = lerpf(1.55 - 0.59 * wide, maxf(0.96, 0.76 / aspect), reveal)
	_frame(eye, focus, span)


func _duel() -> void:
	var t: float = duel.age
	var defeat: float = 0
	if duel.phase == EchoDuel.Phase.WON:
		defeat = 1
	elif duel.phase == EchoDuel.Phase.VANISH:
		defeat = t / EchoDuel.VANISH_TIME
	_camera(defeat)
	var recoil: float = 0.0
	if duel.phase == EchoDuel.Phase.COUNTER:
		recoil = sin(PI * smoothstep(EchoDuel.RETURN_TIME, EchoDuel.RETURN_TIME + 0.48, t))
	var charge: float = 0
	if duel.phase == EchoDuel.Phase.CHARGE:
		charge = t / EchoDuel.CHARGE_TIME
	elif duel.phase == EchoDuel.Phase.ATTACK:
		charge = 1 - smoothstep(0, 0.56, t)
	story.summon(charge, recoil, defeat)
	echo.advance(_stage.time, _lens, _origin, _mark, duel, ChimeStory.tint(maxi(0, duel.symbol)))
	_reveal(defeat)


func _reveal(defeat: float) -> void:
	var reveal: float = School.smooth(0.35, 1, defeat)
	reward.visible = reveal > 0
	_gold.visible = reward.visible
	_stars.visible = reward.visible
	if not reward.visible:
		return
	var t: float = _stage.time
	reward.position = _origin + Vector3.UP * 0.08 * sin(t * 2.7)
	reward.basis = Basis.looking_at(_lens.position - reward.position, Vector3.UP, true)
	var turn: Basis = Basis.from_euler(
		Vector3(-0.15, 0.47 * sin(1.67 * t) + TAU * reveal, 0.18 * sin(3.28 * t))
	)
	reward.basis = reward.basis * turn
	reward.scale = Vector3.ONE * maxf(0.001, reveal)
	_gold.begin()
	_gold.put(reward.position - _lens.global_basis.z * 0.46, 2.85 * reveal, Color("ff9827"))
	_gold.end()
	_stars.begin()
	for i: int in range(13):
		var a: float = i * TAU / 13 + t * 0.79
		var cloud: Vector3 = Vector3(0.83 * cos(a), 0.69 * sin(a), 0.29 * sin(2 * a))
		_stars.put(
			reward.position + _lens.global_basis * cloud * reveal,
			reveal * (0.29 + 0.1 * sin(3 * a + t)),
			Color("ffed91")
		)
	_stars.end()


func paint(page: SchoolMenu) -> void:
	ChimePanel.draw(self, page)
