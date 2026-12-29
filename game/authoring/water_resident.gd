@tool
class_name WaterResident
extends Path3D

## A closed local route for a swimmer, or the seat of a stationary visitor.
## The editable text travels with the model and its interaction radius.
@export_enum("Лира", "Янтарка", "Коралла", "Нерей", "Риф", "Бриз") var role: int = 0:
	set(value):
		role = value
		if is_inside_tree():
			_build()
@export var silent: bool = false
@export var call_name: String
@export var place: String
@export_multiline var greeting: String
@export var question: String
@export_multiline var answer: String
@export_range(0.0, 8.0, 0.05) var speed: float = 1.5
@export_range(0.1, 10.0, 0.05) var reach: float = 3.35
@export_range(0.1, 10.0, 0.05) var clearance: float = 0.46
@export_range(0, 1, 0.01) var preview_distance: float = 0:
	set(value):
		preview_distance = value
		if Engine.is_editor_hint():
			_preview()

var figure: TideFigure
var distance: float = 0
var visiting: bool = false
var age: float = 0
var talking: bool = false


func _ready() -> void:
	_build()
	if Engine.is_editor_hint():
		curve_changed.connect(_preview)


func _build() -> void:
	if figure:
		figure.model.hide()
		figure.model.queue_free()
	figure = TideFigure.new(role)
	figure.pace = 1.0 if role < 3 else 0.0
	add_child(figure.model)
	_preview()


func _preview() -> void:
	if not figure:
		return
	if curve and curve.point_count > 1:
		distance = preview_distance * curve.get_baked_length()
		var pos: Vector3 = curve.sample_baked(distance, true)
		var other: Vector3 = curve.sample_baked(
			fposmod(distance + 0.11, curve.get_baked_length()), true
		)
		figure.model.position = pos
		figure.model.rotation.y = atan2(pos.x - other.x, pos.z - other.z)
	elif role == 3:
		figure.model.rotation.y = PI
	figure.animate(8 * preview_distance, 0.0, false)


func position_now() -> Vector3:
	return figure.model.global_position


func aim() -> Vector3:
	return position_now() + Vector3.UP * (1.0 if role == 3 else 0.91)


## The bearing from which a portrait shows this face.
func portrait_yaw() -> float:
	if role <= 3:
		return figure.model.global_rotation.y
	return global_rotation.y + PI + (0.4 if role == 4 else -0.4)


func badge_height() -> float:
	return 2.08 if role == 3 else 1.83


func portrait_scale() -> float:
	return 1.16 if role == 3 else 1.12


func advance(delta: float, t: float, visitor: Vector3, gate: float) -> void:
	var near: Vector3 = position_now() - visitor
	var gap: float = Vector2(near.x, near.z).length()
	figure.model.visible = gap < 47
	if role < 3 and curve and curve.point_count > 1:
		_swim(delta, visitor, gap)
	if figure.model.visible:
		figure.animate(t, delta, talking, gate)


func _swim(delta: float, visitor: Vector3, gap: float) -> void:
	if silent:
		figure.pace = 0.69
		figure.wave = lerpf(figure.wave, 1 if gap < reach else 0, 1.0 - exp(-delta * 5))
		var length: float = curve.get_baked_length()
		distance = fposmod(distance + speed * delta, length)
		figure.model.position = curve.sample_baked(distance, true)
		var heading: Vector3 = (
			figure.model.position - curve.sample_baked(fposmod(distance + 0.18, length), true)
		)
		figure.model.rotation.y = lerp_angle(
			figure.model.rotation.y, atan2(heading.x, heading.z), 1 - exp(-delta * 8)
		)
		figure.bank = 0.11 if role == 1 else -0.11
		return
	visiting = talking or gap < reach + (0.77 if visiting else 0.0)
	age = age + delta if visiting else 0.0
	var greet: bool = visiting and age < 1.8
	figure.wave = lerpf(figure.wave, 1 if greet else 0, 1 - exp(-delta * 6))
	var cruise: float = 0 if visiting else smoothstep(reach - 0.25, reach + 1.15, gap)
	figure.pace = lerpf(figure.pace, cruise, 1 - exp(-delta * 5))
	var extent: float = maxf(0.01, curve.get_baked_length())
	if not visiting:
		distance = fposmod(distance + speed * figure.pace * delta, extent)
		figure.model.position = curve.sample_baked(distance, true)
	var ahead: Vector3 = (
		to_local(visitor)
		if visiting
		else curve.sample_baked(fposmod(distance + 0.28, extent), true)
	)
	var diff: Vector3 = figure.model.position - ahead
	var angle: float = atan2(diff.x, diff.z)
	var turn: float = angle_difference(figure.model.rotation.y, angle)
	figure.model.rotation.y += turn * (1 - exp(-delta * 7))
	figure.bank = lerpf(
		figure.bank, 0.0 if visiting else clampf(turn, -0.24, 0.24), 1 - exp(-delta * 5)
	)
