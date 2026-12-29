@tool
class_name PawCrossing
extends Marker3D

## Several trails meet here. Their light goes out after a while, so the
## reader compares the prints before setting off.
@export_range(0, 2, 1) var index: int = 0
@export_multiline var success: String = ""


func trails() -> Array[PawTrail]:
	var result: Array[PawTrail] = []
	for child: Node in get_children():
		if child is PawTrail:
			result.append(child as PawTrail)
	return result
