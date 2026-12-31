class_name AirSchool
extends RefCounted

## Practical lessons of Professor Vikhr. The rules live in FlightLesson and
## TeamDrill. This class lends the mount, moves the air and keeps the skills.
const COURSES: Array[String] = ["broom", "griffin", "team"]
const TITLES: Dictionary[String, String] = {
	"broom": "Учебная метла", "griffin": "Полёт на грифоне", "team": "Тренировка команды"
}
const ICONS: Dictionary[String, String] = {"broom": "broom", "griffin": "wing", "team": "crest"}
const NOTES: Dictionary[String, String] = {
	"broom": "Взлёт, ветер, посадка и призыв", "griffin": "Знакомство, виражи и призыв", "team": "Правила, пас и защита своих"
}
const BRIEFS: Dictionary[String, String] = {
	"broom":
	"На поле тебя ждёт учебная метла. Сначала взлетим, потом поймаем восходящий поток, справимся с боковым ветром и научимся звать метлу к себе. Торопиться некуда, каждое упражнение можно пробовать сколько угодно.",
	"griffin":
	"Грифон не метла. С ним знакомятся, а не садятся верхом без спроса. Поклонись, пройди виражи у башен и научись звать его издалека.",
	"team":
	"В команде семь игроков. Охотники забивают квоффл в кольца, гол стоит 10 очков. Вратарь закрывает кольца, загонщики защищают своих от бладжеров. Ловец ловит снитч, это 150 очков и конец матча. Попробуй каждую роль."
}
const DONE: Dictionary[String, String] = {
	"broom":
	"Метла слушается тебя. Призывай её на открытом месте. Дальше можно познакомиться с грифоном или пройти тренировку команды.",
	"griffin":
	"Теперь он прилетит на твой зов. В небе можно начать гонку «Выше шпилей» или отправиться в города долины.",
	"team":
	"Ты умеешь отдавать пас, забивать и защищать своих. Теперь можно играть в Кубке факультетов. Матчи отмечены в календаре."
}
## Commands that leave the lesson for another part of the school.
const AWAY: Array[String] = [
	"to",
	"school",
	"residence",
	"town",
	"walk",
	"fly",
	"stars",
	"trial",
	"ice",
	"sort",
	"glade",
	"person",
	"travel_day",
	"air_race",
	"finale",
	"cup-watch",
	"chime-guide",
	"friend-guide",
	"calendar",
	"map",
	"schedule"
]
const WIND_CLASS: int = 3

var course: FlightLesson
var drill: TeamDrill
var active: bool:
	get:
		return course != null or drill != null
var _stage: Stage
var _marks: Array[WindMark] = []
var _show: LessonMarks
var _finished: String = ""


func _init(world: Stage) -> void:
	_stage = world
	if world.cup.stadium:
		_marks = WindMark.course(world.cup.stadium)


func id() -> String:
	return "team" if drill else course.id if course else ""


func unlocked(lesson: String) -> bool:
	return lesson == "broom" or _stage.save.knows("broom")


## True when the summon button has to work: the skill is known, or the
## current step of a lesson practises exactly this summon.
func can_summon(mount: String) -> bool:
	if _stage.save.knows(mount):
		return true
	if mount == "broom" and ThicketQuest.can_fly(_stage.save) and not active:
		return true
	return (
		course != null
		and course.id == mount
		and course.step() != null
		and course.step().goal == FlightLesson.Goal.SUMMON
	)


## The first lesson that is still ahead. Empty after the whole course.
func next() -> String:
	for lesson: String in COURSES:
		if not _stage.save.knows(lesson):
			return lesson
	return ""


func _near(lesson: String) -> bool:
	var walker: Traveller = _stage.traveller
	if (
		_stage.flight.active
		or _stage.cup.stands.seated
		or _stage.rail.away()
		or _stage.depths.active
		or walker.air_time > 0
	):
		return false
	if lesson == "griffin":
		return (
			_stage.flight.mount.griffin.visible
			and walker.hero.position.distance_to(_stage.flight.mount.griffin.position) < 6.5
		)
	return walker.paths.on_field(walker.point)


## The lesson that can be started right here by the action button.
func nearby() -> String:
	if active:
		return ""
	if _near("broom"):
		for lesson: String in ["broom", "team"]:
			if not _stage.save.knows(lesson):
				return lesson
	elif not _stage.save.knows("griffin") and _near("griffin"):
		return "griffin"
	return ""


func hint() -> String:
	if active:
		return action_label()
	match nearby():
		"broom":
			return "Урок ветра · Метла"
		"team":
			return "Тренировка команды"
		"griffin":
			return "Познакомиться · " + _stage.flight.mount.mount_name
	return ""


func schedule(menu: SchoolMenu) -> void:
	var lesson: String = next()
	var note: String = "Все уроки пройдены, можно повторить"
	if lesson:
		note = "Дальше · " + TITLES[lesson]
	menu.add("wind", "Уроки ветра · В воздухе", "wind", note, false, lesson.is_empty())


## Catalogue of the practical lessons, also the way to repeat them.
func open(player: PlayerScreen) -> void:
	_stage.traveller.cancel()
	player.controls.clear()
	var lesson: String = next()
	player.menu.open(
		"wind",
		"Уроки ветра",
		"Профессор Вихрь",
		"Метла, грифон, команда. Каждый урок проходит в воздухе, и его можно повторить."
	)
	for index: int in range(COURSES.size()):
		var item: String = COURSES[index]
		var note: String = NOTES[item] if unlocked(item) else "Сначала освой учебную метлу"
		player.menu.add(
			"wind/" + item,
			TITLES[item],
			ICONS[item],
			note,
			item == lesson,
			_stage.save.knows(item)
		)
	player.menu.add("close", "Закрыть", "right")
	if lesson:
		player.menu.reset_focus("wind/" + lesson)


## In the Tower of Winds the letter puzzle is the theory of the same class.
func invite(player: PlayerScreen) -> void:
	open(player)
	player.menu.add("wind-letter", "Письмо на ветру", "letter", "Загадка здесь, в классе")


func brief(player: PlayerScreen, lesson: String) -> void:
	if lesson not in COURSES:
		open(player)
		return
	if not unlocked(lesson):
		brief(player, "broom")
		player.ui.toast("Сначала освой учебную метлу")
		return
	_stage.traveller.cancel()
	player.controls.clear()
	player.menu.open("wind-brief", TITLES[lesson], "Профессор Вихрь", BRIEFS[lesson], "wind")
	var here: bool = _near(lesson)
	var start: String = "Начать" if not _stage.save.knows(lesson) else "Повторить урок"
	var place: String = "к грифону" if lesson == "griffin" else "на поле"
	player.menu.add(
		"wind-start/" + lesson, start if here else "В путь · " + place, ICONS[lesson], "", true
	)
	if here and lesson == "team":
		player.menu.add("broom", "Свободный полёт", "broom")
	player.menu.add("wind", "Все уроки ветра", "wind")


## Start here or lead the way to the field or the perch.
func begin(player: PlayerScreen, lesson: String) -> bool:
	if lesson not in COURSES or not unlocked(lesson) or active:
		return false
	player.command("close")
	if _stage.flight.active:
		player.ui.toast("Сначала приземлись")
		return false
	if not _near(lesson):
		player.command("to/perch" if lesson == "griffin" else "to/pitch")
		var place: String = "к Инею" if _stage.save.player == 0 else "к Сумраку"
		player.ui.toast(
			(
				"%s · Иди по стрелке %s"
				% [TITLES[lesson], place if lesson == "griffin" else "на поле"]
			),
			4.6
		)
		return false
	if not _create(lesson):
		player.ui.toast("Поле сейчас закрыто")
		return false
	_stage.traveller.cancel()
	if not _show:
		_show = LessonMarks.new()
		_stage.add_child(_show)
	return true


func _create(lesson: String) -> bool:
	var pitch: BroomStadium = _stage.cup.stadium
	if lesson == "team":
		drill = _stage.cup.training()
		return drill != null
	var plan: FlightLesson = FlightLesson.new(lesson)
	if lesson == "broom":
		for mark: WindMark in _marks:
			plan.marks.append(mark.global_position)
			plan.radii.append(mark.radius)
	else:
		for gate: WorldAnchor in _stage.flight.race.gates:
			plan.marks.append(gate.global_position)
			plan.radii.append(gate.radius)
	if not pitch and lesson == "broom":
		return false
	for step: FlightLesson.Step in plan.steps:
		for mark: int in step.marks:
			if mark >= plan.marks.size():
				return false
	course = plan
	return true


## A lent mount may not stay in the air after the lesson.
func stop() -> void:
	if not active:
		return
	var mount: String = "griffin" if id() == "griffin" else "broom"
	clear()
	if _stage.flight.active and not _stage.save.knows(mount):
		_stage.flight.land()


func clear() -> void:
	if not active:
		return
	if course and course.step() and course.step().goal == FlightLesson.Goal.GREET:
		_bow(0)
	course = null
	drill = null
	_stage.flight.breeze = Vector3.ZERO
	_stage.flight.field.confined = false
	_stage.traveller.hero.carrying_ball = false
	if _show:
		_show.clear()


func _broom() -> bool:
	return id() != "griffin"


## This mount answers the reins. False on foot, on another mount and
## during the landing itself.
func riding() -> bool:
	var pilot: Pilot = _stage.flight
	return pilot.active and not pilot.eagle and pilot.broom == _broom() and not pilot.landing.is_finite()


func action_label() -> String:
	var pilot: Pilot = _stage.flight
	if pilot.active:
		if pilot.landing.is_finite():
			return ""
		if not riding():
			return "Приземлиться"
		if drill:
			return drill.action_label(drill.seat())
		var step: FlightLesson.Step = course.step()
		if step and step.goal == FlightLesson.Goal.LAND:
			return "Приземлиться"
		return ""
	if drill or course.grounded(_sample()):
		return "Сесть на метлу" if _broom() else "Сесть в седло"
	if course.step().goal == FlightLesson.Goal.GREET and course.held <= 0 and _beside():
		return "Поклониться"
	return ""


func _beside() -> bool:
	var griffin: SchoolActor = _stage.flight.mount.griffin
	return griffin.visible and _stage.traveller.hero.position.distance_to(griffin.position) < 4.2


## The action button. Returns false on foot when a lesson has no use for
## it, so talking to classmates keeps working.
func use(player: PlayerScreen) -> bool:
	if not active:
		var lesson: String = nearby()
		if lesson.is_empty():
			return false
		brief(player, lesson)
		return true
	var pilot: Pilot = _stage.flight
	if action_label().is_empty():
		return pilot.active
	if pilot.active:
		if drill and riding():
			drill.action(drill.seat())
			_stage.sound.play("lift", 0.39, 1.65)
		else:
			pilot.land()
	elif course and course.step().goal == FlightLesson.Goal.GREET:
		var way: Vector3 = _stage.traveller.hero.position.direction_to(
			pilot.mount.griffin.position
		)
		course.bow()
		_stage.traveller.cancel()
		_stage.traveller.heading = atan2(-way.x, -way.z)
		player.controls.clear()
	else:
		_mount()
	return true


func _mount() -> void:
	var pilot: Pilot = _stage.flight
	var uniform: String = ""
	if drill:
		uniform = drill.houses[0]
	elif _broom():
		uniform = "school"
	if not _broom() and not _beside():
		_say("Подойди к грифону")
	elif not pilot.launch(_broom(), uniform):
		_say("Для взлёта выйди на открытое место")
	else:
		_say("")
		pilot.field.confined = _broom() and pilot.paths.on_field(pilot.walker.point)


func _say(text: String) -> void:
	if drill:
		drill.note = text
	elif course:
		course.note = text


func note() -> String:
	return drill.note if drill else course.note


func _sample() -> FlightLesson.Sample:
	var pilot: Pilot = _stage.flight
	var result: FlightLesson.Sample = FlightLesson.Sample.new()
	result.flying = riding()
	result.walking = not pilot.active
	result.at = pilot.at if pilot.active else _stage.traveller.hero.position
	result.altitude = pilot.altitude() if pilot.active else 0.0
	result.speed = (pilot.velocity if pilot.active else _stage.traveller.velocity).length()
	return result


func advance(delta: float) -> void:
	if not active:
		return
	if _stage.assembly or _stage.rail.riding() or _stage.rail.in_station():
		stop()
		return
	if drill:
		_practise(delta)
	else:
		_teach(delta)


func _teach(delta: float) -> void:
	var sample: FlightLesson.Sample = _sample()
	var bowing: bool = course.step().goal == FlightLesson.Goal.GREET
	var before: int = course.gate
	if bowing:
		_bow(sin(PI * minf(1, course.share())) if course.held > 0 else 0.0)
	var passed: bool = course.advance(delta, sample)
	if passed or course.gate != before:
		_stage.sound.play("star", 0.66, 1 + 0.05 * course.index)
		_stage.effects.burst(sample.at + Vector3.UP, Color("ffd468"), 46, 2.4, 0.9)
	if passed and bowing:
		_bow(0)
	if course.finished():
		_complete()
		return
	var wind: Vector3 = _stage.cup.stadium.global_basis * course.breeze(sample)
	_stage.flight.breeze = wind
	_show.lesson(_stage, course, sample.at, wind)


## Both lean towards each other, the griffin a little later and less.
func _bow(depth: float) -> void:
	_stage.traveller.hero.rotation.x = -0.42 * depth
	_stage.flight.mount.griffin.rotation.x = -0.13 * depth * depth


func _practise(delta: float) -> void:
	if not riding():
		_show.clear()
		return
	var pilot: Pilot = _stage.flight
	var pitch: BroomStadium = _stage.cup.stadium
	drill.pilot(pitch.to_local(pilot.at), pilot.yaw - pitch.global_rotation.y)
	drill.advance(delta)
	_stage.traveller.hero.carrying_ball = drill.carrier == drill.seat()
	if drill.passed:
		drill.passed = false
		_stage.sound.play("star", 0.72, 1.1)
		_stage.effects.burst(pilot.at + Vector3.UP, Color("ffd468"), 52, 2.6, 0.9)
	if drill.complete():
		_complete()
		return
	var ring: Vector3 = Vector3.INF
	if drill.danger >= 0:
		ring = pitch.to_global(drill.goals[drill.danger])
	_show.danger(_stage, ring)


func _complete() -> void:
	var lesson: String = id()
	var record: Progress = _stage.save
	clear()
	record.learn(lesson)
	if lesson != "team" and WIND_CLASS not in record.lessons:
		record.lessons.append(WIND_CLASS)
	_stage.context.ledger.store()
	_stage.sound.play("seal")
	_stage.effects.celebrate(_stage.flight.at)
	_finished = lesson


## Opens the result on the pupil's own screen after the simulation step.
func report(player: PlayerScreen) -> void:
	if _finished.is_empty() or not player.is_playing():
		return
	var lesson: String = _finished
	_finished = ""
	player.controls.clear()
	player.menu.open("wind-result", "Урок пройден!", TITLES[lesson], DONE[lesson])
	player.menu.add("close", "Полетать ещё", ICONS[lesson], "", true)
	var following: String = next()
	if following:
		player.menu.add("wind/" + following, "Дальше · " + TITLES[following], ICONS[following])
	if lesson == "team":
		player.menu.add("calendar", "Когда матч?", "hourglass")


## World position for the arrow of the lesson card.
func target() -> Vector3:
	if drill:
		return _stage.cup.stadium.to_global(drill.target()) if riding() else Vector3.INF
	if course.step().goal == FlightLesson.Goal.GREET and not _beside():
		return _stage.flight.mount.griffin.global_position + Vector3.UP * 1.6
	return course.target() if riding() else Vector3.INF


func heading() -> String:
	if drill:
		return TeamDrill.TITLES[drill.part]
	return course.step().title


func instruction() -> String:
	if note():
		return note()
	if drill:
		return (
			TeamDrill.RULES[drill.part]
			if _stage.flight.active
			else "Сядь на метлу своей команды. Кнопка — {use}."
		)
	if course.grounded(_sample()) and course.step().airborne():
		return "Ничего страшного. Взлети снова и продолжай с того же места. Кнопка — {use}."
	return course.step().text


func count() -> Vector2i:
	if drill:
		return Vector2i(drill.part + 1, TeamDrill.TITLES.size())
	return Vector2i(course.index + 1, course.steps.size())


func share() -> float:
	return drill.share() if drill else course.share()
