class_name RecitalVoice
extends RefCounted

## One waveform per instrument. Independent players can hold chords. The
## partials and attack times follow the school harp and two pipe registers.
const RATE: int = 24000
static var _string: AudioStreamWAV
static var _pipe: AudioStreamWAV
var _notes: Dictionary[String,AudioStreamPlayer] = {}
var sound: Soundscape
var strings: bool


func _init(audio: Soundscape, harp: bool) -> void:
	sound = audio
	strings = harp
	if harp and not _string:
		_string = _tone(true)
	elif not harp and not _pipe:
		_pipe = _tone(false)


static func _tone(harp: bool) -> AudioStreamWAV:
	var wave: AudioStreamWAV = AudioStreamWAV.new()
	wave.format = AudioStreamWAV.FORMAT_16_BITS
	wave.mix_rate = RATE
	var length: int = roundi(RATE * 2.85) if harp else roundi(RATE * 128.0 / 130.8128)
	var pcm: PackedByteArray = []
	pcm.resize(length * 2)
	for i: int in range(length):
		var t: float = float(i) / RATE
		var value: float
		if harp:
			var a: float = TAU * 261.6256 * t
			value = 0.132 * sin(a) * exp(-2.79 * t)
			value += 0.065 * sin(a * 2.001) * exp(-4.52 * t)
			value += 0.031 * sin(a * 3.005) * exp(-6.99 * t)
			value += 0.014 * sin(a * 5.012) * exp(-15.23 * t)
			value += 0.012 * sin(a * 7.025) * exp(-52.19 * t)
			value *= minf(1, t / 0.004)
		else:
			var b: float = TAU * 128.0 * i / length
			var beat: float = sin(TAU * i / length)
			value = 0.086 * sin(b)
			value += 0.036 * sin(2 * b - beat * 0.26) + 0.022 * sin(2 * b + beat * 0.51)
			value += 0.019 * sin(3 * b) + 0.009 * sin(b * 4 + beat * 1.54) + 0.004 * sin(b * 6)
		pcm.encode_s16(i * 2, roundi(value * 32767))
	if not harp:
		wave.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wave.loop_end = length
	wave.data = pcm
	return wave


func press(token: String, pitch: int) -> void:
	release(token)
	sound.unlock()
	if sound.gain("effects") <= 0:
		return
	var player: AudioStreamPlayer = AudioStreamPlayer.new()
	player.playback_type = SchoolMix.playback_mode()
	player.stream = _string if strings else _pipe
	player.pitch_scale = pow(2.0, pitch / 12.0)
	player.bus = sound.route(signi(pitch - 6) if absi(pitch - 6) >= 4 else 0)
	player.volume_db = 0.0 if strings else -52.0
	sound.add_child(player)
	player.play()
	if strings:
		player.finished.connect(player.queue_free)
	else:
		var fade: Tween = player.create_tween()
		fade.tween_property(player, "volume_db", 0.0, 0.034)
		_notes[token] = player


func release(token: String) -> void:
	if not _notes.has(token):
		return
	var player: AudioStreamPlayer = _notes[token]
	_notes.erase(token)
	if is_instance_valid(player) and player.is_inside_tree():
		var fade: Tween = player.create_tween()
		fade.tween_interval(maxf(0, 0.093 - player.get_playback_position()))
		fade.tween_property(player, "volume_db", -58, 0.32)
		fade.tween_callback(player.queue_free)


func stop() -> void:
	for token: String in _notes.keys():
		release(token)
