class_name LunarClock
extends Node3D

signal result(run: ClockTrial)

const BELL_NOTES: Array[float] = [392.0, 493.88, 587.33]
const PAGE_PITCH: Array[float] = [1.0, 1.1, 0.96, 1.05, 0.9]
var stage: Stage
var current: ClockTrial
var room: TrialRoom
var chambers: Array[TrialRoom] = []
var shine: Glints = Glints.new()
var chime_light: OmniLight3D
var _lift: AudioStreamPlayer
var _flash: float = 0.0
var _new_year: ClockFireworks


func setup(world: Stage) -> void:
	stage = world
	for area: SchoolSector in stage.court.sectors:
		if area is TrialRoom:
			var chamber: TrialRoom = area
			chambers.append(chamber)
	shine.setup(36, 1.55, 0.33)
	add_child(shine)
	chime_light = OmniLight3D.new()
	chime_light.omni_range = 5.2
	chime_light.hide()
	add_child(chime_light)


func next_seal() -> String:
	for id: String in School.TRIALS:
		if id not in stage.save.seals:
			return id
	return "yard"


func begin() -> void:
	pick_room()
	if not room:
		return
	cancel()
	current = ClockTrial.new(room.key)
	stage.traveller.cancel()
	stage.traveller.velocity = Vector2.ZERO
	if room.key != "bells":
		stage.sound.play("wand")


func cancel() -> void:
	drop()
	current = null


func drop() -> void:
	if _lift and _lift.stream.resource_path.ends_with("/lift.mp3"):
		_lift.stop()
	_lift = null
	if current:
		current.lifted = false


func lift() -> bool:
	if not current or current.place != "stars" or current.finished:
		return false
	if not current.lifted:
		current.lifted = true
		_lift = stage.sound.effect("lift")
	return true


func release() -> void:
	if not current or not current.lifted:
		return
	var outcome: ClockTrial.Event = current.strike(0)
	drop()
	if outcome != ClockTrial.Event.MISS and room and not room.targets.is_empty():
		_flash_target(room.targets[0], true)
	_resolve(outcome)


func pick_room() -> void:
	room = null
	for chamber: TrialRoom in chambers:
		if stage.traveller.room == chamber.key and chamber.visible:
			room = chamber
			break


func strike_target(index: int) -> void:
	if room and index >= 0 and index < room.targets.size():
		_strike(room.targets[index])


func note(index: int) -> bool:
	if not room or room.key != "bells":
		return false
	for prop: EnchantedProp in room.targets:
		if prop.index == index:
			_strike(prop)
			return true
	return false


func _strike(prop: EnchantedProp) -> void:
	if current and (current.finished or current.demonstration > 0):
		return
	if current and current.books.has(prop.index):
		return
	_flash_target(prop, true)
	if current:
		_resolve(current.strike(prop.index))
	elif prop.motion == EnchantedProp.Motion.BELL:
		stage.friends.song.rang(prop.index)


func _flash_target(prop: EnchantedProp, by_player: bool) -> void:
	prop.impulse = 0
	var at: Vector3 = prop.aim()
	if by_player:
		stage.effects.cast(stage.traveller.hero, at, prop.color, Callable(), 0.275)
	match prop.motion:
		EnchantedProp.Motion.BELL:
			stage.sound.play("bell", 0.9, BELL_NOTES[prop.index] / 2033.0)
		EnchantedProp.Motion.BOOK:
			stage.sound.play("pages", 0.67, PAGE_PITCH[prop.index])
		_:
			stage.sound.play("wand")
	stage.effects.burst(at, prop.color, 26, 1.4, 0.82)
	chime_light.position = at + Vector3.UP * 0.52
	chime_light.light_color = prop.color
	_flash = 1.0


func _resolve(event: ClockTrial.Event) -> void:
	match event:
		ClockTrial.Event.WON:
			var save: Progress = stage.save
			if current.place not in save.seals:
				save.seals.append(current.place)
			if current.place == "hall" and (save.record == 0 or current.elapsed < save.record):
				save.record = current.elapsed
			stage.context.ledger.store()
			stage.sound.play("seal")
			stage.effects.celebrate(stage.traveller.hero.position)
		ClockTrial.Event.LOST:
			stage.sound.play("wand", 0.45, 0.79)
		ClockTrial.Event.WRONG:
			stage.sound.play("wand", 0.45, 0.79)
			stage.notice.emit("Ещё раз. Послушай мелодию")
		ClockTrial.Event.MISS:
			stage.sound.play("wand", 0.45, 0.79)
			stage.notice.emit("Попробуй ещё раз")
		ClockTrial.Event.ROUND:
			stage.sound.play("star", 0.66)
			stage.notice.emit("Получилось!")


func _tick_trial(delta: float) -> void:
	if not room or room.key != current.place:
		cancel()
		return
	if current.finished and current.result_delay <= 0:
		var completed: ClockTrial = current
		cancel()
		result.emit(completed)
		return
	var state: ClockTrial.Event = current.advance(delta)
	if state == ClockTrial.Event.NOTE:
		for prop: EnchantedProp in room.targets:
			if prop.index == current.highlight:
				_flash_target(prop, false)
				break
	else:
		_resolve(state)


func _illumination(delta: float) -> void:
	shine.begin()
	if room:
		for prop: EnchantedProp in room.targets:
			if not prop.body.visible:
				continue
			var impact: float = exp(-prop.impulse * 2.9)
			var radius: float = 0.51 + impact * 1.72
			var at: Vector3 = prop.aim()
			var front: Vector3 = at.direction_to(stage.camera.position)
			if prop.motion == EnchantedProp.Motion.MOON:
				radius += 1.41
				if current and current.lifted:
					_levitate(at)
			elif prop.motion == EnchantedProp.Motion.BELL:
				radius += 0.34
			shine.put(at + front * prop.radius, radius, Color(prop.color, 0.27 + 0.69 * impact))
	shine.end()
	_flash = maxf(0, _flash - delta * 2.7)
	chime_light.visible = _flash > 0
	chime_light.light_energy = 4.0 * _flash


func _levitate(at: Vector3) -> void:
	var hero: SchoolActor = stage.traveller.hero
	hero.target = at
	hero.spell = 0.32
	var tip: Vector3 = hero.joint(&"arm_1_tip")
	for i: int in range(24):
		var phase: float = fposmod(stage.time * 0.95 + i / 24.0, 1.0)
		var pulse: Vector3 = tip.lerp(at, phase)
		pulse.y += sin(phase * PI) * 0.36
		pulse.x += cos(phase * TAU * 3 + stage.time * 8) * 0.05
		shine.put(pulse, 0.15 + phase * 0.11, Conjuring.BLUE)


func advance(delta: float) -> void:
	pick_room()
	if current:
		_tick_trial(delta)
	for chamber: TrialRoom in chambers:
		if chamber.visible:
			chamber.animate(stage.time, delta, current if chamber == room else null)
	_illumination(delta)
	if stage.save.seals.size() == 3:
		if not _new_year:
			_new_year = ClockFireworks.new()
			stage.court.add_child(_new_year)
		_new_year.advance(stage, delta)
