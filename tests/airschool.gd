extends SceneTree

## Rules of the practical lessons without a rendered school.
var failures: int = 0
var goals: Array[Vector3] = []
var lineup: Array[Transform3D] = []


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	var pitch: BroomStadium = preload("res://game/places/pitch.tscn").instantiate()
	for child: Node in pitch.get_node("Goals").get_children():
		var ring: PitchHoop = child as PitchHoop
		goals.append(ring.transform * (ring.get_node("Center") as Marker3D).position)
	lineup = CupStart.lineup(pitch)
	_marks(pitch)
	for fps: int in [20, 60, 120]:
		_broom(pitch, fps)
		_griffin(fps)
		_team(fps)
	pitch.free()
	_landing()
	_mistakes()
	print("Practical lessons, wind, summon and team drill, failures ", failures)
	quit(1 if failures else 0)


func _marks(pitch: BroomStadium) -> void:
	var marks: Array[WindMark] = WindMark.course(pitch)
	_expect(marks.size() == 8, "authored course")
	for mark: WindMark in marks:
		var edge: Vector2 = Vector2(mark.position.x, mark.position.z) / pitch.field_radius
		_expect(edge.length() < 0.85, "mark inside the field " + mark.name)
		_expect(mark.position.y < 17, "mark below the ceiling " + mark.name)
	marks[1].order = 0
	_expect(WindMark.course(pitch).is_empty(), "reject a repeated number")
	marks[1].order = 1


func _course(pitch: BroomStadium, id: String) -> FlightLesson:
	var lesson: FlightLesson = FlightLesson.new(id)
	if pitch:
		for mark: WindMark in WindMark.course(pitch):
			lesson.marks.append(mark.position)
			lesson.radii.append(mark.radius)
	else:
		for at: Vector3 in [Vector3(0, 27, 0), Vector3(0, 38, -20), Vector3(0, 48, -40)]:
			lesson.marks.append(at)
			lesson.radii.append(4.4)
	return lesson


func _sample(at: Vector3, flying: bool, speed: float = 0) -> FlightLesson.Sample:
	var sample: FlightLesson.Sample = FlightLesson.Sample.new()
	sample.at = at
	sample.altitude = at.y
	sample.speed = speed
	sample.flying = flying
	sample.walking = not flying
	return sample


func _hold(lesson: FlightLesson, sample: FlightLesson.Sample, seconds: float, fps: int) -> void:
	for i: int in range(ceili(seconds * fps)):
		if lesson.advance(1.0 / fps, sample):
			return


func _broom(pitch: BroomStadium, fps: int) -> void:
	var lesson: FlightLesson = _course(pitch, "broom")
	_hold(lesson, _sample(Vector3.ZERO, false), 1, fps)
	_expect(lesson.index == 0, "wait on the ground")
	_hold(lesson, _sample(Vector3(0, 4, 0), true), 1, fps)
	_hold(lesson, _sample(Vector3(0, 18, 0), true), 3, fps)
	_expect(lesson.index == 1, "too high for the first band")
	_hold(lesson, _sample(Vector3(0, 11, 0), true), 1.4, fps)
	_hold(lesson, _sample(Vector3(0, 4, 0), true), 1.4, fps)
	_expect(lesson.step().goal == FlightLesson.Goal.GATE, "climb and descent %d" % fps)
	var guard: int = 0
	while lesson.step().goal != FlightLesson.Goal.LAND and guard < 20:
		guard += 1
		var at: Vector3 = lesson.target() - Vector3.UP
		if lesson.step().goal == FlightLesson.Goal.LIFT:
			var below: Vector3 = Vector3(at.x, 5, at.z)
			_expect(lesson.breeze(_sample(below, true)).y > 5, "column lifts the broom")
			_expect(lesson.breeze(_sample(Vector3(-20, 5, 0), true)).is_zero_approx(), "calm air")
		if lesson.step().goal == FlightLesson.Goal.DRIFT:
			_expect(lesson.breeze(_sample(at, true)).length() > 3, "side wind")
		if lesson.step().goal == FlightLesson.Goal.DASH:
			lesson.advance(0.02, _sample(at, true, 12))
			_expect(lesson.note.contains("медленно"), "ask for speed")
		lesson.advance(0.02, _sample(at, true, 20))
	_expect(lesson.step().goal == FlightLesson.Goal.LAND, "rings %d" % fps)
	lesson.advance(0.02, _sample(Vector3(25, 6, 0), true))
	lesson.advance(0.02, _sample(Vector3(25, 0, 0), false))
	_expect(lesson.step().goal == FlightLesson.Goal.LAND and lesson.note, "outside the circle")
	_expect(lesson.grounded(_sample(Vector3(25, 0, 0), false)), "take off again")
	lesson.advance(0.02, _sample(Vector3(1, 6, 0), true))
	lesson.advance(0.02, _sample(Vector3(1, 0, 0), false))
	_expect(lesson.step().goal == FlightLesson.Goal.WALK, "landed in the circle")
	lesson.advance(0.02, _sample(Vector3(8, 0, 0), false))
	_expect(lesson.share() > 0.6 and lesson.share() < 0.8, "walk away")
	lesson.advance(0.02, _sample(Vector3(12, 0, 0), false))
	_expect(lesson.step().goal == FlightLesson.Goal.SUMMON, "ready to call")
	_hold(lesson, _sample(Vector3(12, 0, 0), false), 2, fps)
	_expect(not lesson.finished(), "the call itself is required")
	lesson.advance(0.02, _sample(Vector3(12, 5, 0), true))
	_expect(lesson.finished() and not lesson.target().is_finite(), "broom learnt")
	_expect(not lesson.advance(1, _sample(Vector3.ZERO, false)), "no second reward")


func _griffin(fps: int) -> void:
	var lesson: FlightLesson = _course(null, "griffin")
	_hold(lesson, _sample(Vector3.ZERO, false), 3, fps)
	_expect(lesson.index == 0, "greet first")
	lesson.bow()
	lesson.advance(0.3, _sample(Vector3.ZERO, false, 2))
	_expect(lesson.held == 0 and lesson.note, "stand still")
	lesson.bow()
	_hold(lesson, _sample(Vector3.ZERO, false), 2, fps)
	_expect(lesson.step().goal == FlightLesson.Goal.LAUNCH, "bow %d" % fps)
	lesson.advance(0.02, _sample(Vector3(0, 9, 0), true))
	_hold(lesson, _sample(Vector3(0, 30, 0), true), 2, fps)
	for i: int in range(3):
		lesson.advance(0.02, _sample(lesson.target() - Vector3.UP, true))
	_expect(lesson.step().goal == FlightLesson.Goal.LAND, "three wide turns")
	lesson.advance(0.02, _sample(Vector3(50, 0, 9), false))
	_expect(lesson.step().goal == FlightLesson.Goal.WALK, "land on any clearing")
	lesson.advance(0.02, _sample(Vector3(61, 0, 9), false))
	lesson.advance(0.02, _sample(Vector3(61, 9, 9), true))
	_expect(lesson.finished(), "griffin learnt")


func _landing() -> void:
	var lesson: FlightLesson = _course(null, "griffin")
	lesson.index = 3
	lesson.advance(0.02, _sample(lesson.target() - Vector3.UP, true))
	lesson.advance(0.02, _sample(Vector3.ZERO, false))
	_expect(lesson.grounded(_sample(Vector3.ZERO, false)), "early landing")
	_expect(lesson.index == 3 and lesson.gate == 1, "keep passed rings")


func _drill() -> TeamDrill:
	return TeamDrill.new(goals, lineup, ["wing", "star"])


## A simple pupil who follows the arrow and presses the offered button.
func _play(drill: TeamDrill, fps: int, seconds: float) -> void:
	var at: Vector3 = Vector3(-20, 5, 0)
	for i: int in range(ceili(seconds * fps)):
		if drill.complete():
			return
		var goal: Vector3 = drill.target() - Vector3.UP
		if drill.part == TeamDrill.Part.SHOOT:
			goal = goals[3] - Vector3.UP + Vector3.LEFT * 8
		at = at.move_toward(goal, 13.0 / fps)
		drill.pilot(at, -PI / 2)
		var label: String = drill.action_label(drill.seat())
		var clear: bool = drill.riders[13].position.z > 3
		if label and (drill.part != TeamDrill.Part.SHOOT or (clear and at.x > 8)):
			drill.action(drill.seat())
		drill.advance(1.0 / fps)


func _team(fps: int) -> void:
	var drill: TeamDrill = _drill()
	_expect(not drill.riders[drill.seat()].visible, "one pupil per place")
	_play(drill, fps, 150)
	_expect(drill.complete(), "all roles at %d, stopped at %d" % [fps, drill.part])
	_expect(not drill.finished() and drill.players == [-1, -1], "not a cup match")
	print("Team drill at ", fps, " FPS took ", snappedf(drill.elapsed, 0.1), " s")


func _mistakes() -> void:
	var drill: TeamDrill = _drill()
	while drill.part < TeamDrill.Part.GUARD:
		drill._success()
	for i: int in range(600):
		drill.pilot(Vector3(20, 6, 0), 0)
		drill.advance(1.0 / 60)
	_expect(drill.danger < 0 and drill.done == 0, "no shot while the keeper is away")
	for i: int in range(330):
		drill.pilot(goals[1] + Vector3(4, -5, 0), 0)
		drill.advance(1.0 / 60)
	_expect(drill.done == 0 and drill.part == TeamDrill.Part.GUARD, "a goal does not count")
	while drill.part < TeamDrill.Part.SHIELD:
		drill._success()
	for i: int in range(600):
		drill.pilot(Vector3(-30, 1, 0), 0)
		drill.advance(1.0 / 60)
	_expect(drill.riders[TeamDrill.WARD].hits > 0 and drill.note, "unprotected teammate is hit")
	_expect(drill.part == TeamDrill.Part.SHIELD, "try the defence again")
