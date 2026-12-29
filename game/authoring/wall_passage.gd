@tool
class_name WallPassage
extends WorldPiece

## An opening in a modular wall. The stone arch and its walkable floor
## can move together in the editor without creating a movable door.
@export_group("Проём в стене")
@export_range(0.8, 24.0, 0.05) var opening: float = 6.46:
	set(value):
		opening = value
		_changed()


func _ready() -> void:
	super._ready()
	if Engine.is_editor_hint():
		set_notify_local_transform(true)
	_changed()


func _notification(what: int) -> void:
	if what == NOTIFICATION_LOCAL_TRANSFORM_CHANGED:
		_changed()


func _changed() -> void:
	if is_inside_tree() and get_parent().has_method(&"rebuild_spans"):
		get_parent().call(&"rebuild_spans")
