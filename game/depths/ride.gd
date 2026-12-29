class_name LiftRide
extends RefCounted

## The current carries a pupil up into a cloud of bubbles. The storey is
## changed inside the cloud, then the pupil settles on the other landing.
const HOP: float = 2.3
const DROP: float = 2.9
var lift: BubbleLift
var target: int = 0
var time: float = 0
var active: bool:
	get:
		return lift != null
var _from: float
var _up: bool


func begin(current: BubbleLift, storey: int) -> void:
	lift = current
	target = lift.other(storey)
	_up = target > storey
	_from = lift.landing(storey).y
	time = 0


func stop() -> void:
	lift = null
	time = 0


## Returns true for the single frame in which the storey changes.
func advance(delta: float) -> bool:
	var before: float = time
	time = minf(1, time + delta / maxf(0.1, lift.duration))
	return before < 0.5 and time >= 0.5


func height() -> float:
	if time < 0.5:
		return _from + (HOP if _up else 0.7) * smoothstep(0, 1, time * 2)
	var landing: float = lift.landing(target).y
	return landing + DROP * (1 - smoothstep(0, 1, time * 2 - 1))


## Full cover lasts long enough to hide the change of scenery.
func cover() -> float:
	return 1 - smoothstep(0.06, 0.26, absf(time - 0.5)) if active else 0.0
