class_name ThicketCall
extends RefCounted

## A rising open vowel with a short, softer answer from the trees.
const RATE: int = 12000
const DELAY: int = 2940

static var _voice: AudioStreamWAV


static func play(sound: Soundscape) -> void:
	if not sound.active or sound.gain("effects") <= 0:
		return
	if not _voice:
		_voice = _cry()
	sound.play_stream(_voice, 0.34, 1)


static func _cry() -> AudioStreamWAV:
	var samples: PackedByteArray = PackedByteArray()
	samples.resize((RATE + 2 * DELAY) * 2)
	var phase: float = 0
	for i: int in range(samples.size() / 2):
		var time: float = float(i) / RATE
		var pitch: float = 319 + 71 * sin(time * 4.1) + 10 * sin(time * 41)
		phase += TAU * pitch / RATE
		var gain: float = smoothstep(0, 0.083, time) * (1 - smoothstep(0.52, 0.92, time))
		var vowel: float = 0.27 * sin(phase) + 0.39 * sin(phase * 2) + 0.21 * sin(phase * 3)
		var pulse: float = gain * (0.79 + 0.19 * cos(time * 16)) * (vowel + 0.1 * sin(phase * 7))
		var echo: int = samples.decode_s16(2 * (i - DELAY)) if i >= DELAY else 0
		samples.encode_s16(i * 2, roundi(23400 * pulse + 0.28 * echo))
	var stream: AudioStreamWAV = AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = RATE
	stream.data = samples
	return stream
