extends SceneTree

## Generate the short water sounds offline. A low sheet of filtered
## noise follows the leading edge, then smaller droplets fall back in.
## Individual bubbles ring at different, slightly rising frequencies.
const RATE: int = 24000

var _random: RandomNumberGenerator = RandomNumberGenerator.new()


func _initialize() -> void:
	var ok: bool = _render("splash", 0.79, 181, 91822)
	for i: int in range(3):
		ok = _render("stroke%d" % i, 0.62, 132, 4603 + 311 * i) and ok
	quit(0 if ok else 1)


func _render(id: String, seconds: float, drops: int, variation: int) -> bool:
	_random.seed = variation
	var entry: bool = id == "splash"
	var frames: PackedFloat32Array = []
	frames.resize(roundi(seconds * RATE))
	_swell(frames, entry)
	for i: int in range(drops):
		var skew: float = 1.75 if entry else 1.21
		var delay: float = seconds * (0.017 + 0.79 * pow(_random.randf(), skew))
		var pitch: float = _random.randf_range(0.0, 1.0)
		var lower: float = 152.0 if entry else 204.0
		var hz: float = lower * pow(17.0, pitch)
		var size: float = 0.54 * _random.randf_range(0.41, 1.0) * (1.0 - 0.5 * pitch)
		size *= exp(-delay * (3.3 if entry else 4.7))
		if not entry:
			size *= 0.56 * smoothstep(0, 0.112, delay)
		_bubble(frames, delay, hz, size)
	return _write(id, frames)


func _swell(output: PackedFloat32Array, entry: bool) -> void:
	var bass: float = 0.0
	var mid: float = 0.0
	var spray: float = 0.0
	for i: int in range(output.size()):
		var t: float = float(i) / RATE
		var noise: float = _random.randf_range(-1, 1)
		bass = lerpf(bass, noise, 0.061 if entry else 0.046)
		mid = lerpf(mid, noise, 0.176)
		spray = lerpf(spray, noise, 0.64 if entry else 0.41)
		var wave: float = smoothstep(0.0, 0.031 if entry else 0.136, t)
		var pressure: float = (1.8 * bass + 0.37 * mid) * exp((-9.5 if entry else -7.9) * t)
		var air: float = (spray - mid) * (0.65 + 0.35 * sin(t * 39))
		air *= smoothstep(0, 0.058, t) * exp(-6.1 * t)
		output[i] = wave * (pressure + air * 0.54)


func _bubble(output: PackedFloat32Array, delay: float, hz: float, gain: float) -> void:
	var first: int = roundi(delay * RATE)
	var decay: float = 60.0 + 0.058 * hz
	var steps: int = mini(output.size() - first, ceili(6.0 * RATE / decay))
	for i: int in range(steps):
		var t: float = float(i) / RATE
		var frequency: float = hz * (1.0 + 3.1 * t)
		var rise: float = smoothstep(0, 0.0028, t)
		output[first + i] += sin(TAU * frequency * t) * gain * rise * exp(-decay * t)


func _write(id: String, frames: PackedFloat32Array) -> bool:
	var peak: float = 0
	for value: float in frames:
		peak = maxf(peak, absf(value))
	if peak < 0.01:
		return false
	var pcm: PackedByteArray = []
	pcm.resize(frames.size() * 2)
	var mean_square: float = 0
	for i: int in range(frames.size()):
		var taper: float = smoothstep(0, RATE * 0.039, frames.size() - i - 1)
		var sample: float = frames[i] * 0.81 * taper / peak
		mean_square += sample * sample
		pcm.encode_s16(i * 2, roundi(sample * 32767))
	var wave: AudioStreamWAV = AudioStreamWAV.new()
	wave.format = AudioStreamWAV.FORMAT_16_BITS
	wave.mix_rate = RATE
	wave.data = pcm
	print(id, " RMS ", linear_to_db(sqrt(mean_square / frames.size())), " dB")
	return wave.save_to_wav("res://assets/sound/" + id + ".wav") == OK
