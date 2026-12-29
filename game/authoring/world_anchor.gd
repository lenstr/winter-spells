@tool
class_name WorldAnchor
extends Marker3D

## This position and bearing are consumed directly by the game and compass.
enum Kind { DESTINATION, SPAWN, STAR, RESIDENT, ACTION, PASSAGE, WAYPOINT, TRIGGER, RING, GRIFFIN }
@export var kind: Kind = Kind.DESTINATION:
	set(value):
		kind = value
		notify_property_list_changed()
		if is_inside_tree() and Engine.is_editor_hint():
			update_gizmos()
		_refresh()
@export var key: String = "":
	set(value):
		key = value
		if is_inside_tree() and Engine.is_editor_hint():
			update_gizmos()
@export var caption: String = ""
## Centre of this destination on the illustrated map, in percent.
## Leave at zero for automatic placement from nearby landmarks.
@export var chart_position: Vector2 = Vector2.ZERO
## Width and depth in front of a passage that help a walker line
## up with it. Both values are in the marker's local coordinates.
@export var approach: Vector2 = Vector2.ZERO
## Дистанции полного и плавного выравнивания вдоль оси Z прохода.
@export var camera_alignment: Vector2 = Vector2(3.0, 5.2)
## Поправка по локальной X на подходе, если обзор перекрыт листвой.
@export_range(-2.0, 2.0, 0.01) var camera_side: float = 0
@export var symbol: String = "star8"
## Для жителей расстояние до собеседника измеряется в метрах мира.
## В редакторе потяните за одну из четырёх точек на окружности.
@export_range(0.1, 30, 0.05) var radius: float = 2.8:
	set(value):
		radius = value
		if is_inside_tree() and Engine.is_editor_hint():
			update_gizmos()
@export var index: int = 0:
	set(value):
		index = value
		_refresh()
@export var show_model: bool = true:
	set(value):
		show_model = value
		_refresh()
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		_refresh()

var preview: Node3D


func _validate_property(entry: Dictionary) -> void:
	if kind != Kind.PASSAGE and entry.name in ["approach", "camera_alignment", "camera_side"]:
		entry.usage = PROPERTY_USAGE_STORAGE


func _ready() -> void:
	_refresh()


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if preview:
		preview.hide()
		preview.queue_free()
		preview = null
	if not show_model:
		return
	match kind:
		Kind.RESIDENT:
			if index < 0 or index >= School.inhabitants.size():
				return
			var actor: Dictionary = School.inhabitants[index]
			preview = ArtPack.get_pack("people").make(
				"%d_%s" % [School.figure(index), School.SEASONS[preview_season]]
			)
			preview.scale = Vector3.ONE * School.number(actor.scale)
		Kind.STAR:
			preview = ArtPack.get_pack("magic").make("star")
		Kind.RING:
			preview = ArtPack.get_pack("lake").make("race")
			var number: Label3D = Label3D.new()
			number.text = str(index + 1)
			number.pixel_size = 0.035
			number.font_size = 62
			number.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			preview.add_child(number)
		Kind.GRIFFIN:
			preview = ArtPack.get_pack("mounts").make("twilight" if index == 1 else "frost")
			Plumage.position(preview as Skeleton3D, 0, 0, 1, 0, 0)
		Kind.SPAWN:
			var side: String = "left" if index == 0 else "right"
			preview = ArtPack.get_pack("hero0").make(side + "_" + School.SEASONS[preview_season])
	if preview:
		add_child(preview, false, Node.INTERNAL_MODE_BACK)


func site() -> Dictionary:
	return {
		"x": global_position.x,
		"y": global_position.y,
		"z": global_position.z,
		"title": caption,
		"icon": symbol,
		"angle": global_rotation.y
	}
