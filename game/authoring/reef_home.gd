@tool
class_name ReefHome
extends Node3D

## An open dwelling on the lake bed. The shell is always visible. The
## furnished room loads into view only on approach, together with its lamps.
@export var key: String
@export var caption: String
@export_range(6, 60, 0.5) var reveal: float = 24.0
## Height and radius of the shell. Passing schools swim over it.
@export_range(1, 14, 0.1) var roof: float = 8.0
@export_range(1, 12, 0.1) var girth: float = 5.2
## Turn off in the editor to study the outer shell on its own.
@export var show_interior: bool = true:
	set(value):
		show_interior = value
		if is_inside_tree() and Engine.is_editor_hint():
			_reveal(value)

var room: Node3D


func _ready() -> void:
	room = get_node_or_null(^"Комната") as Node3D
	if not Engine.is_editor_hint():
		_reveal(false)


func _reveal(open: bool) -> void:
	if room and room.visible != open:
		room.visible = open


func approach(visitor: Vector3) -> void:
	var gap: float = global_position.distance_to(visitor)
	_reveal(gap < reveal + (1.5 if room and room.visible else 0.0))
