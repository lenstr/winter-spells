class_name DragonHide
extends RefCounted

## Hide and seek with a baby dragon. It giggles, shakes its hiding place
## and finally lets its tail stick out, so every search ends well.
signal vanished
signal giggled(spot: int)
signal opened(index: int, empty: bool)
signal found(spot: int, count: int)
signal finished

enum Phase { NAP, DASH, HIDDEN, FOUND, PARTY }
const SPOTS: int = 6
const GOAL: int = 3
const DASHING: float = 0.9
const REJOICE: float = 1.9
const PARTYING: float = 5.0
const OPEN: float = 1.7
const TAIL: float = 9.0

var phase: Phase = Phase.NAP
var spot: int = -1
var previous: int = 0
var count: int = 0
var clock: float = 0.0
var hidden_for: float = 0.0
## Seconds since each lid was opened.
var lids: PackedFloat32Array = []
var shaken: float = INF
var _next: float = 0.0
var _random: RandomNumberGenerator = RandomNumberGenerator.new()


func _init() -> void:
	_random.randomize()
	lids.resize(SPOTS)
	lids.fill(INF)


func wake() -> bool:
	if phase == Phase.HIDDEN:
		_giggle()
		return true
	if phase != Phase.NAP:
		return false
	count = 0
	_dash()
	return true


func knock(index: int) -> bool:
	if index < 0 or index >= SPOTS or lids[index] < OPEN:
		return false
	lids[index] = 0.0
	var hit: bool = phase == Phase.HIDDEN and index == spot
	opened.emit(index, not hit)
	if hit:
		phase = Phase.FOUND
		clock = 0.0
		count += 1
		found.emit(spot, count)
	return true


func tail_shown() -> bool:
	return phase == Phase.HIDDEN and hidden_for > TAIL


func advance(delta: float) -> void:
	clock += delta
	shaken += delta
	for i: int in range(SPOTS):
		lids[i] += delta
	match phase:
		Phase.DASH:
			if clock >= DASHING:
				phase = Phase.HIDDEN
				clock = 0.0
				hidden_for = 0.0
				_next = 1.1
		Phase.HIDDEN:
			hidden_for += delta
			_next -= delta
			if _next <= 0:
				_giggle()
		Phase.FOUND:
			if clock >= REJOICE:
				if count < GOAL:
					_dash()
				else:
					phase = Phase.PARTY
					clock = 0.0
					finished.emit()
		Phase.PARTY:
			if clock >= PARTYING:
				phase = Phase.NAP
				clock = 0.0


func _giggle() -> void:
	shaken = 0.0
	_next = 3.6 if hidden_for < TAIL else 2.3
	giggled.emit(spot)


func _dash() -> void:
	phase = Phase.DASH
	clock = 0.0
	previous = maxi(0, spot)
	var next: int = _random.randi_range(0, SPOTS - 1)
	# An open lid would give the place away at once.
	while next == spot or lids[next] < OPEN:
		next = (next + 1) % SPOTS
	spot = next
	vanished.emit()
