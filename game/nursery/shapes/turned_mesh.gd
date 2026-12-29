@tool
class_name TurnedMesh
extends MouldedMesh

## A form turned on a lathe, from the bottom up. Each point is a radius and
## a height. Lobes make the ribs of a pumpkin or the frill of a cap.
@export var profile: PackedVector2Array = [Vector2(0, 0), Vector2(0.5, 0.2), Vector2(0, 0.6)]:
	set(value):
		profile = value
		request_update()
@export_range(0, 24, 1) var lobes: int = 0:
	set(value):
		lobes = value
		request_update()
@export_range(0, 0.6, 0.005) var lobe_depth: float = 0.1:
	set(value):
		lobe_depth = value
		request_update()
## Straight edges between sharp tips, as on a paper star.
@export var pointed: bool = false:
	set(value):
		pointed = value
		request_update()
## Turns of the ribs around the axis from the bottom to the top.
@export_range(-3, 3, 0.05) var twist: float = 0.0:
	set(value):
		twist = value
		request_update()


func _form(turn: float, length: float) -> Vector3:
	var path: PackedVector3Array = []
	for point: Vector2 in profile:
		path.append(Vector3(point.x, point.y, 0))
	var at: Vector3 = smooth(path, length)
	var radius: float = maxf(0, at.x)
	if lobes > 0:
		var phase: float = (turn + twist * length) * lobes
		var hollow: float = 1.0 - sqrt(cos(phase * TAU) * 0.5 + 0.5)
		if pointed:
			hollow = absf(fposmod(phase + 0.5, 1.0) - 0.5) * 2.0
		radius *= 1.0 - lobe_depth * hollow
	var angle: float = turn * TAU
	return Vector3(cos(angle) * radius, at.y, -sin(angle) * radius)
