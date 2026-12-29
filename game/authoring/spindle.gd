@tool
class_name MillSpindle
extends WorldPiece

## Driven by the same wind as the sails, according to the tooth ratio.
@export_enum("X", "Y", "Z") var axis: int = 2
@export_range(-8, 8, 0.05) var ratio: float = 1.0
@export_range(0, 360, 0.1, "degrees") var phase_degrees: float = 0.0
@export_range(0, 360, 0.1, "degrees") var preview_degrees: float = 0.0:
	set(value):
		preview_degrees = value
		if is_inside_tree() and Engine.is_editor_hint():
			turn(deg_to_rad(value))


func turn(angle: float) -> void:
	if art:
		art.rotation[axis] = angle * ratio + deg_to_rad(phase_degrees)
