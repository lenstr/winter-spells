@tool
class_name MeetingSpot
extends WorldAnchor

## Story positions override an outing only on the date of the meeting or
## while the quest is in progress. The original walking route stays intact.
@export_enum("Всегда", "Зимой", "В тёплое время") var climate: int = 0:
	set(value):
		climate = value
		_refresh()
@export var seated: bool = false


func applies(cold: bool) -> bool:
	return climate == 0 or (climate == 1) == cold


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if preview:
		preview.hide()
		preview.queue_free()
		preview = null
	visible = applies(preview_season == 1)
	if not show_model or not visible:
		return
	if key == "kitten":
		preview = ArtPack.get_pack("mounts").make("cat_autumn")
		preview.scale = Vector3.ONE * 0.91
	else:
		var file: ArtPack = ArtPack.get_pack("people")
		preview = file.make("%d_%s" % [index, School.SEASONS[preview_season]])
		preview.scale = Vector3.ONE * School.number(School.inhabitants[index].scale)
	add_child(preview)
