extends SceneTree

## Sounds of the king's betrayal, generated offline. The laugh drives a
## glottal pulse through three vowel resonances, so nobody's voice is used.
const RATE: int = 24000

var _random: RandomNumberGenerator = RandomNumberGenerator.new()


func _initialize() -> void:
	var ok: bool = _write("crack", _crack(), 0.92)
	ok = _write("laugh", _laugh(), 0.82) and ok
	ok = _write("conch", _conch(), 0.78) and ok
	ok = _write("gate", _gate(), 0.9) and ok
	ok = _write("jingle", _jingle(), 0.6) and ok
	quit(0 if ok else 1)


func _blank(seconds: float) -> PackedFloat32Array:
	var frames: PackedFloat32Array = []
	frames.resize(roundi(seconds * RATE))
	return frames


func _ping(
	output: PackedFloat32Array, delay: float, hz: float, gain: float, decay: float, bend: float = 0
) -> void:
	var first: int = roundi(delay * RATE)
	var phase: float = 0
	for i: int in range(mini(output.size() - first, ceili(7.0 * RATE / decay))):
		var t: float = float(i) / RATE
		phase += TAU * hz * (1 + bend * t) / RATE
		output[first + i] += sin(phase) * gain * smoothstep(0, 0.0006, t) * exp(-decay * t)


func _snap(output: PackedFloat32Array, delay: float, gain: float, decay: float) -> void:
	var first: int = roundi(delay * RATE)
	var low: float = 0
	for i: int in range(mini(output.size() - first, ceili(7.0 * RATE / decay))):
		var t: float = float(i) / RATE
		var noise: float = _random.randf_range(-1, 1)
		low = lerpf(low, noise, 0.32)
		output[first + i] += (noise - low) * gain * exp(-decay * t)


## One dry break, a pause of a few milliseconds and the crumbs of the shell.
func _crack() -> PackedFloat32Array:
	_random.seed = 4117
	var frames: PackedFloat32Array = _blank(0.62)
	_snap(frames, 0.0, 1.0, 210)
	_ping(frames, 0.0, 2140, 0.62, 74, -1.1)
	_ping(frames, 0.001, 3370, 0.44, 105)
	_ping(frames, 0.0, 236, 0.75, 46, -2.4)
	_snap(frames, 0.036, 0.74, 260)
	_ping(frames, 0.036, 2790, 0.36, 98)
	for i: int in range(26):
		var delay: float = 0.07 + 0.42 * pow(_random.randf(), 1.7)
		var gain: float = 0.3 * exp(-delay * 5.2) * _random.randf_range(0.4, 1)
		_snap(frames, delay, gain, _random.randf_range(320, 720))
		_ping(frames, delay, _random.randf_range(2600, 6900), gain * 0.62, 150)
	return frames


## Four open syllables that fall in pitch, with a breath before each vowel.
func _laugh() -> PackedFloat32Array:
	_random.seed = 733
	var frames: PackedFloat32Array = _blank(2.35)
	var hits: Array[float] = [0.04, 0.32, 0.59, 0.86, 1.13, 1.42, 1.75]
	for index: int in range(hits.size()):
		var strength: float = [0.86, 1.0, 1.0, 0.9, 0.8, 0.68, 0.5][index]
		var length: float = 0.2 if index < 5 else 0.27
		_syllable(frames, hits[index], length, 151.0 - 9.5 * index, strength)
	return frames


func _syllable(
	output: PackedFloat32Array, delay: float, length: float, hz: float, gain: float
) -> void:
	var first: int = roundi(delay * RATE)
	# Resonances of a broad male "a", two poles each.
	var tones: Array[float] = [690.0, 1130.0, 2480.0]
	var widths: Array[float] = [92.0, 118.0, 190.0]
	var shares: Array[float] = [1.0, 0.56, 0.2]
	var memory: PackedFloat64Array = [0, 0, 0, 0, 0, 0]
	var phase: float = 0
	var breath: float = 0
	for i: int in range(mini(output.size() - first, roundi((length + 0.12) * RATE))):
		var t: float = float(i) / RATE
		var glide: float = 1.0 + 0.16 * exp(-t * 26) - 0.13 * t / length
		phase = fposmod(phase + hz * glide * (1 + 0.012 * sin(t * 40)) / RATE, 1.0)
		# Rosenberg pulse. A sharp closure gives the tone its chest.
		var open: float = phase / 0.62
		var pulse: float = 0
		if open < 0.72:
			pulse = 0.5 - 0.5 * cos(PI * open / 0.72)
		elif open < 1:
			pulse = cos(0.5 * PI * (open - 0.72) / 0.28)
		var noise: float = _random.randf_range(-1, 1)
		breath = lerpf(breath, noise, 0.5)
		var vowel: float = smoothstep(0.03, 0.062, t) * (1 - smoothstep(length * 0.55, length, t))
		var aspirate: float = smoothstep(0, 0.02, t) * (1 - smoothstep(0.04, 0.1, t))
		aspirate += (
			0.3 * smoothstep(length * 0.6, length, t) * (1 - smoothstep(length, length + 0.11, t))
		)
		var source: float = (pulse - 0.36) * vowel + breath * (0.55 * aspirate + 0.03 * vowel)
		var sum: float = 0
		for k: int in range(3):
			var radius: float = exp(-PI * widths[k] / RATE)
			var turn: float = 2 * radius * cos(TAU * tones[k] / RATE)
			var value: float = source * (1 - radius) + turn * memory[k * 2]
			value -= radius * radius * memory[k * 2 + 1]
			memory[k * 2 + 1] = memory[k * 2]
			memory[k * 2] = value
			sum += value * shares[k]
		output[first + i] += sum * gain


## A shell horn. The lip takes a moment to settle on the note.
func _conch() -> PackedFloat32Array:
	_random.seed = 92
	var frames: PackedFloat32Array = _blank(1.75)
	var phase: float = 0
	var air: float = 0
	for i: int in range(frames.size()):
		var t: float = float(i) / RATE
		var second: float = smoothstep(0.62, 0.7, t)
		var hz: float = lerpf(174.0, 261.0, second) * (1 - 0.11 * exp(-t * 17))
		phase += TAU * hz * (1 + 0.006 * sin(t * 33)) / RATE
		var level: float = smoothstep(0, 0.09, t) * (1 - smoothstep(1.2, 1.72, t))
		level *= 1 - 0.72 * exp(-pow((t - 0.62) / 0.035, 2))
		var tone: float = (
			sin(phase) + 0.55 * sin(2 * phase + 0.4) + 0.34 * sin(3 * phase) + 0.13 * sin(4 * phase)
		)
		air = lerpf(air, _random.randf_range(-1, 1), 0.12)
		frames[i] = level * (tone * 0.5 + air * 0.32)
	return frames


## A heavy lattice falls into its stone groove, then the bolt slides home.
func _gate() -> PackedFloat32Array:
	_random.seed = 515
	var frames: PackedFloat32Array = _blank(1.7)
	for tone: Vector3 in [
		Vector3(61, 1.0, 7.5),
		Vector3(97, 0.72, 9),
		Vector3(187, 0.42, 6),
		Vector3(311, 0.34, 5.2),
		Vector3(523, 0.24, 6.1),
		Vector3(871, 0.16, 7.4),
		Vector3(1370, 0.1, 9.2)
	]:
		_ping(frames, 0.012, tone.x, tone.y, tone.z)
		_ping(frames, 0.55, tone.x * 1.9, tone.y * 0.2, tone.z * 2.6)
	_snap(frames, 0.0, 0.52, 40)
	_snap(frames, 0.55, 0.36, 88)
	_snap(frames, 0.63, 0.24, 120)
	return frames


func _jingle() -> PackedFloat32Array:
	_random.seed = 27
	var frames: PackedFloat32Array = _blank(0.72)
	for tone: Vector3 in [
		Vector3(3136, 0.8, 9.5), Vector3(3951, 0.52, 11), Vector3(6270, 0.26, 16)
	]:
		_ping(frames, 0.0, tone.x, tone.y, tone.z)
		_ping(frames, 0.085, tone.x * 1.189, tone.y * 0.72, tone.z)
	return frames


func _write(id: String, frames: PackedFloat32Array, level: float) -> bool:
	var peak: float = 0
	for value: float in frames:
		peak = maxf(peak, absf(value))
	if peak < 0.001:
		return false
	var pcm: PackedByteArray = []
	pcm.resize(frames.size() * 2)
	var energy: float = 0
	for i: int in range(frames.size()):
		var taper: float = smoothstep(0, RATE * 0.03, frames.size() - i - 1)
		var sample: float = frames[i] * level * taper / peak
		energy += sample * sample
		pcm.encode_s16(i * 2, roundi(sample * 32767))
	var wave: AudioStreamWAV = AudioStreamWAV.new()
	wave.format = AudioStreamWAV.FORMAT_16_BITS
	wave.mix_rate = RATE
	wave.data = pcm
	print(
		id,
		" ",
		frames.size() * 1.0 / RATE,
		" s, RMS ",
		linear_to_db(sqrt(energy / frames.size())),
		" dB"
	)
	return wave.save_to_wav("res://assets/sound/" + id + ".wav") == OK
