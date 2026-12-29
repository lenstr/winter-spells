@tool
class_name StemMesh
extends MouldedMesh

## A tube along a smooth path. Use it for tails, smiles, horns and stalks.
@export var path: PackedVector3Array = [Vector3.ZERO, Vector3(0, 0.5, 0)]:
	set(value):
		path = value
		request_update()
## Radii at equal intervals along the path. Rounded ends are added.
@export var radii: PackedFloat32Array = [0.05, 0.05]:
	set(value):
		radii = value
		request_update()
@export_range(0, 0.5, 0.01) var rounding: float = 0.12:
	set(value):
		rounding = value
		request_update()


func _form(turn: float, length: float) -> Vector3:
	var at: Vector3 = smooth(path, length)
	var ahead: Vector3 = smooth(path, length + 0.02) - smooth(path, length - 0.02)
	if ahead.length_squared() < 0.0000001:
		ahead = Vector3.UP
	ahead = ahead.normalized()
	var guide: Vector3 = Vector3.BACK if absf(ahead.z) < 0.9 else Vector3.UP
	var side: Vector3 = guide.cross(ahead).normalized()
	var front: Vector3 = ahead.cross(side)
	var radius: float = 0.05
	if not radii.is_empty():
		var place: float = clampf(length, 0, 1) * (radii.size() - 1)
		var i: int = mini(int(place), maxi(0, radii.size() - 2))
		radius = lerpf(radii[i], radii[mini(i + 1, radii.size() - 1)], place - i)
	if rounding > 0:
		var end: float = clampf(minf(length, 1.0 - length) / rounding, 0, 1)
		radius *= sqrt(1.0 - (1.0 - end) * (1.0 - end))
	var angle: float = turn * TAU
	return at + (side * cos(angle) + front * sin(angle)) * radius
