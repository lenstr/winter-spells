class_name EchoDuel
extends RefCounted

enum Phase { CHALLENGE, CHARGE, ATTACK, COUNTER, HURT, VANISH, LOST, WON }
const REFLECTIONS: int = 5
const HEARTS: int = 3
const CHARGE_TIME: float = 0.86
const RETURN_TIME: float = 0.52
const VANISH_TIME: float = 1.24

var phase: Phase = Phase.CHALLENGE
var age: float = 0.0
var hits: int = 0
var misses: int = 0
var symbol: int = -1
var intercepted: float = 0


func _enter(value: Phase) -> void:
	phase = value
	age = 0.0


func _charge() -> void:
	symbol = randi_range(0, 2) if symbol == -1 else (symbol + randi_range(1, 2)) % 3
	_enter(Phase.CHARGE)


func start() -> void:
	if not phase in [Phase.CHALLENGE, Phase.LOST]:
		return
	hits = 0
	misses = 0
	_charge()


func flight() -> float:
	return 4.5 - 0.325 * hits + 0.6 * misses


func travel() -> float:
	if phase == Phase.ATTACK:
		return minf(1, age / flight())
	if phase == Phase.COUNTER:
		return intercepted * maxf(0, 1.0 - age / RETURN_TIME)
	return 0


func cast(tone: int) -> bool:
	if phase != Phase.ATTACK:
		return false
	if tone != symbol:
		_miss()
	else:
		intercepted = travel()
		hits += 1
		_enter(Phase.COUNTER)
	return true


func _miss() -> void:
	misses += 1
	_enter(Phase.HURT)


func advance(delta: float) -> void:
	age += delta
	match phase:
		Phase.CHARGE:
			if age >= CHARGE_TIME:
				_enter(Phase.ATTACK)
		Phase.ATTACK:
			if age >= flight():
				_miss()
		Phase.COUNTER:
			if age >= RETURN_TIME + 0.48:
				if hits == REFLECTIONS:
					_enter(Phase.VANISH)
				else:
					_charge()
		Phase.HURT:
			if age >= 1.42:
				if misses == HEARTS:
					_enter(Phase.LOST)
				else:
					_charge()
		Phase.VANISH:
			if age >= VANISH_TIME:
				_enter(Phase.WON)
