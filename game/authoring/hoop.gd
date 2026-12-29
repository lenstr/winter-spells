@tool
class_name PitchHoop
extends WorldPiece

## Local X is normal to the goal plane. The ring moves together with the
## approach corridor, pole, spell contact point and the opening for the ball.
@export_enum("Запад", "Восток") var end: int = 0
@export_range(0, 2, 1) var lane: int = 1
@export_range(0.34, 2.25, 0.01) var rider_radius: float = 1.63
@export_range(0.1, 2.25, 0.01) var ball_radius: float = 2.12


func center() -> Vector3:
	var rim: Marker3D = $Center
	return rim.global_position


func local_distance(world_point: Vector3) -> Vector3:
	return global_basis.inverse() * (world_point - center())


func safe_landing(point: Vector3) -> Vector3:
	var offset: Vector3 = local_distance(point)
	if absf(offset.x) < 1.65 and absf(offset.z) < 3.1:
		point += global_basis.x * ((-1.65 if offset.x < 0 else 1.65) - offset.x)
	return point
