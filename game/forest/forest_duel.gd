class_name ForestDuel
extends SchoolActivity

const SHIELD_TIME: float = 0.16
var duel: Duel
var opponent: Centaur
var spell: SpellSigil
var _stage: Stage
var _hud: GameOverlay
var _page: SchoolMenu
var _initial: Transform3D
var _dialogue: float = 1.0
var _origin: Vector3
var _target: Vector3
var _spoken: String
var _heading: String


func _init(player: PlayerScreen, actor: Centaur) -> void:
	_stage = player.world
	_page = player.menu
	_hud = player.ui
	opponent = actor
	opponent.challenge = true
	duel = Duel.new(actor.index - 3)
	_initial = _stage.camera.transform
	_target = _stage.traveller.hero.position + Vector3.UP * 1.06
	_origin = actor.piece.hand_light()
	spell = SpellSigil.new()
	spell.shade = School.color(duel.rival.colour)
	_stage.add_child(spell)
	_stage.traveller.cancel()
	_stage.traveller.velocity = Vector2.ZERO
	player.controls.clear()
	_page.open("duel", actor.name)
	_page.activity = self
	_hud.hide()
	_stage.sound.play("pages", 0.63)
	_transition()


func finish() -> void:
	opponent.stop()
	spell.queue_free()
	_hud.show()
	_stage.traveller.follow(0)
	_stage.traveller.hero.target = Vector3.INF


func choose(player: PlayerScreen, key: String) -> bool:
	match key:
		"parry":
			var attacking: bool = duel.phase == Duel.Phase.ATTACK
			if duel.cast():
				_stage.sound.play("wand", 0.83, 1.23)
				var save: Progress = _stage.save
				if duel.hits == Duel.GOAL and not duel.index in save.duels:
					save.duels.append(duel.index)
					_stage.context.ledger.store()
			if attacking:
				_transition()
		"stay", "retry":
			duel.start()
			_stage.sound.play("lift", 0.61, 0.83)
			_transition()
		"leave", "back", "retreat", "done":
			if key == "leave" or (key == "back" and duel.phase == Duel.Phase.CHOICE):
				_hud.toast(opponent.name + " · " + str(duel.rival.farewell), 3.8)
			player._close()
		_:
			return false
	return true


func press(player: PlayerScreen, key: StringName, down: bool) -> bool:
	if not down:
		return false
	if key == &"pause":
		return choose(player, "back")
	if key == &"cast" and not duel.talking():
		return choose(player, "parry")
	if key in [&"use", &"jump"] and _page.focused:
		return choose(player, _page.focused)
	return false


func captures_pointer(key: String) -> bool:
	return key == "" and duel.phase == Duel.Phase.ATTACK


func pointer(_index: int, _key: String, down: bool) -> void:
	if down and duel.phase == Duel.Phase.ATTACK:
		choose(null, "parry")


func _transition() -> void:
	_page.hits.clear()
	_page.reset_focus("parry")
	if duel.talking():
		opponent.speaking = 0.0
		_heading = opponent.name
	match duel.phase:
		Duel.Phase.CHOICE:
			_page.reset_focus("stay")
			var met: bool = duel.index in _stage.save.duels
			_spoken = duel.rival.rematch if met else duel.rival.warning
		Duel.Phase.ATTACK:
			_stage.sound.play("wand", 0.68, 0.87 + 0.08 * duel.index)
		Duel.Phase.HURT:
			_stage.effects.burst(_target, spell.shade, 56, 0.87, 0.78)
			_stage.sound.play("pages", 0.61)
		Duel.Phase.WON:
			_stage.effects.celebrate(_stage.traveller.hero.position)
			_stage.sound.play("seal")
			_page.reset_focus("done")
			_heading = "Победа!  ·  %d из 3" % _stage.save.duels.size()
			_spoken = opponent.name + "  ·  " + str(duel.rival["yield"])
		Duel.Phase.LOST:
			_stage.sound.play("pages", 0.73)
			_page.reset_focus("retry")
			_spoken = (
				str(duel.rival.taunt)
				+ " Попробуешь ещё? Отрази шесть ударов. Нажимай, когда искра в зелёной полосе."
			)
	_page.queue_redraw()


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	var before: Duel.Phase = duel.phase
	var elapsed: float = duel.age
	duel.advance(delta)
	if before != duel.phase:
		_transition()
	var hero: SchoolActor = _stage.traveller.hero
	if before == Duel.Phase.COUNTER and elapsed < SHIELD_TIME and duel.age >= SHIELD_TIME:
		_stage.effects.cast(hero, _origin, _stage.effects.wand_color, Callable(), 0.24)
		_stage.sound.play("star", 0.67, 0.74 + duel.hits * 0.13)
	_stage.time += delta
	_origin = opponent.piece.to_global(
		Vector3(0, 1.82, -0.634).rotated(Vector3.UP, opponent.rig.rotation.y)
	)
	_pose()
	_stage.forest.advance(delta)
	var at: Vector3 = opponent.piece.global_position
	var facing: float = atan2(hero.position.x - at.x, hero.position.z - at.z)
	hero.rotation.y = lerp_angle(hero.rotation.y, facing, 1 - exp(-delta * 9))
	hero.target = _origin
	hero.pace = lerpf(hero.pace, 0, 1 - exp(-delta * 14))
	hero.animate(delta)
	_stage.traveller.pet.animate(delta)
	_stage.effects.advance(delta, hero)
	_stage.lights.around(hero.position, _stage.time, _stage.save.economy)
	_camera(delta)


func _pose() -> void:
	var t: float = duel.age
	var charge: float = smoothstep(0, duel.windup(), t) if duel.phase == Duel.Phase.CHARGE else 0
	var attack: bool = duel.phase == Duel.Phase.ATTACK
	var counter: bool = duel.phase == Duel.Phase.COUNTER
	opponent.attack = 1.0 - smoothstep(0.18, 0.85, t) if attack else charge
	opponent.hit = smoothstep(0.26, 0.40, t) * (1 - smoothstep(0.45, 0.95, t)) if counter else 0.0
	opponent.defeated = smoothstep(0.0, 0.62, t) if duel.phase == Duel.Phase.WON else 0.0
	var guard: float = 1.0 - smoothstep(0.19, 0.71, t) if counter else 0.0
	var flight: float = -1
	if attack:
		flight = t / duel.flight()
	elif counter and t < SHIELD_TIME:
		flight = lerpf(duel.intercepted, 0.89, t / SHIELD_TIME)
	spell.project(_stage.time, _origin, _target, charge, flight, guard)


func _camera(delta: float) -> void:
	var camera: Camera3D = _stage.camera
	var start: Vector3 = opponent.piece.global_position
	var end: Vector3 = _stage.traveller.hero.position
	var along: Vector3 = end - start
	along.y = 0
	var gap: float = along.length()
	along = along.normalized()
	var across: Vector3 = Vector3(along.z, 0, -along.x)
	var center: Vector3 = start.lerp(end, 0.5)
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	var wide: float = smoothstep(0.57, 1.53, aspect)
	var side: float = lerpf(2.34, 4.77, wide)
	var back: float = lerpf(4.7, 2.53, wide) - gap * 0.34
	_dialogue = lerpf(_dialogue, 1.0 if duel.talking() else 0.0, 1 - exp(-delta * 13))
	var spot: Vector3 = center + across * side + along * back + Vector3.UP * lerpf(3.1, 2.28, wide)
	var focus: Vector3 = center + Vector3.UP * (lerpf(1.34, 1.48, wide) - 0.51 * _dialogue)
	var view: Transform3D = Transform3D(Basis.IDENTITY, spot).looking_at(focus)
	camera.transform = _initial.interpolate_with(view, smoothstep(0, 0.43, age))


func paint(page: SchoolMenu) -> void:
	if duel.talking():
		_exchange(page)
		return
	var width: float = minf(page.size.x - 22, 542)
	var ribbon: Rect2 = Rect2((page.size.x - width) / 2, 16, width, 55)
	page.frame(ribbon, page.INK, page.EDGE, 24, 1, 7)
	var icon: float = clampf(width * 0.054, 14, 24)
	var w: float = icon + 4
	var titles: Rect2 = ribbon.grow_individual(-3 * w - 13, 0, -3 * w - 13, 0)
	page.words(
		titles, "%s  ·  %s" % [opponent.name, duel.rival.spell], 19, page.PAPER, page.DISPLAY
	)
	var dull: Color = Color("545578")
	for i: int in range(Duel.HEARTS):
		var left: Vector2 = Vector2(ribbon.position.x + 13 + (i + 0.5) * w, ribbon.get_center().y)
		page.icon("heart", left, icon, Color("ff7b99") if i < Duel.HEARTS - duel.misses else dull)
	for i: int in range(Duel.GOAL):
		var right: Vector2 = Vector2(ribbon.end.x - 13 - (2.5 - i % 3) * w, ribbon.position.y + 17)
		right.y += 21 if i >= 3 else 0
		page.icon("star8", right, minf(18, icon), page.GOLD if i < duel.hits else dull)
	var live: bool = duel.ready()
	var label: String = "Взмах на зелёном"
	match duel.phase:
		Duel.Phase.ATTACK:
			label = "Отрази!" if live else "Следи за искрой"
		Duel.Phase.COUNTER:
			label = "Победа!" if duel.hits == Duel.GOAL else "Отбито!"
		Duel.Phase.HURT:
			label = "Слишком рано" if duel.mistimed else "Поздно!"
	var main: float = minf(282, width - 99)
	var button: Rect2 = Rect2((page.size.x - main - 97) * 0.5, page.size.y - 88, main, 60)
	page.button("parry", button, label, live, "wand", 20)
	page.button(
		"retreat",
		Rect2(button.end.x + 10, button.position.y + 7, 87, 46),
		"Уйти",
		false,
		"left",
		15
	)
	if duel.phase in [Duel.Phase.ATTACK, Duel.Phase.CHARGE]:
		var strip: Rect2 = Rect2(button.position.x, button.position.y - 24, main, 13)
		page.frame(strip.grow(3), page.INK, page.EDGE, 7)
		var offset: float = main * (duel.beat() - duel.tolerance())
		var span: Vector2 = Vector2(main * duel.tolerance() * 2, strip.size.y)
		page.frame(Rect2(strip.position + Vector2.RIGHT * offset, span), page.MINT)
		var spark: Vector2 = Vector2(strip.position.x, strip.get_center().y)
		if duel.phase == Duel.Phase.ATTACK:
			spark.x += main * duel.age / duel.flight()
		page.draw_circle(spark, 11, page.INK)
		page.icon("star8", spark, 20, Color.WHITE if live else page.GOLD)


func _exchange(page: SchoolMenu) -> void:
	var short: bool = page.size.y < 510
	var width: float = minf(page.size.x - 20, 633)
	var point: int = 16 if short or width < 505 else 18
	var rows: float = (
		page
		. TEXT
		. get_multiline_string_size(_spoken, HORIZONTAL_ALIGNMENT_CENTER, width - 35, point)
		. y
	)
	var height: float = rows + (111 if short else 135)
	var card: Rect2 = Rect2(
		(page.size.x - width) * 0.5, page.size.y - height - (9 if short else 24), width, height
	)
	page.frame(card, page.INK, page.GOLD, 22, 1, 9, true)
	var line: Rect2 = card.grow_individual(-17, -8, -17, 0)
	page.words(
		Rect2(line.position, Vector2(line.size.x, 34)), _heading, 27, page.GOLD, page.DISPLAY
	)
	page.lines(
		line.grow_individual(0, -37, 0, 0),
		_spoken,
		point,
		page.PAPER,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)
	var y: float = card.end.y - (55 if short else 68)
	var span: float = minf(line.size.x, 439)
	var x: float = card.get_center().x - span / 2
	var h: float = 43 if short else 48
	if duel.phase == Duel.Phase.WON:
		page.button("done", Rect2(x, y, span, h), "Продолжить", true, "done")
	else:
		var offer: bool = duel.phase == Duel.Phase.CHOICE
		page.button(
			"stay" if offer else "retry",
			Rect2(x, y, span * 0.45 - 5, h),
			"Я не уйду" if offer else "Ещё раз",
			true,
			"wand",
			16
		)
		page.button(
			"leave",
			Rect2(x + span * 0.45 + 5, y, span * 0.55 - 5, h),
			"Хорошо, я ухожу" if offer else "Я ухожу",
			false,
			"left",
			16
		)
