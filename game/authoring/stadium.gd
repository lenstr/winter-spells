@tool
class_name BroomStadium
extends SchoolSector

@export var field_radius: Vector2 = Vector2(36, 20)
@export_range(0.7, 1.55, 0.01) var lane_offset: float = 1.23
@export var title: String = "Квиддич"


class Field:
	var pose: Transform3D
	var inverse: Transform3D
	var extent: Vector2
	var lane_offset: float
	var title: String

	func local(at: Vector2) -> Vector2:
		var point: Vector3 = inverse * Vector3(at.x, pose.origin.y, at.y)
		return Vector2(point.x, point.z)

	func flat(at: Vector2) -> Vector2:
		var point: Vector3 = pose * Vector3(at.x, 0, at.y)
		return Vector2(point.x, point.z)

	func distance(at: Vector2) -> float:
		return (local(at) / extent).length()

	func confine(at: Vector2) -> Vector2:
		var point: Vector2 = local(at)
		return flat((point / extent).limit_length(0.982) * extent)


func field(at: Transform3D) -> Field:
	var result: Field = Field.new()
	result.pose = at
	result.inverse = at.affine_inverse()
	result.extent = field_radius
	result.lane_offset = lane_offset
	result.title = title
	return result
