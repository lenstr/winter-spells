@tool
class_name ReefChime
extends WorldPiece

## A shell bell. It rings on a touch or a charm and swings to a stop.
@export_range(0, 4) var note: int = 0
const PITCHES: Array[float] = [0.75, 0.841, 0.944, 1.122, 1.26]
var swing: float = 0
var _speed: float = 0


func strike(force: float = 1.0) -> void:
	_speed += 5.2 * force


func settle(delta: float) -> void:
	_speed += (-38.0 * swing - 1.35 * _speed) * delta
	swing += _speed * delta
	rotation.z = swing
