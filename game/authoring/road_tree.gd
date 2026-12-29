@tool
class_name RoadTree
extends Node3D

## A tree is one editable transform. The grove renders the whole patch in a
## pair of MultiMeshes, and derives trunk size from these same local axes.
@export_enum("Ель", "Клён", "Цветущая") var species: int = 0:
	set(value):
		species = value
		_notify()
@export_range(0.35, 1.8, 0.01) var lightness: float = 1:
	set(value):
		lightness = value
		_notify()


func _enter_tree() -> void:
	if Engine.is_editor_hint():
		set_notify_local_transform(true)
		_notify()


func _exit_tree() -> void:
	if Engine.is_editor_hint():
		_notify()


func _notification(what: int) -> void:
	if what == NOTIFICATION_LOCAL_TRANSFORM_CHANGED or what == NOTIFICATION_VISIBILITY_CHANGED:
		_notify()


func _notify() -> void:
	if is_inside_tree() and Engine.is_editor_hint() and get_parent().has_method(&"refresh_trees"):
		get_parent().call(&"refresh_trees")
