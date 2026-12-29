class_name LessonMarks
extends Node3D

## Everything a lesson shows in the air. The ring is the one of the race,
## so a pupil recognises it later above the castle.
var _hoop: Node3D
var _air: Glints


func _init() -> void:
	name = "Уроки ветра"
	_hoop = ArtPack.get_pack("lake").make("race")
	add_child(_hoop)
	_air = Glints.new()
	_air.setup(190, 1.51, 0.61, 0.13)
	add_child(_air)
	clear()


func clear() -> void:
	_hoop.hide()
	_air.begin()
	_air.end()


func lesson(stage: Stage, course: FlightLesson, rider: Vector3, wind: Vector3) -> void:
	clear()
	var goal: Vector3 = course.target()
	_air.begin()
	if goal.is_finite():
		var radius: float = course.radius()
		if course.step().goal == FlightLesson.Goal.LAND:
			_circle(goal + Vector3.UP * 0.2, Basis.from_euler(Vector3(PI / 2, 0, 0)), radius, stage.time)
		else:
			_hoop.show()
			_hoop.position = goal
			_hoop.basis = stage.camera.basis * Basis(Vector3.BACK, stage.time * 0.53)
			_hoop.scale = Vector3.ONE * (radius / 4.38)
			_circle(goal, stage.camera.basis, radius, stage.time)
		if course.step().goal == FlightLesson.Goal.LIFT:
			_column(goal, radius, stage.time)
	if absf(wind.x) + absf(wind.z) > 0.1:
		_stream(rider, wind, stage.time)
	_air.end()


## A red ring warns about the next shot at the pupil's own goals.
func danger(stage: Stage, goal: Vector3) -> void:
	clear()
	if not goal.is_finite():
		return
	_air.begin()
	for i: int in range(28):
		var angle: float = TAU * i / 28 + stage.time
		var edge: Vector3 = stage.camera.basis * Vector3(cos(angle), sin(angle), 0) * 2.5
		_air.put(goal + edge, 0.95, Color("ff2412"))
	_air.end()


func _circle(at: Vector3, facing: Basis, radius: float, time: float) -> void:
	for i: int in range(32):
		var angle: float = TAU * i / 32 + time * 0.53
		_air.put(
			at + facing * Vector3(cos(angle), sin(angle), 0) * radius,
			0.82 if i % 2 else 1.21,
			Color("ffb735")
		)


func _column(goal: Vector3, radius: float, time: float) -> void:
	for i: int in range(90):
		var rise: float = fposmod(i / 90.0 + time * 0.31, 1.0)
		var angle: float = i * 2.39 + time * 0.8
		var edge: Vector3 = Vector3(cos(angle), 0, sin(angle)) * radius * (0.35 + 0.6 * (i % 3) / 2.0)
		var at: Vector3 = Vector3(goal.x, goal.y * rise, goal.z) + edge
		_air.put(at, 0.62 * sin(PI * rise), Color("a4f4ff"))


func _stream(rider: Vector3, wind: Vector3, time: float) -> void:
	var along: Vector3 = wind.normalized()
	var across: Vector3 = along.cross(Vector3.UP)
	for i: int in range(80):
		var shift: float = fposmod(i * 0.618 + time * 0.55, 1.0)
		var side: Vector3 = across * (sin(i * 4.31) * 11) + Vector3.UP * (sin(i * 2.17) * 4 + 1)
		_air.put(
			rider + side + along * (shift - 0.5) * 20, 0.5 * sin(PI * shift), Color("c9efff")
		)
