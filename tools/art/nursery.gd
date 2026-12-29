extends SceneTree

## Render the toy sounds of the firefly garden. All of them are made of
## a few decaying partials, chirps and filtered noise, without samples.
const RATE: int = 24000
const SCALE: Array[float] = [0, 2, 4, 7, 9]

var _random: RandomNumberGenerator = RandomNumberGenerator.new()


func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute("res://assets/sound/nursery")
	_random.seed = 51877
	var ok: bool = _write("note", _note(), 0.72)
	ok = _write("bass", _bass(), 0.8) and ok
	ok = _write("croak", _croak(), 0.62) and ok
	ok = _write("pop", _pop(), 0.72) and ok
	ok = _write("boing", _boing(), 0.7) and ok
	ok = _write("giggle", _giggle(), 0.6) and ok
	ok = _write("drip", _drip(), 0.7) and ok
	ok = _write("splat", _splat(), 0.72) and ok
	ok = _write("clack", _clack(), 0.78) and ok
	ok = _write("slide", _slide(), 0.5) and ok
	ok = _write("whirl", _whirl(), 0.55) and ok
	ok = _write("tada", _tada(), 0.74) and ok
	quit(0 if ok else 1)


func _empty(seconds: float) -> PackedFloat32Array:
	var frames: PackedFloat32Array = []
	frames.resize(roundi(seconds * RATE))
	return frames


## A sine whose frequency moves from one value to another.
func _tone(
	output: PackedFloat32Array,
	start: float,
	seconds: float,
	from: float,
	to: float,
	gain: float,
	decay: float,
	attack: float = 0.004
) -> void:
	var first: int = roundi(start * RATE)
	var phase: float = 0.0
	for i: int in range(mini(roundi(seconds * RATE), output.size() - first)):
		var t: float = float(i) / RATE
		var fraction: float = t / seconds
		phase += TAU * lerpf(from, to, fraction) / RATE
		var envelope: float = smoothstep(0, attack, t) * exp(-decay * t)
		envelope *= 1.0 - smoothstep(0.86, 1.0, fraction)
		output[first + i] += sin(phase) * gain * envelope


func _noise(
	output: PackedFloat32Array, start: float, seconds: float, gain: float, softness: float, decay: float
) -> void:
	var first: int = roundi(start * RATE)
	var low: float = 0.0
	for i: int in range(mini(roundi(seconds * RATE), output.size() - first)):
		var t: float = float(i) / RATE
		low = lerpf(low, _random.randf_range(-1, 1), softness)
		output[first + i] += low * gain * exp(-decay * t) * smoothstep(0, 0.003, t)


## Middle C on a small wooden thumb piano.
func _note(hz: float = 261.63) -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(1.25)
	_tone(frames, 0, 1.25, hz * 2, hz * 2, 0.7, 4.2)
	_tone(frames, 0, 1.25, hz, hz, 0.42, 3.4)
	_tone(frames, 0, 0.6, hz * 5.4, hz * 5.4, 0.16, 15.0)
	_tone(frames, 0, 0.3, hz * 10.9, hz * 10.9, 0.05, 34.0)
	_noise(frames, 0, 0.03, 0.22, 0.4, 130)
	return frames


func _bass() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(1.4)
	_tone(frames, 0, 1.4, 130.81, 130.81, 0.8, 2.9, 0.012)
	_tone(frames, 0, 1.0, 261.63, 261.63, 0.24, 4.6, 0.01)
	_tone(frames, 0, 0.5, 392.4, 392.4, 0.09, 8.0, 0.01)
	return frames


func _croak() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.42)
	for i: int in range(9):
		var at: float = 0.022 * i + (0.05 if i > 3 else 0.0)
		_tone(frames, at, 0.05, 310 + 12 * i, 220 + 10 * i, 0.6, 46, 0.002)
	return frames


func _pop() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.2)
	_tone(frames, 0, 0.16, 330, 1080, 0.9, 21, 0.002)
	_noise(frames, 0, 0.02, 0.5, 0.6, 160)
	return frames


func _boing() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.78)
	var phase: float = 0.0
	for i: int in range(frames.size()):
		var t: float = float(i) / RATE
		var wobble: float = sin(TAU * 15.0 * t) * 62 * exp(-3.0 * t)
		phase += TAU * (168 + 128 * t + wobble) / RATE
		var body: float = sin(phase) + 0.34 * sin(phase * 2.0) + 0.16 * sin(phase * 3.0)
		frames[i] = body * exp(-4.4 * t) * smoothstep(0, 0.006, t)
	return frames


## Four short rising chirps with vibrato, slightly different every time.
func _giggle() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.82)
	for i: int in range(5):
		var at: float = 0.14 * i
		var base: float = [620.0, 700.0, 660.0, 740.0, 590.0][i]
		var gain: float = 1.0 - 0.13 * i
		var phase: float = 0.0
		var first: int = roundi(at * RATE)
		for j: int in range(mini(roundi(0.115 * RATE), frames.size() - first)):
			var t: float = float(j) / RATE
			var u: float = t / 0.115
			phase += TAU * base * (1.0 + 0.3 * sin(PI * u) + 0.03 * sin(TAU * 31 * t)) / RATE
			var tone: float = sin(phase) + 0.42 * sin(phase * 2) + 0.2 * sin(phase * 3)
			frames[first + j] += tone * gain * pow(maxf(0.0, sin(PI * u)), 0.7) * 0.6
	return frames


func _drip() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.34)
	_tone(frames, 0, 0.09, 520, 980, 0.7, 24, 0.002)
	_tone(frames, 0.075, 0.24, 860, 1500, 0.8, 19, 0.003)
	return frames


func _splat() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.52)
	_noise(frames, 0, 0.32, 1.7, 0.17, 15)
	_tone(frames, 0, 0.2, 240, 90, 0.8, 16, 0.003)
	for i: int in range(9):
		var at: float = 0.05 + 0.36 * _random.randf()
		var hz: float = _random.randf_range(500, 1400)
		_tone(frames, at, 0.07, hz, hz * 1.4, 0.24, 44, 0.002)
	return frames


func _clack() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.36)
	for at: float in [0.0, 0.082]:
		var gain: float = 1.0 if at == 0 else 0.4
		_tone(frames, at, 0.2, 420, 405, 0.7 * gain, 27, 0.001)
		_tone(frames, at, 0.12, 1070, 1050, 0.36 * gain, 46, 0.001)
		_noise(frames, at, 0.02, 0.8 * gain, 0.5, 210)
	return frames


func _slide() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(0.4)
	_tone(frames, 0, 0.4, 1240, 520, 0.6, 2.2, 0.03)
	_tone(frames, 0, 0.4, 2480, 1040, 0.13, 3.4, 0.03)
	return frames


func _whirl() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(1.8)
	for i: int in range(26):
		var at: float = 0.062 * i
		var step: float = SCALE[i % SCALE.size()] / 12.0
		var hz: float = 523.25 * pow(2.0, step + floorf(i / 9.0) * 0.5)
		_tone(frames, at, 0.34, hz, hz * 1.02, 0.3, 9.0, 0.014)
	return frames


func _tada() -> PackedFloat32Array:
	var frames: PackedFloat32Array = _empty(2.1)
	var steps: Array[float] = [523.25, 659.26, 783.99, 1046.5]
	for i: int in range(steps.size()):
		var note: PackedFloat32Array = _note(steps[i] * 0.5)
		var first: int = roundi(0.105 * i * RATE)
		for j: int in range(note.size()):
			frames[first + j] += note[j] * 0.7
	for hz: float in [523.25, 659.26, 783.99, 1318.5]:
		_tone(frames, 0.44, 1.6, hz, hz, 0.34, 2.6, 0.012)
		_tone(frames, 0.44, 1.2, hz * 2.003, hz * 2.003, 0.1, 4.2, 0.012)
	return frames


func _write(id: String, frames: PackedFloat32Array, level: float) -> bool:
	var peak: float = 0
	for value: float in frames:
		peak = maxf(peak, absf(value))
	if peak < 0.01:
		return false
	var pcm: PackedByteArray = []
	pcm.resize(frames.size() * 2)
	var energy: float = 0
	for i: int in range(frames.size()):
		var taper: float = smoothstep(0, RATE * 0.02, frames.size() - i - 1)
		var sample: float = frames[i] * level * taper / peak
		energy += sample * sample
		pcm.encode_s16(i * 2, roundi(sample * 32767))
	var wave: AudioStreamWAV = AudioStreamWAV.new()
	wave.format = AudioStreamWAV.FORMAT_16_BITS
	wave.mix_rate = RATE
	wave.data = pcm
	print("%s %.2f s, RMS %.3f" % [id, frames.size() / float(RATE), sqrt(energy / frames.size())])
	return wave.save_to_wav("res://assets/sound/nursery/" + id + ".wav") == OK
