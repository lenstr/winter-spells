class_name TeamDrill
extends CupMatch

## Training match for one pupil and three classmates. Every exercise uses
## the throws, rings and riders of the real cup, but repeats until done and
## never touches the calendar, the shared fixtures or the list of victories.
enum Part { PASS, SHOOT, GUARD, SHIELD, SNITCH }

const TITLES: Array[String] = [
	"Охотник · Передача",
	"Охотник · Бросок",
	"Вратарь · Свои кольца",
	"Загонщик · Защита товарища",
	"Ловец · Золотой снитч"
]
const RULES: Array[String] = [
	"Охотники носят квоффл и делятся им. Отдай пас, затем попроси мяч обратно. Кнопка — {use}.",
	"Гол приносит команде 10 очков. Подлети к дальним кольцам, выбери свободное и брось. Кнопка — {use}.",
	"Защити свою команду. Соперник целится в красное кольцо. Встань в него раньше мяча.",
	"Бладжер летит в твоего охотника. Держись рядом и отбей мяч, когда он приблизится. Кнопка — {use}.",
	"Снитч завершает матч и приносит 150 очков. Догони его и коснись на лету."
]
## The place that the pupil takes in each exercise.
const PLACES: Array[int] = [1, 1, 6, 4, 0]
const NEEDED: Array[int] = [2, 1, 3, 2, 1]
const PASS_REACH: float = 24.0
const POST_REACH: float = 13.0
const AIM_TIME: float = 2.8
const BAT_REACH: float = 6.5
const WARD: int = 2
const SHOOTER: int = 8

var part: int = 0
var done: int = 0
var note: String = ""
var passed: bool = false
## Ring under attack, or -1 while the shooter is not aiming.
var danger: int = -1
var _aiming: float = 0
var _launches: int = 0


func _init(targets: Array[Vector3], places: Array[Transform3D], teams: Array[String]) -> void:
	super._init(-1, targets, places, teams)
	_prepare()


func seat() -> int:
	return PLACES[mini(part, PLACES.size() - 1)]


func complete() -> bool:
	return part >= PLACES.size()


func in_play(ball: int) -> bool:
	match part:
		Part.PASS, Part.SHOOT, Part.GUARD:
			return ball == 0
		Part.SHIELD:
			return ball == 0 or ball == 1
		Part.SNITCH:
			return ball == 3
	return false


func keeper_reach() -> float:
	return 3.0 if part == Part.GUARD else 2.15


func share() -> float:
	return 1.0 if complete() else done / float(NEEDED[part])


## Put the classmates of this exercise on the field. The pupil keeps flying
## from the same spot, only the role changes.
func _prepare() -> void:
	var from: Vector3 = riders[1].position
	done = 0
	danger = -1
	_aiming = 0
	_flight = null
	if carrier >= 0:
		riders[carrier].carrying = false
	carrier = -1
	for rider: Rider in riders:
		rider.visible = false
		rider.slowed = 0
	if complete():
		return
	riders[seat()].position = from
	match part:
		Part.PASS:
			_give_to(seat())
			_show([2, 3])
		Part.SHOOT:
			_give_to(seat())
			_show([13])
		Part.GUARD:
			_show([SHOOTER])
			_give_to(SHOOTER)
		Part.SHIELD:
			_show([WARD])
			_give_to(WARD)
			_serve()


func _show(cast: Array[int]) -> void:
	for id: int in cast:
		riders[id].visible = true


func pilot(at: Vector3, heading: float) -> void:
	if complete():
		return
	riders[seat()].position = at
	riders[seat()].yaw = heading


func _success() -> void:
	done += 1
	note = ""
	if done < NEEDED[part]:
		return
	var here: Vector3 = riders[seat()].position
	part += 1
	passed = true
	riders[1].position = here
	_prepare()


func _gap(id: int) -> float:
	return riders[seat()].position.distance_to(riders[id].position)


func action_label(id: int) -> String:
	if complete() or id != seat():
		return ""
	match part:
		Part.PASS:
			if carrier == id:
				return "Дать пас"
			return "Попросить пас" if carrier >= 0 else ""
		Part.SHOOT:
			return "Бросить в кольцо" if carrier == id and can_shoot(id) else ""
		Part.SHIELD:
			return "Отбить бладжер" if _in_reach() else ""
	return ""


func action(id: int) -> String:
	if action_label(id).is_empty():
		return ""
	note = ""
	match part:
		Part.PASS:
			var mate: int = 2 if _gap(2) < _gap(3) else 3
			if carrier != id:
				mate = carrier
			if _gap(mate) > PASS_REACH:
				note = "Слишком далеко для паса. Подлети к товарищу."
			elif carrier == id:
				_pass(mate)
			else:
				_pass(id)
		Part.SHOOT:
			_throw_to(aim(id))
		Part.SHIELD:
			cheer = 1
			_serve()
			_success()
	return note


## A pass counts when the ball is back in the pupil's hand.
func _give_to(id: int) -> void:
	var returned: bool = part == Part.PASS and _flight != null and id == seat()
	super._give_to(id)
	if returned:
		_success()


func _change_ends(side: int) -> void:
	if part == Part.SHOOT:
		if score[0] > 0:
			_success()
		else:
			note = "Вратарь отбил. Подожди, пока он уйдёт к другому кольцу."
			_give_to(seat())
	elif part == Part.GUARD:
		danger = -1
		_aiming = 0
		_give_to(SHOOTER)
		if score[1] > 0:
			score[1] = 0
			note = "Гол! Лети к красному кольцу сразу, как оно загорится."
		else:
			_success()
	else:
		super._change_ends(side)



func target() -> Vector3:
	match part:
		Part.PASS:
			if carrier == seat():
				return riders[2 if _gap(2) < _gap(3) else 3].position + Vector3.UP
			return balls[0]
		Part.SHOOT:
			return aim(seat()) if carrier == seat() else balls[0]
		Part.GUARD:
			return goals[danger if danger >= 0 else 1]
		Part.SHIELD:
			return balls[1] if _in_reach() else riders[WARD].position + Vector3.UP
		Part.SNITCH:
			return balls[3]
	return Vector3.INF


func advance(delta: float) -> void:
	if complete():
		return
	elapsed += delta
	cheer = maxf(0, cheer - delta)
	for rider: Rider in riders:
		rider.slowed = maxf(0, rider.slowed - delta)
	match part:
		Part.PASS:
			_escort(2, 8, delta)
			_escort(3, -8, delta)
			_ball(delta)
		Part.SHOOT:
			_guard(delta)
			_ball(delta)
		Part.GUARD:
			_attack(delta)
		Part.SHIELD:
			_circle(delta)
			_ball(delta)
			_bludger(delta)
		Part.SNITCH:
			_snitch()


func _ball(delta: float) -> void:
	if _flight:
		_move_quaffle(delta)
	elif carrier >= 0:
		balls[0] = riders[carrier].hand()


## Classmates stay near the pupil and leave room for a turn.
func _escort(id: int, side: float, delta: float) -> void:
	var goal: Vector3 = Vector3(
		clampf(riders[seat()].position.x + 7, -14, 14), 7 + sin(elapsed + id), side
	)
	riders[id].chase(goal, 7, delta)


func _guard(delta: float) -> void:
	var keeper: Rider = riders[13]
	var goal: Vector3 = goals[4] + Vector3(-1, -1, 5.8 * sin(elapsed * 0.7))
	# After two saves the classmate stops diving and leaves a ring open.
	if _flight and saves < 2:
		goal = _flight.end - Vector3.UP
	keeper.chase(goal, 3, delta)
	keeper.yaw = PI / 2


func _attack(delta: float) -> void:
	var shooter: Rider = riders[SHOOTER]
	shooter.chase(Vector3(-3, 7, 5 * sin(elapsed * 0.8)), 7, delta)
	shooter.yaw = PI / 2
	if _flight:
		_move_quaffle(delta)
		return
	balls[0] = shooter.hand()
	if danger < 0:
		if riders[seat()].position.distance_to(goals[1]) > POST_REACH:
			if note.is_empty():
				note = "Лети к трём кольцам своей команды."
			return
		note = ""
		danger = [2, 0, 1][_launches % 3]
		_launches += 1
	_aiming += delta
	if _aiming >= AIM_TIME:
		_throw_to(goals[danger])


func _circle(delta: float) -> void:
	var angle: float = elapsed * 0.4
	riders[WARD].chase(Vector3(11 * cos(angle), 7, 8 * sin(angle)), 5, delta)


## The bludger always starts on the far side, so its line is visible.
func _serve() -> void:
	var from: Vector3 = riders[WARD].position
	balls[1] = Vector3(-18 if from.x > 0 else 18, 12, -11 if from.z > 0 else 11)


func _in_reach() -> bool:
	return balls[1].distance_to(riders[seat()].position + Vector3.UP) < BAT_REACH


func _bludger(delta: float) -> void:
	var goal: Vector3 = riders[WARD].position + Vector3.UP
	balls[1] = balls[1].move_toward(goal, 6.0 * delta)
	if balls[1].distance_to(goal) < 1.2:
		riders[WARD].slowed = 1.15
		riders[WARD].hits += 1
		note = "Попал в товарища! Держись ближе к нему и жди мяч."
		_serve()


func _snitch() -> void:
	var t: float = elapsed
	balls[3] = Vector3(15 * sin(t * 0.3), 7 + 2 * sin(t * 0.5), 9 * sin(t * 0.43))
	if (riders[seat()].position + Vector3.UP).distance_to(balls[3]) < 2.4:
		cheer = 1
		_success()
