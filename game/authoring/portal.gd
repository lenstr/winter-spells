@tool
class_name FacultyPortal
extends Node3D

## This pivot is the origin of the private residence. The open doorway,
## stair, rooms and all markers remain local when the parent wall moves.
@export_enum("wing", "grove", "star", "tide") var house: String = "wing"
@export var residence: PackedScene:
	set(value):
		residence = value
		_preview()
@export var lock: NodePath
@export var target: NodePath
## The faculty's own way in. Leave empty for a plain door.
@export var riddle: NodePath
@export var show_interior: bool = false:
	set(value):
		show_interior = value
		_preview()
@export_range(0.2, 6, 0.01) var opening_seconds: float = 1.26
@export_range(0, 1.3, 0.01) var centre_width: float = 0.92

var suite: Campus
var facade: WorldPiece


func _ready() -> void:
	facade = get_node_or_null("Facade")
	_preview()


func _preview() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if facade and facade.art:
		facade.art.visible = not show_interior
	if suite:
		suite.queue_free()
		suite = null
	if residence and show_interior:
		suite = residence.instantiate() as Campus
		suite.preview_lighting = false
		add_child(suite)


func access() -> int:
	return 4 << School.HOUSES.find(house)


func entrance() -> WorldPiece:
	return get_node_or_null(lock) as WorldPiece


func aim() -> Vector3:
	var marker: Node3D = get_node_or_null(target)
	return marker.global_position if marker else global_position


func local_at(point: Vector3) -> Vector3:
	return to_local(point)


func near(point: Vector3) -> bool:
	var trigger: SchoolTrigger = get_node_or_null("Reach")
	return trigger and trigger.contains(point)
