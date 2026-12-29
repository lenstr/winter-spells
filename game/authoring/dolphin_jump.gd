@tool
class_name DolphinJump
extends Marker3D

## Distance is measured on the boat's path. The second editable marker
## defines the landing point, so both arcs can clear the piers.
@export_range(0, 420, 0.25) var start: float
@export_range(1, 30, 0.25) var span: float = 16
@export_range(0.1, 10, 0.05) var rise: float = 4.18
@export_range(0.1, 6, 0.05) var depth: float = 1.6


func finish() -> Vector3:
	var end: Marker3D = get_node("Нырок") as Marker3D
	return end.global_position


func pose(fraction: float, stature: float) -> Transform3D:
	var line: Vector3 = finish() - global_position
	var height: float = rise * stature
	var point: Vector3 = global_position + line * fraction
	point.y += 4 * height * fraction * (1 - fraction) - depth
	var axes: Vector3 = Vector3(
		atan2(4 * height * (1 - 2 * fraction), Vector2(line.x, line.z).length()),
		atan2(-line.x, -line.z),
		0.17 * sin(fraction * TAU)
	)
	return Transform3D(Basis.from_euler(axes).scaled(Vector3.ONE * stature), point)
