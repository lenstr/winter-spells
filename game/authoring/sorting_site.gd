@tool
class_name SortingSite
extends Marker3D

## The courtyard only loads the temporary furniture for the ceremony.
## Turn on preview here to position the whole set against the architecture.
@export var setting: PackedScene:
	set(value):
		setting = value
		_refresh()
@export var preview: bool = false:
	set(value):
		preview = value
		_refresh()

var _preview: Node3D


func _ready() -> void:
	if Engine.is_editor_hint() and preview:
		_refresh.call_deferred()


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	var court: Node = get_parent()
	if court is Campus and court.is_node_ready():
		(court as Campus).set_banquet(preview)
	if _preview:
		_preview.hide()
		_preview.queue_free()
		_preview = null
	if preview and setting:
		_preview = setting.instantiate() as Node3D
		_preview.set_meta("archive", true)
		add_child(_preview)
