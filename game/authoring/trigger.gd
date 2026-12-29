@tool
class_name SchoolTrigger
extends Area3D

## Volumes are tested independently by each local player. The shared physics
## server does not need to track contacts for every point of interest.
@export var key: String
@export var caption: String
@export var enabled: bool = true
@export var index: int = 0


func _ready() -> void:
	collision_layer = 0
	collision_mask = 0
	monitorable = false
	monitoring = false


func contains(world: Vector3) -> bool:
	if not enabled or not is_visible_in_tree():
		return false
	for node: Node in get_children():
		var collider: CollisionShape3D = node as CollisionShape3D
		if not collider or collider.disabled or not collider.shape:
			continue
		var point: Vector3 = collider.to_local(world)
		if collider.shape is BoxShape3D:
			var box: BoxShape3D = collider.shape
			var p: Vector3 = point.abs() - box.size * 0.5
			if maxf(p.x, maxf(p.y, p.z)) <= 0:
				return true
		elif collider.shape is CylinderShape3D:
			var volume: CylinderShape3D = collider.shape
			if (
				absf(point.y) <= volume.height * 0.5
				and Vector2(point.x, point.z).length() <= volume.radius
			):
				return true
		elif collider.shape is SphereShape3D:
			var sphere: SphereShape3D = collider.shape
			if point.length() <= sphere.radius:
				return true
	return false
