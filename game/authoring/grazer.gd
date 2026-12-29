@tool
class_name Grazer
extends Marker3D

## Position is the centre of one animal's grazing patch. The three angular
## offsets let two animals share a walk cycle without marching in lockstep.
@export_range(0.35, 1.8, 0.01) var stature: float = 1:
	set(value):
		stature = value
		_notify()
@export_range(0, 4, 0.01) var radius: float = 0.73:
	set(value):
		radius = value
		_notify()
@export_range(1, 30, 0.01) var period: float = 10
@export_range(0, TAU, 0.001) var phase: float = 0
@export_range(0, TAU, 0.001) var angle: float = 0
@export var tint: Color = Color.WHITE


func _enter_tree() -> void:
	if Engine.is_editor_hint():
		set_notify_local_transform(true)
		_notify()


func _exit_tree() -> void:
	_notify()


func _notification(what: int) -> void:
	if what == NOTIFICATION_LOCAL_TRANSFORM_CHANGED or what == NOTIFICATION_VISIBILITY_CHANGED:
		_notify()


func _notify() -> void:
	if Engine.is_editor_hint() and is_inside_tree() and get_parent().has_method(&"redraw_herd"):
		get_parent().call(&"redraw_herd")
