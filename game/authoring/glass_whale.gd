@tool
class_name GlassWhale
extends Node3D

## The origin is the centre of the circle. The whale drifts in its sleep
## and wakes for good once every singing shell has been found.
@export_range(0.5, 12.0, 0.05) var orbit: float = 2.95
@export_range(0.0, 1.0, 0.01) var preview_awake: float = 0.0
@export_range(0.0, 60.0, 0.05) var preview_time: float = 0.0:
	set(value):
		preview_time = value
		if is_inside_tree() and Engine.is_editor_hint():
			awake = preview_awake
			_pose(value)
var awake: float = 0.0
var angle: float = 1.1
var _swell: float = 0.0

@onready var body: Node3D = get_node("Тело") as Node3D
@onready var tail: Node3D = get_node("Тело/Хвост") as Node3D
@onready var right: Node3D = get_node("Тело/Правый плавник") as Node3D
@onready var left: Node3D = get_node("Тело/Левый плавник") as Node3D
@onready var glow: OmniLight3D = get_node("Сияние") as OmniLight3D


func _ready() -> void:
	awake = preview_awake if Engine.is_editor_hint() else 0.0
	_pose(preview_time)


func animate(delta: float, seconds: float, roused: bool) -> void:
	awake = move_toward(awake, 1.0 if roused else 0.0, delta * 0.45)
	angle = fposmod(angle + delta * lerpf(0.045, 0.62, smoothstep(0, 1, awake)), TAU)
	_swell += delta * lerpf(0.9, 2.7, awake)
	_pose(seconds)


func _pose(seconds: float) -> void:
	var lively: float = smoothstep(0, 1, awake)
	var rise: float = lerpf(0.1, 0.62, lively) * sin(angle * 2.0 + seconds * 0.3)
	body.position = Vector3(orbit * sin(angle), rise, orbit * cos(angle))
	# The nose points along local -Z, and the angle grows to the left.
	body.rotation = Vector3(
		lively * 0.17 * cos(angle * 2.0 + seconds * 0.3),
		angle - PI / 2,
		lerpf(0.03, 0.2, lively) + 0.03 * sin(_swell)
	)
	var beat: float = lerpf(0.09, 0.34, lively)
	tail.rotation.x = beat * sin(_swell * 1.3)
	right.rotation.z = -0.24 + beat * sin(_swell)
	left.rotation = Vector3(0, PI, -0.24 + beat * sin(_swell))
	glow.position = body.position
	glow.light_energy = lerpf(0.4, 2.7 + 0.3 * sin(seconds * 2.1), lively)
