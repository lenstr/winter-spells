@tool
class_name Boarding
extends Node3D

## Project each stopped coach's door onto the platform. Keep the target closest
## to the footpath as the preferred approach for the compass.
@export var sign: PackedScene
@export_range(1.7, 5.0, 0.01) var edge: float = 2.58
@export_range(0.1, 2.1, 0.01) var approach: float = 1.73
var marks: Array[WorldPiece] = []
var _target: WorldAnchor


func arrange(bridge: RailBridge, spacing: float, count: int) -> void:
	if not sign or not bridge.track:
		return
	if not _target:
		_target = WorldAnchor.new()
		_target.name = "Цель"
		_target.kind = WorldAnchor.Kind.WAYPOINT
		_target.key = "boarding"
		_target.caption = "На платформу"
		_target.symbol = "express"
		add_child(_target)
	while marks.size() > count:
		var old: WorldPiece = marks.pop_back()
		old.free()
	while marks.size() < count:
		var next: WorldPiece = sign.instantiate() as WorldPiece
		next.name = "Вагон%d" % (marks.size() + 1)
		add_child(next)
		marks.append(next)
	var base: Transform3D = bridge.local_pose(self)
	var inverse: Transform3D = base.affine_inverse()
	var closest: float = INF
	for i: int in range(count):
		var axle: Transform3D = bridge.frame(bridge.stop - spacing * (i + 1))
		var at: Transform3D = inverse * axle.translated_local(Vector3.FORWARD * edge)
		at.origin.y = 0.036
		marks[i].transform = at
		var candidate: Transform3D = at.translated_local(Vector3.FORWARD * approach)
		if candidate.origin.length_squared() < closest:
			closest = candidate.origin.length_squared()
			candidate.origin.y = 0
			_target.transform = candidate.rotated_local(Vector3.UP, PI)
