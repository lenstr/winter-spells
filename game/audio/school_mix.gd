class_name SchoolMix
extends Node

## One music clock and one pair of ambience loops for the whole window.
## Going from one to two views keeps their phase and playback positions.
var listeners: Array[Soundscape] = []
var speaker: Soundscape
var queued: Soundscape
var _house: String
var _waiting_house: String
var _started: bool = false
var _theme: AudioStreamPlayer
var _fire: AudioStreamPlayer
var _wind: AudioStreamPlayer
var _wings: AudioStreamPlayer
var _skates: AudioStreamPlayer
var _music_gain: float = 0
var _blade_gain: float = 0
var _gust: float = 0
var _current_wind: float = 0
var _warmth: float = 0


func _ready() -> void:
	_theme = _loop("theme", &"Music")
	_fire = _loop("hearth", &"Ambience")
	_wind = _loop("wind", &"Ambience")
	_wings = _loop("wind", &"Wings")
	_skates = _loop("wind", &"Skates")


static func playback_mode() -> AudioServer.PlaybackType:
	# A browser sample keeps playing even if a WebGL frame blocks WASM.
	if OS.has_feature("web"):
		return AudioServer.PLAYBACK_TYPE_SAMPLE
	return AudioServer.PLAYBACK_TYPE_STREAM


func _loop(id: String, route: StringName) -> AudioStreamPlayer:
	var player: AudioStreamPlayer = AudioStreamPlayer.new()
	player.playback_type = playback_mode()
	# Web Audio samples bypass Godot bus filters. Use the same wind
	# recording with the two band-pass filters applied in advance.
	if player.playback_type == AudioServer.PLAYBACK_TYPE_SAMPLE:
		if route == &"Wings":
			id = "wings"
		elif route == &"Skates":
			id = "skates"
	player.stream = load("res://assets/sound/" + id + ".mp3") as AudioStream
	player.volume_db = -90
	player.bus = route
	add_child(player)
	return player


func unlock() -> void:
	if _started:
		return
	_started = true
	for sound: AudioStreamPlayer in [_theme, _fire, _wind, _wings, _skates]:
		sound.play()


func announce(source: Soundscape, house: String) -> void:
	cancel(source)
	if not source.audible() or source.gain("effects") <= 0:
		return
	if speaker and _house == house:
		return
	source.load_call(house)
	if speaker:
		queued = source
		_waiting_house = house
	else:
		speaker = source
		_house = house
		source.begin_call()


func cancel(source: Soundscape) -> void:
	if source == queued:
		queued = null
	if source != speaker:
		return
	speaker = null
	if queued:
		var next: Soundscape = queued
		queued = null
		if next.audible() and next.gain("effects") > 0:
			speaker = next
			_house = _waiting_house
			next.begin_call()


func detach(source: Soundscape) -> void:
	cancel(source)
	listeners.erase(source)


func suspend(paused: bool) -> void:
	# A hidden Web page may stop requesting frames immediately.
	AudioServer.set_bus_mute(0, paused)
	if paused:
		queued = null
		if speaker:
			speaker.silence()


func _process(delta: float) -> void:
	var count: int = 0
	var music_count: int = 0
	var concert: bool = false
	var narrated: bool = false
	for track: Soundscape in listeners:
		if track.mode != Soundscape.Mode.SILENT and not track.save.muted:
			music_count += 1
		if track.audible():
			count += 1
			concert = concert or track.mode == Soundscape.Mode.RECITAL
			narrated = narrated or track.narrating()
	var members: float = maxi(1, count)
	var effects_divisor: float = sqrt(members)
	var theme: float = 0
	var wind: float = 0
	var hearth: float = 0
	var pressure: float = 0
	var glide: float = 0
	var score: float = 0
	var ambience: float = 0
	for track: Soundscape in listeners:
		track.balance(delta, effects_divisor, listeners.size() > 1)
		# Reading a clue keeps the score in phase without bringing back
		# the frozen world's footsteps, wind or dialogue.
		if track.mode != Soundscape.Mode.SILENT:
			var level: float = track.gain("score") / maxi(1, music_count)
			var playing_notes: bool = concert or (track.active and track.room == "bells")
			score += level
			theme += db_to_linear(-20 if playing_notes else -14) * level
		if not track.audible():
			continue
		var strength: float = track.gain("environment") / members
		ambience += strength
		wind += track.wind * strength
		hearth += track.hearth * strength
		pressure += track.downstroke * strength
		glide += track.glide * track.gain("effects") / effects_divisor
	if not _started:
		return
	if speaker or narrated:
		theme *= 0.43
	_music_gain = _fade(_music_gain, theme, delta, 0.22 if score else 0.025)
	_current_wind = _fade(_current_wind, wind, delta, 0.38 if ambience else 0.025)
	_warmth = _fade(_warmth, hearth, delta, 0.32 if ambience else 0.025)
	_gust = _fade(_gust, pressure, delta, 0.048 if pressure else 0.085)
	_blade_gain = _fade(_blade_gain, glide, delta, 0.073 if glide else 0.028)
	_theme.volume_linear = _music_gain
	_wind.volume_linear = _current_wind
	_fire.volume_linear = _warmth
	_wings.volume_linear = _gust
	_skates.volume_linear = _blade_gain


static func _fade(current: float, target: float, delta: float, length: float) -> float:
	var amount: float = lerpf(current, target, 1.0 - exp(-delta / length))
	return 0.0 if amount < 0.00001 else amount


func shutdown() -> void:
	for child: Node in get_children():
		var track: AudioStreamPlayer = child as AudioStreamPlayer
		track.stop()
	_started = false
