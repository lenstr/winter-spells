@tool
class_name MoonMirror
extends Node3D

## The glass clicks into notches. Each one is written as «откуда>куда» with
## the names of neighbours in the scene, so moving anything keeps the
## reflection exact.
@export_range(0, 5, 1) var index: int = 0
@export var notches: PackedStringArray = []
@export_range(0, 8, 1) var notch: int = 0:
	set(value):
		notch = value
		_preview()

const HEIGHT: float = 1.57
@onready var disc: Node3D = $"Зеркало"


func _ready() -> void:
	# Neighbours of a freshly loaded scene enter the tree after this one.
	_preview.call_deferred()


func focus() -> Vector3:
	return global_position + Vector3.UP * HEIGHT


func normal(position_now: int) -> Vector2:
	if notches.is_empty():
		return Vector2.DOWN
	var pair: PackedStringArray = notches[posmod(position_now, notches.size())].split(">")
	var from: Node3D = get_parent().get_node(NodePath(pair[0])) as Node3D
	var to: Node3D = get_parent().get_node(NodePath(pair[1])) as Node3D
	return MoonPath.between(
		SchoolPaths.flat(global_position),
		SchoolPaths.flat(from.global_position),
		SchoolPaths.flat(to.global_position)
	)


func bearing(position_now: int) -> float:
	var facing: Vector2 = normal(position_now)
	return atan2(facing.x, facing.y)


func _preview() -> void:
	if Engine.is_editor_hint() and is_inside_tree() and disc:
		disc.global_rotation = Vector3(0, bearing(notch), 0)
