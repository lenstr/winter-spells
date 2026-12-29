@tool
class_name PupilSpot
extends Marker3D

## Room for one pupil. The arrow of the marker is the direction of the gaze.
## Place it under a chair to keep the seat attached when the chair moves.
enum Pose { STAND, SIT, RUG }
const TASKS: Array[String] = [
	"default", "point", "inspect", "listen", "lookout", "write", "read", "spell", "chat"
]
@export var pose: Pose = Pose.STAND
@export_enum(
	"default", "point", "inspect", "listen", "lookout", "write", "read", "spell", "chat"
)
var task: String = "default"
## Pupils in the same circle turn to each other and take turns speaking.
@export_range(0, 9, 1) var circle: int = 0
## Local position from which a seat is taken. A walker never crosses the desk.
@export var access: Vector3 = Vector3.ZERO
## Leave empty to use the venue that contains this marker.
@export var venue: String = ""
## Residence rooms are divided by the staircase.
@export_enum("lounge", "girls", "boys") var storey: String = "lounge"
@export_multiline var line: String
@export var show_model: bool = true:
	set(value):
		show_model = value
		_refresh()

var _figure: Node3D


func _ready() -> void:
	_refresh()


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if _figure:
		_figure.queue_free()
		_figure = null
	if not show_model:
		return
	_figure = ArtPack.get_pack("hero_school").make("2_%d_0_autumn" % (get_index() % 2))
	_figure.scale = Vector3.ONE * 0.84
	add_child(_figure, false, Node.INTERNAL_MODE_BACK)
