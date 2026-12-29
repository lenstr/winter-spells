class_name FlightLesson
extends RefCounted

## Rules of a practical wind lesson without any scene nodes. AirSchool
## feeds it the real position of the pupil on every tick. A step never
## fails: an early landing or a missed ring only asks for another try.
enum Goal { GREET, LAUNCH, BAND, GATE, LIFT, DRIFT, DASH, LAND, WALK, SUMMON }

const HOLD: float = 1.2
const BOW: float = 1.3
const DASH_SPEED: float = 16.5
const STEPS_AWAY: float = 10.0


class Sample:
	var at: Vector3
	var altitude: float = 0
	var speed: float = 0
	## The mount of this lesson is in the air and is not landing.
	var flying: bool = false
	## The pupil stands on the ground, not on some other mount.
	var walking: bool = false


class Step:
	var goal: Goal
	var title: String
	var text: String
	var marks: Array[int] = []
	## Altitude band, or the lowest altitude of a takeoff.
	var band: Vector2 = Vector2.ZERO
	## Air current of this step in the frame of the course.
	var breeze: Vector3 = Vector3.ZERO

	func _init(kind: Goal, heading: String, advice: String, points: Array[int] = []) -> void:
		goal = kind
		title = heading
		text = advice
		marks = points

	func within(low: float, high: float = INF) -> Step:
		band = Vector2(low, high)
		return self

	func wind(current: Vector3) -> Step:
		breeze = current
		return self

	func airborne() -> bool:
		return goal in [Goal.BAND, Goal.GATE, Goal.LIFT, Goal.DRIFT, Goal.DASH, Goal.LAND]


var id: String
var steps: Array[Step] = []
var marks: PackedVector3Array = []
var radii: PackedFloat32Array = []
var index: int = 0
## Rings already passed within the current step.
var gate: int = 0
var held: float = 0
var note: String = ""
var _landed: Vector3 = Vector3.INF
var _flew: bool = false


func _init(course: String) -> void:
	id = course
	if course == "griffin":
		_griffin()
	else:
		_broom()


func _broom() -> void:
	steps = [
		(
			Step
			. new(
				Goal.LAUNCH,
				"Взлёт",
				"Профессор Вихрь выдаёт учебную метлу. Сядь на неё и оттолкнись. Кнопка — {use}."
			)
			. within(3)
		),
		(
			Step
			. new(
				Goal.BAND,
				"Набор высоты",
				"Удерживай {jump}, поднимись до 11 метров и задержись там.",
			)
			. within(10, 14)
		),
		(
			Step
			. new(
				Goal.BAND,
				"Плавный спуск",
				"Удерживай {cast}. Опустись до 4 метров и не касайся травы.",
			)
			. within(2.4, 5.5)
		),
		Step.new(
			Goal.GATE,
			"Змейка",
			"Пролети три золотых кольца. Начинай поворот заранее, высоту меняй на ходу.",
			[0, 1, 2]
		),
		(
			Step
			. new(
				Goal.LIFT,
				"Восходящий поток",
				"Встань в столб тёплого воздуха и отпусти кнопки. Ветер сам поднимет тебя к кольцу.",
				[3]
			)
			. wind(Vector3(0, 6, 0))
		),
		(
			Step
			. new(
				Goal.DRIFT,
				"Боковой ветер",
				"Ветер сносит вбок. Поверни метлу немного против него и пройди два кольца.",
				[4, 5]
			)
			. wind(Vector3(0, 0, -4))
		),
		Step.new(
			Goal.DASH,
			"Разгон",
			"Пройди кольцо на полной скорости. Лети вперёд и удерживай {sprint}.",
			[6]
		),
		Step.new(
			Goal.LAND, "Посадка", "Зависни над светящимся кругом и приземлись. Кнопка — {use}.", [7]
		),
		Step.new(
			Goal.WALK, "Отойди в сторону", "Метла запомнила тебя. Отойди от места посадки на 10 шагов."
		),
		(
			Step
			. new(
				Goal.SUMMON,
				"Призыв метлы",
				"Теперь позови метлу сам. Призыв — {broom}. Она прилетит и поднимет тебя."
			)
			. within(3)
		)
	]


func _griffin() -> void:
	steps = [
		Step.new(
			Goal.GREET,
			"Знакомство",
			"Грифон доверяет вежливым. Подойди ближе, поклонись и не шевелись. Кнопка — {use}."
		),
		(
			Step
			. new(Goal.LAUNCH, "В седле", "Он склонил голову. Садись в седло и взлетай. Кнопка — {use}.")
			. within(8)
		),
		(
			Step
			. new(
				Goal.BAND,
				"Сильные крылья",
				"Удерживай {jump}. Поднимись выше 24 метров и дай крыльям расправиться."
			)
			. within(24)
		),
		Step.new(
			Goal.GATE,
			"Широкие виражи",
			"Грифон поворачивает шире метлы. Пройди три кольца у башен, ветер понесёт вверх.",
			[0, 1, 2]
		),
		Step.new(
			Goal.LAND, "Возвращение на землю", "Подлети к открытой поляне и приземлись. Кнопка — {use}."
		),
		Step.new(Goal.WALK, "Дай ему отдохнуть", "Отойди от грифона на 10 шагов."),
		(
			Step
			. new(
				Goal.SUMMON,
				"Призыв грифона",
				"Он узнает тебя издалека. Призыв — {griffin}. Позови его и взлети."
			)
			. within(8)
		)
	]


func finished() -> bool:
	return index >= steps.size()


func step() -> Step:
	return null if finished() else steps[index]


func broom() -> bool:
	return id != "griffin"


## The next ring, current or landing circle. Infinite when a step has none.
func target() -> Vector3:
	var current: Step = step()
	if not current or gate >= current.marks.size():
		return Vector3.INF
	return marks[current.marks[gate]]


func radius() -> float:
	var current: Step = step()
	return radii[current.marks[gate]] if target().is_finite() else 0.0


## Part of the current step that is already done, for the progress bar.
func share() -> float:
	var current: Step = step()
	if not current:
		return 1.0
	match current.goal:
		Goal.GREET:
			return held / BOW
		Goal.BAND:
			return held / HOLD
		Goal.WALK:
			return held / STEPS_AWAY
	return gate / maxf(1, current.marks.size())


## A mounted step after an unplanned landing. The pupil only needs a new
## takeoff, the completed steps and rings stay completed.
func grounded(sample: Sample) -> bool:
	var current: Step = step()
	return (
		current != null
		and sample.walking
		and (current.airborne() or current.goal == Goal.LAUNCH)
	)


func bow() -> void:
	if step() and step().goal == Goal.GREET and held <= 0:
		held = 0.001
		note = ""


func _pass() -> bool:
	index += 1
	gate = 0
	held = 0
	note = ""
	return true


## Returns true whenever a whole step has just been completed.
func advance(delta: float, sample: Sample) -> bool:
	var current: Step = step()
	if not current:
		return false
	var touched: bool = _flew and sample.walking
	if touched:
		_landed = sample.at
	_flew = sample.flying or (_flew and not sample.walking)
	match current.goal:
		Goal.GREET:
			if held > 0:
				if sample.speed > 0.4:
					held = 0
					note = "Он насторожился. Поклонись ещё раз и постой спокойно."
				else:
					held += delta
					if held >= BOW:
						return _pass()
		Goal.LAUNCH, Goal.SUMMON:
			if sample.flying and sample.altitude >= current.band.x:
				return _pass()
		Goal.BAND:
			if sample.flying and _within(current.band, sample.altitude):
				held += delta
				if held >= HOLD:
					return _pass()
			else:
				held = maxf(0, held - delta * 2)
		Goal.GATE, Goal.LIFT, Goal.DRIFT, Goal.DASH:
			return sample.flying and _cross(current, sample)
		Goal.LAND:
			if touched:
				if current.marks.is_empty() or _flat(sample.at, target()) <= radius():
					return _pass()
				note = "Мимо круга. Взлети снова и зависни точно над ним."
		Goal.WALK:
			held = minf(STEPS_AWAY, _flat(sample.at, _landed)) if sample.walking else 0.0
			if held >= STEPS_AWAY:
				return _pass()
	return false


static func _within(band: Vector2, altitude: float) -> bool:
	return altitude >= band.x and altitude <= band.y


static func _flat(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


func _cross(current: Step, sample: Sample) -> bool:
	if (sample.at + Vector3.UP).distance_to(target()) > radius():
		return false
	if current.goal == Goal.DASH and sample.speed < DASH_SPEED:
		note = "Слишком медленно. Развернись и возьми разбег."
		return false
	gate += 1
	note = ""
	return gate >= current.marks.size() and _pass()


## Wind around the pupil in metres per second, in the frame of the course.
func breeze(sample: Sample) -> Vector3:
	var current: Step = step()
	if not current or not sample.flying or current.breeze.is_zero_approx():
		return Vector3.ZERO
	if current.goal == Goal.LIFT:
		var gap: float = _flat(sample.at, target())
		return current.breeze * (1 - smoothstep(radius(), radius() + 2.0, gap))
	return current.breeze
