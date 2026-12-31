extends SchoolProbe

## Capture at the end of Master, after the room echo, pan and compressor.
var _capture_bus: AudioEffectCapture
var _rate: float
var _clock: SchoolMix


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	_clock = game.session.audio
	_rate = AudioServer.get_mix_rate()
	_capture_bus = AudioEffectCapture.new()
	_capture_bus.buffer_length = 2.0
	var slot: int = AudioServer.get_bus_effect_count(0)
	AudioServer.add_bus_effect(0, _capture_bus)
	player.sound.unlock()
	player.save.muted = false
	if other:
		other.save.muted = true
	print("AUDIO_UNLOCK ", AudioServer.get_driver_name(), " ", _rate)
	await _delay(0.65)
	await _lesson_music(player)
	await _landscape(player)
	await _sliders(player)
	await _water(player)
	if other:
		await _partners(player, other)
	else:
		await _bells(player)
	AudioServer.remove_bus_effect(0, slot)


func _delay(seconds: float) -> void:
	await game.get_tree().create_timer(seconds).timeout


func _hear(seconds: float) -> PackedVector2Array:
	_capture_bus.clear_buffer()
	await _delay(seconds)
	var samples: PackedVector2Array = _capture_bus.get_buffer(_capture_bus.get_frames_available())
	_expect(samples.size() > int(seconds * _rate * 0.41), "output buffer")
	return samples


func _power(samples: PackedVector2Array) -> Vector2:
	var mean: Vector2
	for frame: Vector2 in samples:
		mean += frame * frame
	mean /= maxi(1, samples.size())
	return Vector2(sqrt(mean.x), sqrt(mean.y))


func _amplitude(samples: PackedVector2Array, hz: float) -> float:
	var sum: Vector2
	var step: float = TAU * hz / _rate
	for i: int in range(samples.size()):
		var pair: Vector2 = samples[i]
		sum += Vector2.from_angle(i * step) * (pair.x + pair.y)
	return sum.length() / maxi(1, samples.size())


func _lesson_music(player: PlayerScreen) -> void:
	# Isolate the score. A click, a correct answer or a nearby torch
	# must never be enough to pass this check.
	player.save.levels["effects"] = 0
	player.save.levels["environment"] = 0
	await _delay(0.45)
	player.command("schedule")
	await _hear_theme(player, "schedule")
	var sheet := LessonSheet.new(player, 0)
	await _hear_theme(player, "lesson")
	for answer: int in sheet.lesson.solution:
		player.command("answer/%d" % answer)
	_expect(sheet.lesson.finished(), "herbology completed")
	await _hear_theme(player, "lesson")
	player.command("schedule")
	await _hear_theme(player, "schedule")
	SpellSyllabus.overview(player, 0)
	await _hear_theme(player, "spells")
	player.command("study/open/mouse")
	await _hear_theme(player, "exercise")
	player.command("start")
	await _hear_theme(player, "exercise")
	player.command("close")
	player.command("journal")
	await _hear_theme(player, "journal")
	player.command("map")
	await _hear_theme(player, "map")
	player.save.levels["score"] = 0
	await _delay(0.35)
	_expect(_power(await _hear(0.32)).length() < 0.0001, "music slider mutes the map")
	player.save.levels["score"] = 100
	player.command("close")
	NorthRiddles.ask(player, 0)
	await _hear_theme(player, "north-riddle")
	player.command("north-answer/0")
	await _hear_theme(player, "north-lit")
	player.command("close")
	player.save.levels["effects"] = 100
	player.save.levels["environment"] = 100


func _hear_theme(player: PlayerScreen, expected: String) -> void:
	player.tick(0.016)
	_expect(player.menu.page == expected, "on page " + expected)
	await _delay(0.24)
	var power: float = _power(await _hear(0.32)).length()
	print("SCORE RMS ", expected, " ", power)
	_expect(power > 0.001 and _clock._theme.playing, "music during " + expected)


func _landscape(player: PlayerScreen) -> void:
	var theme: Vector2 = _power(await _hear(0.42))
	print("THEME RMS ", theme)
	_expect(theme.length() > 0.003, "music plays after unlock")
	player.command("pause")
	player.tick(0.016)
	await _delay(0.46)
	var muted: Vector2 = _power(await _hear(0.25))
	print("PAUSE RMS ", muted)
	_expect(muted.length() < 0.0001, "pause silences background")
	player.command("mix")
	player.tick(0.016)
	await _delay(0.36)
	var live: Vector2 = _power(await _hear(0.33))
	_expect(live.length() > 0.002, "preview mix from pause")
	player.save.levels["score"] = 0
	await _delay(0.43)
	var wind: Vector2 = _power(await _hear(0.33))
	print("WIND RMS ", wind)
	_expect(wind.length() > 0.0003 and _clock._theme.volume_linear < 0.0001, "wind on separate bus")
	player.save.levels["score"] = 100


func _sliders(player: PlayerScreen) -> void:
	var menu: SchoolMenu = player.menu
	await _frames(3)
	_expect(menu.activity is VolumeMixer and menu.focused == "gain/score", "three levels page")
	var mixer: VolumeMixer = menu.activity as VolumeMixer
	_expect(mixer._rails.size() == 3, "all tracks")
	player.press(&"minimum", true)
	player.press(&"down", true)
	player.press(&"minimum", true)
	player.press(&"down", true)
	player.press(&"left", true)
	player.press(&"left", false)
	_expect(player.save.levels["effects"] == 99, "one percent step")
	var rail: Rect2 = mixer._rails["gain/effects"]
	var start: Vector2 = rail.get_center()
	var next: Vector2 = start + Vector2.RIGHT * rail.size.x * 0.21
	player.pointer_down(3, start, true)
	player.pointer_move(3, next)
	player.pointer_up(3, next)
	_expect(player.save.levels["effects"] == 71, "drag to 71")
	await _capture("mix")
	player.press(&"minimum", true)
	_expect(
		(
			player.sound.gain("score") == 0
			and player.sound.gain("environment") == 0
			and player.sound.gain("effects") == 0
		),
		"zero levels"
	)
	await _delay(0.5)
	var silence: Vector2 = _power(await _hear(0.25))
	print("SILENCE RMS ", silence)
	_expect(silence.length() < 0.0001, "zero channels also silence tails")
	player.command("restore")
	player.command("sound")
	await _capture("silent")
	_expect(player.save.muted and player.save.levels["score"] == 100, "reset and mute")
	player.command("sound")
	player.command("pause")
	_expect(menu.page == "pause", "return to pause")
	player.command("mix")
	player.command("close")
	_expect(player.is_playing(), "exit from mixer")
	player.save.levels["score"] = 0
	player.save.levels["environment"] = 0


func _bells(player: PlayerScreen) -> void:
	player.command("sound")
	_expect(journey(player, "to/bells"), "to tower without music")
	simulate(player, 0.12)
	_expect(player.sound.room == "bells" and player.sound._echo.wet > 0.1, "tower reverb")
	player.command("1")
	var quiet: Vector2 = _power(await _hear(0.32))
	_expect(quiet.length() < 0.0001, "muted bell")
	player.command("sound")
	var levels: Array[float] = []
	for index: int in range(3):
		await _delay(0.94)
		player.command("note/" + str(index))
		var samples: PackedVector2Array = await _hear(0.59)
		var hz: float = LunarClock.BELL_NOTES[index]
		var goal: float = _amplitude(samples, hz)
		var top: float = maxf(_amplitude(samples, hz * 2), _amplitude(samples, hz * 3))
		var rms: Vector2 = _power(samples)
		var level: float = rms.length() * sqrt(0.5)
		levels.append(level)
		print("BELL ", hz, " Hz, partial ", goal, " harmonic ", top, " RMS ", rms)
		_expect(level > 0.005 and goal > 0.005 and goal > top * 1.6, "note remains dominant")
		if index == 0:
			_expect(rms.x > rms.y * 1.15, "first bell on left")
		elif index == 2:
			_expect(rms.y > rms.x * 1.15, "last bell on right")
	var loud: float = levels.max()
	var soft: float = levels.min()
	_expect(loud < soft * 1.5, "balanced three notes")
	player.command("pause")
	player.tick(0.016)
	await _delay(0.35)
	var tail: Vector2 = _power(await _hear(0.35))
	_expect(tail.length() < 0.0001, "pause also silences existing reverb")


func _water(player: PlayerScreen) -> void:
	player.sound.stop_all()
	await _delay(0.55)
	player.sound.splash(true, 1.0)
	var landing: Vector2 = _power(await _hear(0.83))
	var strokes: Array[float] = []
	for i: int in range(3):
		player.sound.splash(false, 1)
		strokes.append(_power(await _hear(0.67)).length())
	var loud: float = strokes.max()
	var soft: float = strokes.min()
	print("SPLASH ", landing.length(), " strokes ", strokes)
	_expect(soft > 0.004 and loud < landing.length() * 0.72, "entry and three quieter strokes")
	_expect(loud < soft * 1.83, "similar effort for three stroke sounds")
	player.save.levels["effects"] = 0
	# Separate the mixer's short fade and buffered tail of the third
	# stroke from any newly triggered sound on the muted effects bus.
	var tail: Vector2 = _power(await _hear(0.31))
	var last: AudioStreamPlayer = player.sound._effects[-1]
	player.sound.splash(true, 1.0)
	player.sound.splash(false, 1.0)
	var quiet: Vector2 = _power(await _hear(0.42))
	print("SPLASH tail ", tail, " muted ", quiet)
	_expect(
		quiet.length() < 0.0001 and last == player.sound._effects[-1],
		"zero effects silences the lake"
	)
	player.save.levels["effects"] = 100


func _partners(player: PlayerScreen, other: PlayerScreen) -> void:
	other.save.muted = false
	other.save.levels["score"] = 0
	other.save.levels["environment"] = 0
	other.tick(0.016)
	await _delay(0.32)
	player.sound.speak("wing")
	other.sound.speak("wing")
	_expect(player.sound._voice.playing and not other.sound._voice.playing, "same voice once")
	other.sound.speak("tide")
	_expect(_clock.queued == other.sound and not other.sound._voice.playing, "hold second house")
	var first: Vector2 = _power(await _hear(0.8))
	await _delay(1.13)
	_expect(
		_clock.speaker == other.sound and not player.sound._voice.playing, "no overlapping names"
	)
	var second: Vector2 = _power(await _hear(0.8))
	print("ROLL CALL RMS ", first, " and ", second)
	_expect(first.x > first.y and second.y > second.x, "independent voice pan")
	other.sound.silence()
	other.command("mix")
	player.command("mix")
	other.press(&"maximum", true)
	other.press(&"down", true)
	other.press(&"right", true)
	other.press(&"right", false)
	_expect(
		other.save.levels["environment"] == 1 and player.save.levels["environment"] == 0,
		"own sliders"
	)
	await _capture("both_mixes")
	player.command("pause")
	player.tick(0.016)
	await _delay(0.55)
	var solo: Vector2 = _power(await _hear(0.31))
	_expect(solo.length() > 0.001 and _clock._theme.playing, "partner keeps music")
	_clock.suspend(true)
	await _delay(0.25)
	_expect(AudioServer.is_bus_mute(0), "focus out silences all buses")
	_clock.suspend(false)
	_expect(not AudioServer.is_bus_mute(0), "focus returns")
