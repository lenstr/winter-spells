extends SchoolProbe

## Inspect the actual silent test mix. A score or a held-key flag cannot
## detect a disconnected output, incorrect sample rate or a stuck organ.
const NOTES: Array[float] = [130.8128, 164.8138, 195.9977]
var capture: AudioEffectCapture
var rate: float


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	# Keep both listeners, isolate instrument output from the shared wind
	# and music, and measure both registers in the same capture.
	for hero: PlayerScreen in game.players:
		hero.sound.stop_all()
		hero.save.muted = false
		hero.save.levels["score"] = 0
		hero.save.levels["environment"] = 0
	rate = AudioServer.get_mix_rate()
	capture = AudioEffectCapture.new()
	capture.buffer_length = 2.0
	var slot: int = AudioServer.get_bus_effect_count(0)
	AudioServer.add_bus_effect(0, capture)
	print("AUDIO_UNLOCK ", AudioServer.get_driver_name(), " ", rate)
	await game.get_tree().create_timer(0.6).timeout
	for harp: bool in [false, true]:
		await _play(player, harp, other)
	AudioServer.remove_bus_effect(0, slot)


func _play(player: PlayerScreen, harp: bool, other: PlayerScreen) -> void:
	var id: String = "harp" if harp else "organ"
	var music: Recital = Recital.new(player, harp)
	var partner: Recital = Recital.new(other, harp) if other else null
	var keys: Array[StringName] = [&"1", &"3", &"5"]
	capture.clear_buffer()
	for key: StringName in keys:
		player.press(key, true)
	if other:
		other.press(&"6", true)
	await game.get_tree().create_timer(0.48).timeout
	var samples: PackedVector2Array = capture.get_buffer(capture.get_frames_available())
	print("MIX ", id, " ", samples.size(), " frames")
	_expect(samples.size() >= int(rate * 0.2), "mixed sound " + id)
	for note: float in NOTES:
		var hz: float = note * (2.0 if harp else 1.0)
		var presence: float = _component(samples, hz)
		var absent: float = _component(samples, hz * 1.059463)
		print("SPECTRUM ", id, " ", hz, " Hz = ", presence, " adjacent = ", absent)
		_expect(presence > 0.006 and presence > 1.8 * absent, "chord " + id + " " + str(hz))
	if other:
		var hz: float = 440.0 if harp else 220.0
		var strength: float = _component(samples, hz)
		_expect(
			strength > 0.006 and strength > _component(samples, hz * 1.059463) * 1.8, "partner's A"
		)
		other.press(&"6", false)
		_expect(partner.held.is_empty() and not music.held.is_empty(), "separate sustain")
		other.command("close")
	for key: StringName in keys:
		player.press(key, false)
	_expect(music.held.is_empty(), "released " + id)
	await game.get_tree().create_timer(1.1 if harp else 0.55).timeout
	capture.clear_buffer()
	await game.get_tree().create_timer(0.24).timeout
	var tail: PackedVector2Array = capture.get_buffer(capture.get_frames_available())
	var highest: float = 0.0
	for frame: Vector2 in tail:
		highest = maxf(highest, absf(frame.x))
	print("TAIL ", id, " ", highest)
	_expect(highest < 0.014, "notes fade " + id)
	player.command("close")


func _component(samples: PackedVector2Array, frequency: float) -> float:
	var energy: Vector2 = Vector2.ZERO
	var delta: float = TAU * frequency / rate
	for i: int in range(samples.size()):
		energy += Vector2.from_angle(i * delta) * samples[i].x
	return energy.length() * 2 / maxi(1, samples.size())
