@tool
class_name WindMark
extends Marker3D

## Rings, air currents and the landing circle of the broom lesson. They
## follow the stadium when a designer moves or turns the whole pitch.
@export_range(0, 12, 1) var order: int = 0
@export_range(1, 12, 0.1) var radius: float = 3.4:
	set(value):
		radius = value
		gizmo_extents = value


func _ready() -> void:
	gizmo_extents = radius


## Marks in lesson order, or nothing if a number is missing or repeated.
static func course(pitch: Node) -> Array[WindMark]:
	var found: Dictionary[int, WindMark] = {}
	for item: Node in pitch.find_children("*", "Marker3D", true, false):
		if not item is WindMark:
			continue
		var mark: WindMark = item
		if found.has(mark.order):
			return []
		found[mark.order] = mark
	var result: Array[WindMark] = []
	for index: int in range(found.size()):
		if not found.has(index):
			return []
		result.append(found[index])
	return result
