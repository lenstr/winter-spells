@tool
class_name MothRiddle
extends SecretRiddle

## Лунолесье · The door flower wakes only for a moon moth. The moth keeps up
## with calm steps, drinks while the visitor stands still and hides when
## someone runs, jumps or throws a spell nearby.
enum Mood { ASLEEP, FOLLOW, DRINK, FLEE, PERCH, BLOOM }
@export_range(1, 6, 0.1) var flight_speed: float = 3.1
## Faster steps than this startle the moth.
@export_range(3, 9, 0.1) var calm_speed: float = 5.4
@export_range(1, 8, 0.1) var hearing: float = 5.4
@export_range(2, 9, 0.1) var leash: float = 5.2
@export_range(0.3, 4, 0.1) var drink_seconds: float = 1.5
@export_range(1, 4, 0.1) var bud_reach: float = 2.6

const DEW: Color = Color("a8ffd9")
const MILK: Color = Color("fff6b8")
var mood: Mood = Mood.ASLEEP
var lit: int = 0
var moth: Vector3
var calm: float = 0
var drink: float = 0
var _buds: Array[Node3D] = []
var _open: PackedFloat32Array = []
var _trail: PackedVector3Array = []
var _facing: float = 0
var _lost: float = 0
var _shy: float = 0

@onready var lamp: Node3D = $Moonlamp
@onready var insect: Node3D = $Moth
@onready var left: Node3D = $Moth/Left
@onready var right: Node3D = $Moth/Right
@onready var gate: Marker3D = $Door


func _ready() -> void:
	for node: Node in get_children():
		if node.name.begins_with("Bud"):
			_buds.append(node)
	_open.resize(_buds.size())


func home(index: int) -> Vector3:
	if index <= 0:
		return lamp.position + Vector3(0, 1.31, 0)
	if index > _buds.size():
		return gate.position
	return _buds[index - 1].position + Vector3(0, 1.36, 0)


func _restore() -> void:
	mood = Mood.ASLEEP
	lit = 0
	drink = 0
	calm = 0
	_lost = 0
	_shy = 0
	_trail.clear()
	_open.fill(0)
	moth = home(0)
	insect.show()


func near_lamp() -> bool:
	var gap: Vector3 = footing() - lamp.position
	return Vector2(gap.x, gap.z).length() < 2.5


func hint() -> String:
	if mood == Mood.ASLEEP and near_lamp():
		return "Позвать мотылька"
	if mood == Mood.PERCH and _gap(moth) < 2.6:
		return "Успокоить мотылька"
	return ""


func use(cursor: Vector2 = Vector2.INF) -> bool:
	if hint().is_empty() or not aimed(to_global(moth), 0.5, cursor):
		return false
	guest.rest()
	mood = Mood.FOLLOW
	state = State.PLAYING
	calm = 0
	_lost = 0
	progress()
	guest.play("star", 0.5, 1.32)
	say("Иди тихо, и мотылёк полетит за тобой. Спящие цветы ждут его у двери.", 4.8)
	return true


func urgent() -> bool:
	return mood == Mood.PERCH


func nudge() -> String:
	match mood:
		Mood.FOLLOW:
			if lit < _buds.size():
				return "Подойди к спящему цветку и замри. Мотылёк сам к нему полетит."
			return "Проводи мотылька к большому цветку на двери и постой тихо."
		Mood.PERCH:
			return "Мотылёк спрятался на последнем цветке. Подойди к нему спокойным шагом."
	return ""


func _gap(at: Vector3) -> float:
	var person: Vector3 = footing()
	return Vector2(at.x - person.x, at.z - person.z).length()


func _noisy() -> bool:
	if _gap(moth) > hearing:
		return false
	return guest.speed() > calm_speed or guest.jumping() or guest.casting()


func _scare() -> void:
	mood = Mood.FLEE
	drink = 0
	progress()
	guest.play("wings", 0.42, 1.5)
	if guest.jumping():
		say("Ой! Прыжок испугал мотылька. Подойди к нему тихонько.")
	elif guest.casting():
		say("Ой! Вспышка испугала мотылька. Ему хватает лунного света.")
	else:
		say("Ой! Мотылёк боится бега. Он ждёт у последнего цветка, иди тихо.")


func _animate(delta: float) -> void:
	_shy = maxf(0, _shy - delta * 2.0)
	var still: bool = guest.speed() < 0.7
	calm = minf(calm + delta, 3) if still else 0.0
	match mood:
		Mood.FOLLOW:
			_follow(delta)
		Mood.DRINK:
			_drink(delta)
		Mood.FLEE:
			_fly(home(lit), 8.5, delta)
			if moth.distance_to(home(lit)) < 0.08:
				mood = Mood.PERCH
		Mood.PERCH, Mood.ASLEEP:
			moth = home(lit)
		Mood.BLOOM:
			moth = home(lit)
	_draw(delta)


func _follow(delta: float) -> void:
	if _noisy():
		_scare()
		return
	var side: Vector3 = (
		global_basis.inverse() * Vector3(cos(guest.yaw()), 0, -sin(guest.yaw()))
	)
	var ahead: Vector3 = (
		global_basis.inverse() * Vector3(-sin(guest.yaw()), 0, -cos(guest.yaw()))
	)
	var goal: Vector3 = footing() + side * 0.86 + ahead * 0.9 + Vector3.UP * 1.72
	var next: Vector3 = home(lit + 1)
	if lit >= _buds.size():
		next = Vector3(gate.position.x, 0, gate.position.z + 1.1)
	var target: float = _gap(next)
	if target < bud_reach and calm > 0.25:
		mood = Mood.DRINK
		return
	# A moth on its later visits is in less of a hurry.
	_fly(goal, flight_speed - 0.35 * mini(guest.rounds(), 2), delta)
	_lost = _lost + delta if _gap(moth) > leash else 0.0
	if _lost > 1.2:
		mood = Mood.FLEE
		progress()
		say("Мотылёк отстал и вернулся. Останавливайся иногда и поджидай его.")


func _drink(delta: float) -> void:
	if _noisy():
		_scare()
		return
	if calm <= 0:
		drink = 0
		mood = Mood.FOLLOW
		_shy = 1
		return
	_fly(home(lit + 1), 3.6, delta)
	if moth.distance_to(home(lit + 1)) > 0.12:
		return
	drink += delta
	if drink < drink_seconds:
		return
	drink = 0
	lit += 1
	progress()
	if lit > _buds.size():
		mood = Mood.BLOOM
		guest.play("star", 0.72, 1.4)
		guest.burst(to_global(gate.position), DEW, 48, 1.9, 1.1)
		complete()
		return
	mood = Mood.FOLLOW
	_lost = 0
	chime(784.0 if lit == 1 else 988.0)
	guest.burst(to_global(home(lit)), DEW, 30, 1.1, 0.9)
	if lit < _buds.size():
		say("Цветок проснулся! Веди мотылька к следующему.")
	else:
		say("Все цветы светятся. Теперь к двери!")


func _fly(goal: Vector3, speed: float, delta: float) -> void:
	var sway: Vector3 = Vector3(sin(time * 2.3), sin(time * 3.7), cos(time * 2.9)) * 0.17
	var amount: float = smoothstep(0.15, 1.2, moth.distance_to(goal))
	var before: Vector3 = moth
	moth = moth.move_toward(goal + sway * amount, speed * delta)
	var step: Vector3 = moth - before
	if Vector2(step.x, step.z).length() > delta * 0.2:
		_facing = lerp_angle(_facing, atan2(-step.x, -step.z), 1 - exp(-delta * 7))


func _draw(delta: float) -> void:
	var resting: bool = mood in [Mood.ASLEEP, Mood.PERCH] or drink > 0
	var pace: float = 2.1 if resting else 13.0
	var beat: float = 0.62 + 0.58 * sin(time * pace)
	if mood == Mood.ASLEEP:
		beat = 1.18 + 0.08 * sin(time * 1.6)
	insect.position = moth
	insect.rotation = Vector3(0.34, _facing, 0)
	left.rotation.z = -beat
	right.rotation.z = beat
	insect.visible = lit <= _buds.size()
	if insect.visible:
		sparks.put(moth, 1.5 + 0.16 * sin(time * 2.4), Color(DEW, 0.2))
	if not resting and insect.visible:
		if _trail.is_empty() or _trail[0].distance_to(moth) > 0.09:
			_trail.insert(0, moth)
	elif not _trail.is_empty():
		_trail.remove_at(_trail.size() - 1)
	if _trail.size() > 26:
		_trail.resize(26)
	for i: int in range(_trail.size()):
		var fade: float = 1.0 - i / 26.0
		var drift: Vector3 = Vector3(sin(i * 2.7), -0.018 * i, cos(i * 1.9)) * 0.07
		sparks.put(_trail[i] + drift, 0.17 * fade, Color(MILK, fade * 0.7))
	for i: int in range(_buds.size()):
		var awake: float = 1.0 if i < lit else 0.0
		if mood == Mood.DRINK and i == lit:
			awake = clampf(drink / drink_seconds, 0, 1) * 0.7
		_open[i] = move_toward(_open[i], awake, delta * 1.6)
		_bloom(i)
	_beckon()


func _bloom(index: int) -> void:
	var flower: SecretProp = _buds[index].get_node("Petals")
	var amount: float = smoothstep(0, 1, _open[index])
	flower.scale = Vector3(1 + amount * 1.5, 1.12 - amount * 0.35, 1 + amount * 1.5)
	flower.shine(Color("8f7bff"), 0.05 + amount * 0.3)
	if amount > 0:
		var at: Vector3 = _buds[index].position + flower.position + Vector3.UP * 0.12
		sparks.put(at, 1.3 * amount, Color(DEW, 0.22))
		sparks.put(at, 0.34 * amount, Color(MILK, 0.8))
		for i: int in range(5):
			var t: float = fposmod(time * 0.33 + i * 0.2 + index * 0.37, 1)
			var swirl: Vector3 = Vector3(cos(i * 2.4 + t * 3), 0, sin(i * 2.4 + t * 3))
			sparks.put(at + swirl * 0.2 + Vector3.UP * t * 0.8, 0.12 * (1 - t), Color(MILK, amount))


## A thin run of dew leads from the visitor to the next place on the way.
func _beckon() -> void:
	if state == State.OPEN or not inside() or mood in [Mood.DRINK, Mood.FLEE]:
		return
	var from: Vector3 = home(lit)
	var to: Vector3 = home(lit + 1)
	if mood == Mood.ASLEEP:
		sparks.put(from, 1.7 + 0.22 * sin(time * 2.6), Color(DEW, 0.24))
		if guest.crest() != "grove":
			return
		to = from
		from = gate.position
	from.y = 0.13
	to.y = 0.13
	for i: int in range(11):
		var t: float = fposmod(i / 11.0 + time * 0.13, 1)
		var at: Vector3 = from.lerp(to, t)
		at.x += 0.16 * sin(t * 9.0)
		sparks.put(at, 0.21 * sin(PI * t), Color(DEW, 0.85 * sin(PI * t)))
