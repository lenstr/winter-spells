class_name BunOven
extends RefCounted

## A bun browns while the oven is shut. Everyone has a favourite crust, and
## only a burnt or an overdone one has to be shaped from fresh dough.
enum Outcome { PALE, READY, DARK, BURNT }
const NAMES: Array[String] = ["Луна", "Звёздочка", "Сердечко"]
const SHAPES: Array[String] = ["moon", "star", "heart"]
const GOALS: Array[float] = [0.3, 0.54, 0.78]
const RATES: Array[float] = [0.085, 0.112, 0.1]
const MARGIN: float = 0.105
const COAL: float = 0.97
var bun: int
var brown: float = 0.0
var baking: bool = false
var failures: int = 0


func _init(index: int) -> void:
	bun = index


func shut() -> void:
	baking = true


func advance(delta: float) -> bool:
	if not baking:
		return false
	brown = minf(1.0, brown + RATES[bun] * delta)
	if brown < COAL:
		return false
	baking = false
	return true


func judge() -> Outcome:
	if brown >= COAL:
		return Outcome.BURNT
	if brown < GOALS[bun] - MARGIN:
		return Outcome.PALE
	if brown > GOALS[bun] + MARGIN:
		return Outcome.DARK
	return Outcome.READY


func pull() -> Outcome:
	baking = false
	var outcome: Outcome = judge()
	if outcome in [Outcome.DARK, Outcome.BURNT]:
		failures += 1
	return outcome


func fresh() -> void:
	baking = false
	brown = 0
