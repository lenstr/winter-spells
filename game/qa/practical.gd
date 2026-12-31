extends SchoolProbe

## One device run for the eagle, the four practical classrooms and the
## recorded dialogue. No saved pupil or external sound recorder is needed.
const Forms = preload("res://game/qa/forms.gd")
const Day = preload("res://game/qa/school_day.gd")
const TRAP: PackedScene = preload("res://game/dungeon/throne_trap.tscn")


func exercise() -> void:
	var player: PlayerScreen = pupil()
	simulate(player, 0.6)
	var forms: Forms = Forms.new()
	forms.game = game
	await forms._sky(player)
	failures += forms.failures
	forms.free()
	if failures:
		return
	var day: Day = Day.new()
	day.game = game
	await day._magic(player)
	failures += day.failures
	day.free()
	await _voices(player)
	if "--measure-practical" in OS.get_cmdline_user_args():
		await _profile_school(player)


func _profile_school(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var life: SchoolLife = stage.pupils.life
	var walker: Traveller = stage.traveller
	for room: int in Day.MAGIC:
		game.session.clock = life.table.lessons[2].x + Classmates.BEAT + 4
		var venue: PupilPlaces.Venue = life.paths.pupils.lesson(room)
		var door: Vector2 = venue.doors[0]
		walker.place(door, atan2(door.x - venue.centre.x, door.y - venue.centre.z))
		simulate(player, 1)
		_expect(life.present(venue).size() >= 3, "profile occupied class %d" % room)
		await _panorama("practical_%d" % room)
	walker.home()
	player.command("form/eagle")
	simulate(player, 1)
	player.press(&"jump", true)
	_expect(stage.flight.eagle, "profile eagle over the castle")
	await _measure("eagle", true)


func _voices(player: PlayerScreen) -> void:
	var sound: Soundscape = player.sound
	sound.stop_all()
	player.save.muted = false
	player.save.levels["score"] = 0
	player.save.levels["environment"] = 0
	sound.listen(player.world, Soundscape.Mode.WORLD)
	var capture: AudioEffectCapture = AudioEffectCapture.new()
	capture.buffer_length = 1.5
	var slot: int = AudioServer.get_bus_effect_count(0)
	AudioServer.add_bus_effect(0, capture)
	var stage: ThroneTrap = TRAP.instantiate() as ThroneTrap
	stage.visible = false
	game.add_child(stage)
	await game.get_tree().create_timer(0.7).timeout
	var heard: Array[AudioStream] = []
	for shot: CameraCue in stage.shots:
		for boy: bool in [false, true]:
			var take: AudioStream = shot.recording(boy)
			if not take or take in heard:
				continue
			heard.append(take)
			_expect(take.get_length() <= shot.seconds, "speech fits " + shot.name)
			sound.narrate(take)
			await _sample(capture, take.resource_path.get_file().get_basename())
			sound.end_narration()
	_expect(heard.size() == 8, "all dialogue variants")
	sound.speak("lunch")
	await _sample(capture, "lunch")
	sound.silence()
	AudioServer.remove_bus_effect(0, slot)
	stage.queue_free()


func _sample(capture: AudioEffectCapture, label: String) -> void:
	# Leave the decoder time to start, then inspect the final stereo signal.
	await game.get_tree().create_timer(0.1).timeout
	capture.clear_buffer()
	await game.get_tree().create_timer(1.0).timeout
	var samples: PackedVector2Array = capture.get_buffer(capture.get_frames_available())
	var energy: float = 0.0
	var peak: float = 0.0
	for sample: Vector2 in samples:
		energy += sample.length_squared()
		peak = maxf(peak, maxf(absf(sample.x), absf(sample.y)))
	var rms: float = sqrt(energy / maxi(1, samples.size() * 2))
	print("VOICE ", label, " rms ", rms, " peak ", peak, " frames ", samples.size())
	_expect(samples.size() > AudioServer.get_mix_rate() * 0.6, "mixer running " + label)
	_expect(rms > 0.003 and peak < 1.0, "audible unclipped voice " + label)
