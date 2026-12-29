class_name LunchBreak
extends RefCounted

## The routine of the guards. Everything follows from one number, the time
## spent in the cell, so a loaded game continues in the middle of a break.
enum Phase { WATCH, CALL, LEAVE, AWAY, RETURN }

const WATCH: float = 900
const CALL: float = 4.5
const WALK: float = 12
const AWAY: float = 300
const DEPART: float = WATCH + CALL
const EMPTY: float = DEPART + WALK
const COMEBACK: float = EMPTY + AWAY
const LENGTH: float = COMEBACK + WALK
## The guards go one after another, not through each other.
const QUEUE: float = 1.6
const GATE: float = 1.1


static func phase(clock: float) -> Phase:
	if clock < WATCH:
		return Phase.WATCH
	if clock < DEPART:
		return Phase.CALL
	if clock < EMPTY:
		return Phase.LEAVE
	return Phase.AWAY if clock < COMEBACK else Phase.RETURN


## Zero at the post, one behind the turn of the stairs.
static func absence(clock: float, index: int, count: int) -> float:
	var length: float = WALK - QUEUE * (count - 1)
	var gone: float = (clock - DEPART - QUEUE * index) / length
	if clock >= COMEBACK:
		gone = 1 - (clock - COMEBACK - QUEUE * index) / length
	return smoothstep(0, 1, gone)


## The bars at the stairs are raised only while the guards pass.
static func exit_gate(clock: float) -> float:
	return maxf(_raised(clock, DEPART, EMPTY), _raised(clock, COMEBACK, LENGTH))


## The grate in the corner stays up for the whole break.
static func grate(clock: float) -> float:
	return _raised(clock, EMPTY, COMEBACK)


static func _raised(clock: float, from: float, to: float) -> float:
	return smoothstep(from, from + GATE, clock) * (1 - smoothstep(to - GATE, to, clock))
