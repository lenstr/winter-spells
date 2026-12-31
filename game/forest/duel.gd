class_name Duel
extends RefCounted

enum Phase { CHOICE, CHARGE, ATTACK, COUNTER, HURT, WON, LOST }
const GOAL: int = 6
const HEARTS: int = 3
## Different rhythms for the feather, vine and storm. These are fractions of
## a projectile's flight, so both the cue and the shield use the same clock.
const RHYTHMS: Array[Array] = [
	[0.60, 0.53, 0.69, 0.48, 0.62, 0.75],
	[0.69, 0.44, 0.72, 0.47, 0.73, 0.55],
	[0.56, 0.67, 0.76, 0.57, 0.48, 0.68]
]

var index: int
var rival: Dictionary
var phase: Phase = Phase.CHOICE
var hits: int = 0
var misses: int = 0
var age: float = 0.0
var mistimed: bool = false
var intercepted: float = 0.0


func _init(opponent: int) -> void:
	index = opponent
	rival = ForestKeeper.catalog.rivals[index]


func enter(value: Phase) -> void:
	phase = value
	age = 0.0


func start() -> void:
	if phase == Phase.CHOICE or phase == Phase.LOST:
		hits = 0
		misses = 0
		enter(Phase.CHARGE)


func windup() -> float:
	var timings: Array = rival.windup
	var rhythm: int = (hits + misses) % timings.size()
	return School.number(timings[rhythm]) * (0.73 if hits >= 3 else 1.0)


func flight() -> float:
	return School.number(rival.flight) * (1.0 - 0.055 * hits) + 0.16 * misses


func beat() -> float:
	return RHYTHMS[index][mini(hits, GOAL - 1)]


func tolerance() -> float:
	return 0.18 - 0.012 * hits + 0.019 * misses


func ready() -> bool:
	return phase == Phase.ATTACK and absf(age / flight() - beat()) <= tolerance()


func _miss(early: bool) -> void:
	mistimed = early
	misses += 1
	enter(Phase.HURT)


func talking() -> bool:
	return phase in [Phase.CHOICE, Phase.WON, Phase.LOST]


func cast() -> bool:
	if phase != Phase.ATTACK:
		return false
	if not ready():
		_miss(age / flight() < beat())
		return false
	intercepted = age / flight()
	hits += 1
	enter(Phase.COUNTER)
	return true


func advance(delta: float) -> void:
	age += delta
	match phase:
		Phase.CHARGE:
			if age >= windup():
				enter(Phase.ATTACK)
		Phase.ATTACK:
			if age >= flight():
				_miss(false)
		Phase.COUNTER:
			if age >= 1.06:
				enter(Phase.WON if hits == GOAL else Phase.CHARGE)
		Phase.HURT:
			if age >= 1.25:
				enter(Phase.LOST if misses == HEARTS else Phase.CHARGE)
