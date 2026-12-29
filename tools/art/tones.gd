extends SceneTree

## The handbell's strongest lower partial is at 2033 Hz. Filter before
## slowing it down, so all three notes have an identical relative cutoff.
## Render once during the art import, never in the middle of a lesson.
const RATE: int = 24000
const FREQUENCIES: Array[float] = [392.0, 493.88, 587.33]
const SOURCE_PITCH: float = 2033.0
const DURATION: float = 1.65
const SOURCE: AudioStreamMP3 = preload("res://assets/sound/bell.mp3")


func _initialize() -> void:
	var failed: bool = false
	for i: int in range(3):
		var wave: AudioStreamWAV = _note(FREQUENCIES[i])
		var target: String = "res://assets/sound/chime%d.wav" % i
		if wave.save_to_wav(target) != OK:
			printerr("Cannot save ", target)
			failed = true
	quit(1 if failed else 0)


func _note(hz: float) -> AudioStreamWAV:
	var input: AudioStreamPlayback = SOURCE.instantiate_playback()
	var pitch: float = hz / SOURCE_PITCH
	var count: int = roundi(RATE * DURATION)
	var ratio: float = AudioServer.get_mix_rate() * pitch / RATE
	input.start(0)
	var data: PackedVector2Array = input.mix_audio(ratio, count)
	input.stop()
	assert(data.size() == count)
	# Two-pole low-pass biquad. Raise the fundamental above the other
	# partials, with the same resonance and decay as the original bell.
	var omega: float = TAU * hz * 1.1 / RATE
	var alpha: float = sin(omega) / (2 * 3.0)
	var b: float = (1 - cos(omega)) * 0.5 / (1 + alpha)
	var a1: float = -2 * cos(omega) / (1 + alpha)
	var a2: float = (1 - alpha) / (1 + alpha)
	var x1: Vector2
	var x2: Vector2
	var y1: Vector2
	var y2: Vector2
	var pcm: PackedByteArray = []
	pcm.resize(count * 4)
	var peak: float = 0
	for i: int in range(count):
		var x: Vector2 = data[i]
		var y: Vector2 = (x + 2 * x1 + x2) * b - y1 * a1 - y2 * a2
		x2 = x1
		x1 = x
		y2 = y1
		y1 = y
		var envelope: float = exp(-maxf(0, float(i) / RATE - 0.25) / 0.22)
		var frame: Vector2 = y * envelope * db_to_linear(16.0)
		peak = maxf(peak, maxf(absf(frame.x), absf(frame.y)))
		pcm.encode_s16(i * 4, roundi(clampf(frame.x, -1, 1) * 32767))
		pcm.encode_s16(i * 4 + 2, roundi(clampf(frame.y, -1, 1) * 32767))
	assert(peak > 0.02 and peak < 1.0)
	print("Handbell ", hz, " Hz, peak ", peak)
	var wave: AudioStreamWAV = AudioStreamWAV.new()
	wave.format = AudioStreamWAV.FORMAT_16_BITS
	wave.stereo = true
	wave.mix_rate = RATE
	wave.data = pcm
	return wave
