@tool
class_name RiverWheel
extends WorldPiece

## The old mill wheel still turns in the current.
@export_range(-2, 2, 0.01) var pace: float = 0.16


func turn(seconds: float) -> void:
	if art:
		art.rotation.z = seconds * pace
