@tool
class_name ForestGlade
extends SchoolSector

@export var title: String = "Запретный лес"
@export var canopy: Vector2 = Vector2(48, 60)
@export var canopy_height: float = 21


class Grove:
	var inverse: Transform3D
	var canopy: Vector2
	var height: float
	var title: String

	func shade(world_position: Vector3) -> float:
		var local: Vector3 = inverse * world_position
		if absf(local.x) > canopy.x * 1.29 or absf(local.z) > canopy.y * 1.3 or local.y >= height:
			return 0
		var point: Vector2 = Vector2(local.x, local.z) / canopy
		var d: float = sqrt(sqrt(point.x ** 4 + point.y ** 4))
		d += (
			0.034 * cos(0.142 * local.x + 0.09 * local.z)
			+ 0.029 * sin(local.z * 0.287 - local.x * 0.07)
		)
		return (1.0 - smoothstep(0.73, 1.14, d)) * (1 - smoothstep(height / 3, height, local.y))


func area(pose: Transform3D) -> Grove:
	var grove: Grove = Grove.new()
	grove.inverse = pose.affine_inverse()
	grove.canopy = canopy
	grove.height = canopy_height
	grove.title = title
	return grove
