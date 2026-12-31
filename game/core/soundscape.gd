class_name Soundscape
extends Node

## Local effects travel through this player's bus, including the room
## response. Their gain and mute switch also affect already ringing notes.
enum Mode { SILENT, SCORE, WORLD, RECITAL }

const TRIM: Dictionary[String,float] = {
	"wand": -15.0,
	"bell": 16.0,
	"snow": 6.0,
	"floor": 10.0,
	"pages": -9.0,
	"star": -4.0,
	"lift": -15.0,
	"seal": -14.0,
	"fireworks": 16.0,
}
const CHIMES: Array[AudioStreamWAV] = [
	preload("res://assets/sound/chime0.wav"),
	preload("res://assets/sound/chime1.wav"),
	preload("res://assets/sound/chime2.wav")
]
const ENTRY: AudioStreamWAV = preload("res://assets/sound/splash.wav")
const STROKES: Array[AudioStreamWAV] = [
	preload("res://assets/sound/stroke0.wav"),
	preload("res://assets/sound/stroke1.wav"),
	preload("res://assets/sound/stroke2.wav"),
]
## Performances underwater. Rebuild with tools/art/betrayal.gd.
const CUES: Dictionary[String,AudioStreamWAV] = {
	"crack": preload("res://assets/sound/crack.wav"),
	"laugh": preload("res://assets/sound/laugh.wav"),
	"conch": preload("res://assets/sound/conch.wav"),
	"gate": preload("res://assets/sound/gate.wav"),
	"jingle": preload("res://assets/sound/jingle.wav"),
}
## Short original effects of the bracelet story.
const TALE: Dictionary[String, AudioStreamWAV] = {
	"mew": preload("res://assets/sound/mew.wav"),
	"clank": preload("res://assets/sound/clank.wav"),
	"steam": preload("res://assets/sound/steam.wav"),
	"kindle": preload("res://assets/sound/kindle.wav"),
	"moonray": preload("res://assets/sound/moonray.wav"),
	"ratchet": preload("res://assets/sound/ratchet.wav"),
	"pop": preload("res://assets/sound/pop.wav"),
	"oops": preload("res://assets/sound/oops.wav"),
}
const PITCH: Array[float] = [392.0, 493.88, 587.33]
const WET: Dictionary[String,float] = {
	"hall": 0.226, "bells": 0.137, "stars": 0.208, "cottage": 0.075, "gallery": 0.117
}
const STEP_RATES: Array[float] = [0.96, 1.08, 1.01, 1.05, 0.92, 1.03]

var save: Progress
var mix: SchoolMix
var room: String = "yard"
var mode: Mode = Mode.WORLD
var active: bool:
	get:
		return mode == Mode.WORLD or mode == Mode.RECITAL
var wind: float = 2.0
var hearth: float = 0.0
var glide: float = 0.0
var downstroke: float = 0.0
var _effects: Array[AudioStreamPlayer] = []
var _voice: AudioStreamPlayer
var _dialogue: AudioStreamPlayer
var _route: StringName
var _bus: int
var _echo: AudioEffectReverb
var _pan: AudioEffectPanner
var _level: float = 1.0
var _step: int = 0
var _stroke: int = 0
var _last: Dictionary[String,int] = {}


func setup(record: Progress, concert: SchoolMix) -> void:
	save = record
	mix = concert
	mix.listeners.append(self)
	_route = StringName("Effects%d" % (save.player + 1))
	_bus = AudioServer.get_bus_index(_route)
	_echo = AudioServer.get_bus_effect(_bus, 0) as AudioEffectReverb
	_pan = AudioServer.get_bus_effect(_bus, 1) as AudioEffectPanner
	_echo.wet = 0.0
	_voice = _player()
	_voice.finished.connect(_call_ended)
	_dialogue = _player()
	for i: int in range(12):
		_effects.append(_player())
	_level = gain("effects")
	AudioServer.set_bus_volume_db(_bus, linear_to_db(maxf(0.00001, _level)))


func _player() -> AudioStreamPlayer:
	var player: AudioStreamPlayer = AudioStreamPlayer.new()
	player.playback_type = SchoolMix.playback_mode()
	player.bus = _route
	add_child(player)
	return player


func unlock() -> void:
	mix.unlock()


func audible() -> bool:
	return active and not save.muted


func gain(channel: String) -> float:
	if save.muted:
		return 0
	var fraction: float = save.levels[channel] * 0.01
	return fraction * fraction


func balance(delta: float, divisor: float, duo: bool) -> void:
	var target: float = gain("effects") / divisor if active else 0.0
	var pan: float = (0.22 if save.player else -0.22) if duo else 0.0
	if not is_equal_approx(_pan.pan, pan):
		_pan.pan = pan
	if (mix.speaker == self or mix.queued == self) and target <= 0:
		silence()
	if is_equal_approx(target, _level):
		return
	_level = lerpf(_level, target, 1.0 - exp(-delta / 0.025))
	if absf(target - _level) < 0.00001:
		_level = target
	AudioServer.set_bus_volume_db(_bus, linear_to_db(maxf(0.00001, _level)))


func listen(stage: Stage, next: Mode) -> void:
	mode = next
	if _dialogue.stream_paused == active:
		_dialogue.stream_paused = not active
	if not stage or not active:
		return
	var place: String = stage.clock.room.key if stage.clock.room else "yard"
	if stage.buildings.near() or stage.lodging.suite:
		place = "cottage"
	elif stage.depths.active or stage.rail.riding():
		place = "hall"
	elif place == "yard" and stage.traveller.area & SchoolPaths.INSIDE:
		place = "hall"
	elif place == "yard" and not stage.flight.active:
		var walker: Traveller = stage.traveller
		if walker.paths.zone(walker.point, walker.secret_mask).begins_with("bridge_"):
			place = "gallery"
	if place != room:
		room = place
		_echo.wet = WET.get(room, 0.0)
	hearth = 0.0
	match room:
		"cottage":
			wind = 0.12
			hearth = 1.52 if not stage.lodging.suite or stage.lodging.room == "lounge" else 0.42
		"hall":
			wind = 0.0
			if not stage.depths.active and not stage.rail.riding():
				hearth = 1.2
		"gallery":
			wind = 0.92 + stage.weather.storm * 0.71
		"bells":
			wind = 0.75
		"stars":
			wind = 0.35
		_:
			wind = 2.0
	if not stage.flight.active and not stage.depths.active:
		var ear: Vector3 = stage.traveller.hero.global_position + Vector3.UP * 1.48
		hearth = maxf(hearth, stage.lights.crackle(ear))
	downstroke = 0.0
	glide = 0.0
	if stage.flight.active:
		wind += roundf(stage.flight.speed * 8) * 0.28
		if not stage.flight.broom and not stage.flight.eagle:
			downstroke = roundf(stage.flight.mount.griffin.downstroke * 12) * 0.413
	else:
		glide = roundf(stage.traveller.skating * 12) * 0.225


func speak(id: String) -> void:
	if not id.is_empty():
		mix.announce(self, id)


## A cinematic line belongs to the local camera and cannot wait in the
## shared queue of sorting announcements when two pupils play together.
func narrate(recording: AudioStream) -> void:
	_dialogue.stream = recording
	_dialogue.play()
	_dialogue.stream_paused = not active


func narrating() -> bool:
	return _dialogue.playing and not _dialogue.stream_paused and gain("effects") > 0


func end_narration() -> void:
	_dialogue.stop()
	_dialogue.stream = null


func load_call(id: String) -> void:
	_voice.stream = load("res://assets/voices/" + id + ".mp3") as AudioStream


func begin_call() -> void:
	_voice.play()


func _call_ended() -> void:
	mix.cancel(self)


func silence() -> void:
	_voice.stop()
	mix.cancel(self)


func play(key: String, volume: float = 0.58, pitch: float = 1.0) -> void:
	effect(key, volume, pitch)


func effect(key: String, volume: float = 0.58, pitch: float = 1.0) -> AudioStreamPlayer:
	if not active or gain("effects") <= 0:
		return null
	var now: int = Time.get_ticks_msec()
	if _last.has(key) and now - _last[key] < (45 if key == "bell" else 95):
		return null
	_last[key] = now
	if key == "bell":
		for i: int in range(CHIMES.size()):
			if absf(PITCH[i] - pitch * 2033.0) < 0.1:
				return play_stream(CHIMES[i], volume / 0.9, 1.0, i - 1)
	if TALE.has(key):
		return play_stream(TALE[key], volume, pitch)
	var stream: AudioStream = load("res://assets/sound/" + key + ".mp3") as AudioStream
	var trim: float = TRIM.get(key, 0.0)
	return play_stream(stream, db_to_linear(trim) * volume / 0.58, pitch)


func cue(key: String, volume: float = 1.0, pitch: float = 1.0) -> AudioStreamPlayer:
	if not active or gain("effects") <= 0:
		return null
	return play_stream(CUES[key], volume, pitch)


func step(snow: bool, ice: bool, landing: bool, weight: float = 1.0) -> void:
	if not active or gain("effects") <= 0:
		return
	var id: String = "snow" if snow else "floor"
	var stream: AudioStream = load("res://assets/sound/" + id + ".mp3") as AudioStream
	if landing:
		play_stream(stream, db_to_linear(TRIM[id] - (2 if ice else 0)), 1.05 if ice else 0.84)
		return
	var rate: float = STEP_RATES[_step % STEP_RATES.size()]
	var volume: float = TRIM[id] - (2.25 if _step % 2 else 0.75)
	if ice:
		rate *= 1.24
		volume -= 2.16 + 4.4 * glide / 2.7
	# Paws are lighter and tap at a higher pitch than boots.
	rate *= 1 + 0.34 * (1 - weight)
	play_stream(stream, db_to_linear(volume) * weight, rate, 1 if _step % 2 else -1)
	_step += 1


func splash(entry: bool, effort: float) -> void:
	if not active or gain("effects") <= 0:
		return
	if entry:
		play_stream(ENTRY, 0.51, 1.0)
		return
	var index: int = _stroke % STROKES.size()
	var pitch: float = STEP_RATES[_stroke % STEP_RATES.size()]
	var weight: float = lerpf(0.064, 0.19, effort)
	var trim: float = 1.17 if index == 0 else 0.91
	play_stream(STROKES[index], weight * trim, pitch)
	_stroke += 1


func route(side: int = 0) -> StringName:
	if side == 0:
		return _route
	return StringName(String(_route) + ("Left" if side < 0 else "Right"))


func play_stream(
	stream: AudioStream, volume: float, pitch: float, side: int = 0
) -> AudioStreamPlayer:
	var player: AudioStreamPlayer = _effects.pop_front()
	_effects.append(player)
	player.stop()
	player.bus = route(side)
	player.stream = stream
	player.volume_linear = volume
	player.pitch_scale = pitch
	player.play()
	return player


func stop_all() -> void:
	silence()
	for node: Node in get_children():
		if node is AudioStreamPlayer:
			(node as AudioStreamPlayer).stop()


func _exit_tree() -> void:
	if mix:
		stop_all()
		mix.detach(self)
