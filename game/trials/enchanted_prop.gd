@tool
class_name EnchantedProp
extends Node3D

## The authored node is the fixed support. Animation only moves its Body.
enum Motion { BOOK, BELL, PLANET, MOON, WHEEL }
@export var motion: Motion
@export_range(0, 15, 1) var index: int
@export var radius: float = 0.75
@export var orbit: Vector2 = Vector2(5.36, 1.85)
@export var speed: float = 1.0
@export var color: Color = Color("ffcd76")
@export_range(0, 60, 0.025) var preview_time: float = 0.0:
	set(value):
		preview_time = value
		if is_node_ready() and Engine.is_editor_hint():
			motion_at(value, 0, null)

var impulse: float = 10.0
var caught: float = 0.0
@onready var body: Node3D = $Body


func _ready() -> void:
	motion_at(preview_time, 0, null)


func motion_at(seconds: float, delta: float, trial: ClockTrial) -> void:
	var time: float = seconds * speed
	impulse += delta
	var impact: float = exp(-impulse * 2.9)
	match motion:
		Motion.BOOK:
			var capture: bool = trial != null and trial.books.has(index)
			caught = move_toward(caught, 1.0 if capture else 0.0, delta * 2.75)
			_book(time, maxf(caught, impact * 0.42))
		Motion.BELL:
			_bell(time, impact)
		Motion.PLANET:
			var angle: float = 2.96 + TAU * index / 3 + 0.212 * time
			var turn: Basis = Basis(Vector3.BACK, School.number([-0.18, 0.098, 0.213][index]))
			var incline: float = PI * 0.5 - School.number([0.7, 0.643, 0.566][index])
			var plane: Basis = turn * Basis(Vector3.RIGHT, incline)
			body.position = plane * Vector3(cos(angle), sin(angle), 0) * orbit.x
			body.rotation = Vector3(
				0, 0.325 * time + 2.78 * index, 0.171 + 0.131 * sin(0.77 * time + index)
			)
			body.scale = Vector3.ONE * (1 + 0.165 * impact)
		Motion.MOON:
			var height: float = trial.height if trial else 0.1 + 0.043 * sin(time * 1.63)
			var level: int = mini(trial.level, 2) if trial else 0
			body.position.y = height * orbit.y
			body.rotation.y = time * 0.27
			var band: Node3D = $Ring
			band.position.y = ClockTrial.HEIGHTS[level] * orbit.y
			band.rotation.z = 0.09 * sin(time * 2.63)
			var aligned: bool = trial != null and trial.aligned()
			var bicolor: Node3D = $Aligned
			bicolor.transform = band.transform
			bicolor.visible = aligned
			band.visible = not aligned
		Motion.WHEEL:
			body.rotation.z = time


func _book(time: float, strength: float) -> void:
	var phase: float = TAU * index / 5
	var angle: float = phase + 0.33 * sin(time * 0.88 + phase) + time * 0.192
	var lift: float = 1.23 * sin(time * 1.24 + phase * 2) + 0.8 * strength
	body.position = Vector3(orbit.x * sin(angle), lift, orbit.y * cos(angle))
	body.rotation.z = 0.27 * sin(time * 2.2 + index) + strength * 3.1
	body.rotation.y = -body.position.x * 0.091
	body.scale = Vector3.ONE * maxf(0.01, 1 - strength * strength)
	body.visible = strength < 0.98
	var left: Node3D = $Body/Left
	var right: Node3D = $Body/Right
	right.rotation.y = 0.33 + 0.47 * sin(5.3 * time + index)
	left.rotation.y = -right.rotation.y


func _bell(time: float, impact: float) -> void:
	var sway: float = sin(time * 1.31 + index * 1.72) * 0.024
	body.rotation.z = sway + impact * 0.293 * sin(impulse * 12)
	body.rotation.x = impact * 0.14 * sin(impulse * 8.2)
	var clapper: Node3D = $Body/Bronze/Clapper
	clapper.rotation.z = -sway + impact * 0.392 * sin(impulse * 16 + 1.23)


func aim() -> Vector3:
	if motion == Motion.BELL:
		var casting: Node3D = $Body/Bronze
		return casting.global_position
	return body.global_position
