@tool
class_name CameraCue
extends Node3D

## One shot of a performance. The four markers define the move of the camera
## and of the point it looks at. Dialogue belongs to the shot it is read over.
enum Beat { ENTRANCE, BOAST, REIGN, PEARL, SHOCK, ORDER, ARREST, ESCORT, REVEAL }

@export var beat: Beat = Beat.ENTRANCE
@export_range(0.2, 20, 0.05) var seconds: float = 3
@export_range(18, 90, 0.5) var field: float = 48
@export_range(18, 90, 0.5) var field_end: float = 48
## Horizontal half width in metres kept in a narrow window at the subject.
@export_range(0.1, 8, 0.05) var half_width: float = 1.1
## Moves the point of view in portrait, where two figures do not fit side by side.
@export var narrow_shift: Vector3 = Vector3.ZERO
@export_range(0, 1, 0.01) var softness: float = 0
@export_group("Реплика")
@export var speaker: String
@export_multiline var line: String
## Used when a boy is selected. Leave empty to share the first text.
@export_multiline var line_boy: String
@export var speech: AudioStream
@export var speech_boy: AudioStream
@export_range(0, 10, 0.05) var line_delay: float = 0.1
## Zero keeps the text to the end of the shot.
@export_range(0, 12, 0.05) var line_seconds: float = 0
@export_group("Предпросмотр")
@export_range(0, 1, 0.01) var preview: float = 0:
	set(value):
		preview = value
		_show()

var _lens: Camera3D

@onready var eye: Marker3D = $"Камера"
@onready var eye_end: Marker3D = $"Камера в конце"
@onready var look: Marker3D = $"Взгляд"
@onready var look_end: Marker3D = $"Взгляд в конце"


func _ready() -> void:
	set_process(Engine.is_editor_hint())
	if Engine.is_editor_hint():
		_lens = Camera3D.new()
		add_child(_lens, false, Node.INTERNAL_MODE_BACK)
		_show()


func _process(_delta: float) -> void:
	_show()


func _show() -> void:
	if not _lens or not is_instance_valid(eye):
		return
	_lens.global_transform = pose(preview)
	_lens.fov = angle(preview, 16.0 / 9)


func text(boy: bool) -> String:
	return line_boy if boy and not line_boy.is_empty() else line


func recording(boy: bool) -> AudioStream:
	return speech_boy if boy and speech_boy else speech


func ease_at(progress: float) -> float:
	return smoothstep(0, 1, progress)


func pose(progress: float, aspect: float = 16.0 / 9) -> Transform3D:
	var along: float = ease_at(progress)
	var from: Vector3 = eye.global_position.lerp(eye_end.global_position, along)
	return Transform3D(Basis.IDENTITY, from).looking_at(subject(progress, aspect))


func subject(progress: float, aspect: float) -> Vector3:
	var to: Vector3 = look.global_position.lerp(look_end.global_position, ease_at(progress))
	return to + global_basis * narrow_shift * (1 - smoothstep(0.62, 1.2, aspect))


func reach(progress: float, aspect: float = 16.0 / 9) -> float:
	return pose(progress, aspect).origin.distance_to(subject(progress, aspect))


## Portrait screens and half of a split window keep the subject whole.
func angle(progress: float, aspect: float) -> float:
	var base: float = lerpf(field, field_end, ease_at(progress))
	var needed: float = rad_to_deg(
		2 * atan(half_width / maxf(0.2, reach(progress, aspect)) / aspect)
	)
	return clampf(maxf(base, needed), 18, 92)
