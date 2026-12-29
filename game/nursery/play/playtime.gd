class_name Playtime
extends RefCounted

## Toys of the garden shared by both pupils. Each screen draws its own copy
## of the room, but a tune, a tower or a hiding dragon is common to them.
## Kept for the session only. Nothing here is written to a save.
const ABSENT: float = 0.2

var time: float = 0.0
var tune: MushroomTune = MushroomTune.new()
var spell: CaterpillarSpell = CaterpillarSpell.new()
var hiding: DragonHide = DragonHide.new()
var tower: TurtleTower = TurtleTower.new()
var bells: MoonStars = MoonStars.new()
var _clocks: Array[float] = [-1.0, -1.0]
var _audible: Array[bool] = [false, false]


## Two screens advance in turn with the same step. Let the first one move
## the toys. If it pauses or leaves, the other continues without a jump.
func tick(slot: int, delta: float, audible: bool) -> void:
	_audible[slot] = audible
	if _clocks[slot] < 0:
		_clocks[slot] = maxf(0, time - delta)
	_clocks[slot] = maxf(_clocks[slot] + delta, time - delta)
	var step: float = _clocks[slot] - time
	if step <= 0.000001:
		return
	time += step
	tune.advance(step)
	spell.advance(step)
	hiding.advance(step)
	tower.advance(step)
	bells.advance(step)


func leave(slot: int) -> void:
	_clocks[slot] = -1.0


func present(slot: int) -> bool:
	return _clocks[slot] >= 0 and _clocks[slot] > time - ABSENT


## A shared sound is played once, by the first pupil able to hear it.
func ear(slot: int) -> bool:
	for index: int in range(_clocks.size()):
		if present(index) and _audible[index]:
			return index == slot
	return false
