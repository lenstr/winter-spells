@tool
class_name Airspace
extends Marker3D

## A safe approach slope around a tower or roof, local to the building.
## Expanding the landing margin leaves enough room to unfold a griffin's wings.
@export var block_takeoff: bool = true
@export var footprint: Vector2 = Vector2.ZERO
@export_range(0, 40, 0.1) var landing_margin: float = 2.0
@export_range(0, 120, 0.1) var clearance: float = 18.0
@export_range(0.1, 2.0, 0.01) var slope: float = 0.6


class Zone:
	var inverse: Transform2D
	var extent: Vector2
	var landing_margin: float
	var clearance: float
	var slope: float
	var bounds: Rect2

	func distance(point: Vector2) -> float:
		var local: Vector2 = inverse * point
		return (local.abs() - extent).max(Vector2.ZERO).length()


func volume(pose: Transform3D) -> Zone:
	var zone: Zone = Zone.new()
	var axes: Transform2D = Transform2D(
		Vector2(pose.basis.x.x, pose.basis.x.z),
		Vector2(pose.basis.z.x, pose.basis.z.z),
		Vector2(pose.origin.x, pose.origin.z)
	)
	zone.inverse = axes.affine_inverse()
	zone.extent = footprint * 0.5
	zone.landing_margin = landing_margin if block_takeoff else -1
	zone.clearance = pose.origin.y + clearance * absf(pose.basis.y.y)
	zone.slope = slope
	zone.bounds = axes * Rect2(-zone.extent, footprint).grow(landing_margin)
	return zone
