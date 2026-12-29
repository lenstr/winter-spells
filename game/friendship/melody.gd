class_name FriendMelody
extends RefCounted

## Emma's rhyme names five strikes of the three belfry bells. A wrong bell
## starts the song again, the listener only says which line it broke.
enum Outcome { NEXT, WRONG, DONE }
const SNOW: int = 0
const STAR: int = 1
const HEART: int = 2
const SONG: Array[int] = [SNOW, STAR, SNOW, HEART, HEART]
const LINES: Array[int] = [0, 1, 2, 3, 3]
var place: int = 0
var misses: int = 0
var broken: int = -1


func line() -> int:
	return LINES[mini(place, SONG.size() - 1)]


func strike(bell: int) -> Outcome:
	if place >= SONG.size():
		return Outcome.DONE
	if SONG[place] != bell:
		broken = line()
		misses += 1
		# The first line can be started over by the very bell that broke it.
		place = 1 if place > 0 and bell == SONG[0] else 0
		return Outcome.WRONG
	broken = -1
	place += 1
	return Outcome.DONE if place == SONG.size() else Outcome.NEXT


func reset() -> void:
	place = 0
	broken = -1
