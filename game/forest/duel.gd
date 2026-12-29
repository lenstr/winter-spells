class_name Duel
extends RefCounted

enum Phase { CHOICE, CHARGE, ATTACK, COUNTER, HURT, WON, LOST }
const GOAL: int = 3

var index: int
var rival: Dictionary
var phase: Phase = Phase.CHOICE
var hits: int = 0
var misses: int = 0
var age: float = 0.0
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
	return School.number(rival.windup[mini(GOAL - 1, hits)])


func flight() -> float:
	return School.number(rival.flight) + 0.32 * misses


func talking() -> bool:
	return phase in [Phase.CHOICE, Phase.WON, Phase.LOST]


func cast() -> bool:
	if phase != Phase.ATTACK:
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
				misses += 1
				enter(Phase.HURT)
		Phase.COUNTER:
			if age >= 1.06:
				enter(Phase.WON if hits == GOAL else Phase.CHARGE)
		Phase.HURT:
			if age >= 1.25:
				enter(Phase.LOST if misses == GOAL else Phase.CHARGE)
