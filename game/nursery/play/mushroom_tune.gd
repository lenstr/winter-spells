class_name MushroomTune
extends RefCounted

## Eight mushrooms are the notes of a tune, their height is the pitch.
## A frog hops there and back over the caps and plays what it lands on.
signal rang(index: int, level: int)
signal landed(index: int, bar: int)
signal settled

const COUNT: int = 8
const LEVELS: int = 4
const BEAT: float = 0.34
## C, E, G and A sound well in any order above the four bass notes.
const PITCHES: Array[float] = [261.63, 329.63, 392.0, 440.0]
const BASS: Array[float] = [130.81, 110.0, 87.31, 98.0]

var levels: PackedInt32Array = []
var since: PackedFloat32Array = []
var playing: bool = false
var beat: int = 0
var phase: float = 0.0


func _init() -> void:
	levels.resize(COUNT)
	since.resize(COUNT)
	since.fill(INF)


static func place(count: int) -> int:
	var turn: int = posmod(count, COUNT * 2)
	return turn if turn < COUNT else COUNT * 2 - 1 - turn


func awake() -> int:
	var total: int = 0
	for level: int in levels:
		total += int(level > 0)
	return total


func touch(index: int) -> void:
	if index < 0 or index >= COUNT:
		return
	levels[index] = (levels[index] + 1) % (LEVELS + 1)
	since[index] = 0.0
	rang.emit(index, levels[index])
	if not playing and levels[index] > 0:
		playing = true
		beat = -1
		phase = 0.0


func advance(delta: float) -> void:
	for i: int in range(COUNT):
		since[i] += delta
	if not playing:
		return
	phase += delta / BEAT
	while phase >= 1.0 and playing:
		phase -= 1.0
		beat += 1
		_land()


func _land() -> void:
	if awake() == 0:
		playing = false
		phase = 0.0
		settled.emit()
		return
	var index: int = place(beat)
	landed.emit(index, posmod(beat, COUNT * 2))
	if levels[index] > 0:
		since[index] = 0.0
		rang.emit(index, levels[index])
