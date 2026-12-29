@tool
class_name PetalMesh
extends MouldedMesh

## A plump leaf, wing or ear growing upwards from the origin.
@export_range(0.01, 4, 0.01) var length: float = 0.5:
	set(value):
		length = value
		request_update()
@export_range(0.01, 4, 0.01) var width: float = 0.3:
	set(value):
		width = value
		request_update()
@export_range(0.002, 1, 0.002) var thickness: float = 0.05:
	set(value):
		thickness = value
		request_update()
## Below one the widest place is near the tip, above one near the root.
@export_range(0.3, 3, 0.01) var fullness: float = 1.0:
	set(value):
		fullness = value
		request_update()
@export_range(0.2, 2, 0.01) var point: float = 0.6:
	set(value):
		point = value
		request_update()
## Forward bend of the tip in metres.
@export_range(-2, 2, 0.01) var curl: float = 0.0:
	set(value):
		curl = value
		request_update()
## Lift of both edges, as in a spoon.
@export_range(-1, 1, 0.01) var cup: float = 0.0:
	set(value):
		cup = value
		request_update()


func _form(turn: float, along_leaf: float) -> Vector3:
	var t: float = clampf(along_leaf, 0, 1)
	var breadth: float = pow(maxf(0, sin(PI * pow(1.0 - t, fullness))), point) * width * 0.5
	var angle: float = turn * TAU
	var x: float = cos(angle) * breadth
	var depth: float = -sin(angle) * thickness * 0.5 * sqrt(maxf(0, sin(PI * t)))
	var bend: float = curl * t * t + cup * x * x / maxf(0.001, width * 0.5)
	return Vector3(x, along_leaf * length, depth + bend)
