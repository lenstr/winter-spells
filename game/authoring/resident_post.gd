@tool
class_name ResidentPost
extends Marker3D

## Replies and the interaction radius live on the same transform as the
## resident. An optional service area prevents talking through a shop wall.
@export var full_name: String
@export var occupation: String
@export_multiline var lines: PackedStringArray
## История, в которой участвует житель. Она отвечает вместо обычных реплик.
@export var tale: String = ""
@export_range(0.7, 8, 0.05) var reach: float = 3.05
@export_range(6, 80, 0.5) var visible_distance: float = 38
@export_node_path("Area3D") var service_area: NodePath
@export_node_path("Node3D") var service_set: NodePath:
	set(value):
		service_set = value
		set_process(Engine.is_editor_hint() and not value.is_empty())
		_preview()
@export var bubbles: bool = false
@export var stationary: bool = false
@export var adult: bool = false
@export var archive: String = "neighbours":
	set(value):
		archive = value
		_preview()
@export_range(0, 63) var identity: int = 0:
	set(value):
		identity = value
		_preview()
@export_range(0.6, 1.6, 0.01) var stature: float = 1:
	set(value):
		stature = value
		_preview()
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		_preview()

@export_group("Вечер на рабочем месте")
@export_range(0, 600, 1) var evening_at: float = 550
@export_enum("default", "point", "inspect", "listen", "lookout")
var evening_gesture: String = "default"
@export_multiline var evening_line: String
@export_node_path("Node3D") var evening_target: NodePath
@export_range(-1, 15, 0.01) var target_height: float = 0

var _dummy: Node3D
var _stamp: int = 0


func _ready() -> void:
	set_process(Engine.is_editor_hint() and not service_set.is_empty())
	_preview()


func _preview() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if _dummy:
		_dummy.hide()
		_dummy.queue_free()
		_dummy = null
	if archive.is_empty() or not FileAccess.file_exists("res://assets/art/" + archive + ".wsp"):
		return
	var model: String = "%d_%s" % [identity, School.SEASONS[preview_season]]
	var pack: ArtPack = ArtPack.get_pack(archive)
	if pack.objects.has(model):
		_stamp = 0
		_dummy = pack.make(model)
		_dummy.scale = Vector3.ONE * stature
		add_child(_dummy, false, Node.INTERNAL_MODE_BACK)


func _process(_delta: float) -> void:
	var rig: Skeleton3D = _dummy as Skeleton3D
	if not rig:
		return
	var tea: TeaSet = get_node_or_null(service_set) as TeaSet
	if not tea or not tea.available():
		if _stamp:
			_preview()
		return
	var pose: int = hash(
		[global_transform, tea.place.global_transform, tea.hand, tea.preview_time, tea.holding]
	)
	if _stamp == pose:
		return
	_stamp = pose
	tea.preview_actor(rig, global_transform, stature)


func focus_point() -> Vector3:
	if evening_target.is_empty():
		return Vector3.INF
	var item: Node3D = get_node_or_null(evening_target) as Node3D
	if not item:
		return Vector3.INF
	return item.to_global(Vector3.UP * target_height)


func can_serve(point: Vector3) -> bool:
	if service_area.is_empty():
		return true
	var area: SchoolTrigger = get_node_or_null(service_area) as SchoolTrigger
	return area and area.contains(point)
