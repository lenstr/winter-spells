class_name TurtleTower
extends RefCounted

## Turtles hang from the moon and drop onto each other's backs. A miss
## costs nothing. The turtle rolls over, laughs and climbs up again.
signal released
signal stacked(index: int, neat: bool)
signal tumbled
signal completed
signal cleared

enum Phase { SWING, FALL, SETTLE, TUMBLE, PARTY, LEAVE }
const GOAL: int = 5
const REACH: float = 0.76
const FALLING: float = 0.36
const TOLERANCE: float = 0.34
const NEAT: float = 0.09
const SETTLING: float = 0.42
const TUMBLING: float = 1.5
const PARTYING: float = 4.2
const LEAVING: float = 1.5

var phase: Phase = Phase.SWING
var offsets: PackedFloat32Array = []
var angle: float = 0.0
var clock: float = 0.0
var landing: float = 0.0


func swing() -> float:
	return sin(angle) * REACH


func top() -> float:
	return offsets[-1] if not offsets.is_empty() else 0.0


func drop() -> bool:
	if phase != Phase.SWING:
		return false
	landing = swing()
	phase = Phase.FALL
	clock = 0.0
	released.emit()
	return true


func advance(delta: float) -> void:
	clock += delta
	match phase:
		Phase.SWING:
			angle += delta * (1.45 + 0.16 * offsets.size())
		Phase.FALL:
			if clock >= FALLING:
				_land()
		Phase.SETTLE:
			if clock >= SETTLING:
				if offsets.size() >= GOAL:
					phase = Phase.PARTY
					completed.emit()
				else:
					phase = Phase.SWING
				clock = 0.0
		Phase.TUMBLE:
			if clock >= TUMBLING:
				phase = Phase.SWING
				clock = 0.0
		Phase.PARTY:
			if clock >= PARTYING:
				phase = Phase.LEAVE
				clock = 0.0
		Phase.LEAVE:
			if clock >= LEAVING:
				phase = Phase.SWING
				clock = 0.0
				offsets.clear()
				cleared.emit()


func _land() -> void:
	var gap: float = landing - top()
	clock = 0.0
	if absf(gap) > TOLERANCE + (0.1 if offsets.is_empty() else 0.0):
		phase = Phase.TUMBLE
		tumbled.emit()
		return
	# Settle a little towards the middle, so the tower stays in reach.
	var neat: bool = absf(gap) <= NEAT
	offsets.append(top() if neat else landing * 0.8)
	phase = Phase.SETTLE
	stacked.emit(offsets.size() - 1, neat)
