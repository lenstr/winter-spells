@tool
class_name CupMatch
extends RefCounted

## Shared by the two views. All coordinates are local to the stadium so a
## designer can rotate the entire pitch or move an individual goal.
enum Position { SEEKER, CHASER, BEATER, KEEPER }

const SIZE: int = 7
const TARGET_ROLES: Array[int] = [0, 2, 1, 3]


class Rider:
	var position: Vector3
	var yaw: float
	var visible: bool = true
	var carrying: bool = false
	var slowed: float = 0
	var hits: int = 0

	func _init(at: Vector3, heading: float) -> void:
		position = at
		yaw = heading

	func hand() -> Vector3:
		return position + Vector3(0.54, 1.14, -0.54).rotated(Vector3.UP, yaw)

	func chase(target: Vector3, pace: float, delta: float) -> void:
		if not visible:
			return
		var gap: Vector3 = position - target
		if gap.x * gap.x + gap.z * gap.z > 0.1:
			yaw = lerp_angle(yaw, atan2(gap.x, gap.z), 1 - exp(-7 * delta))
		var speed: float = pace * 0.3 if slowed > 0 else pace
		position = position.lerp(target, minf(1, delta * speed / maxf(gap.length(), 0.9)))


class Throw:
	var side: int
	var start: Vector3
	var end: Vector3
	var receiver: int
	var age: float = 0
	var duration: float

	func _init(offence: int, at: Vector3, target: Vector3, rider: int) -> void:
		side = offence
		start = at
		end = target
		receiver = rider
		duration = clampf(at.distance_to(end) / 27, 0.35, 1.6)


class Bludger:
	var victim: int
	var cooldown: float
	var strikes: int = 0

	func _init(target: int, delay: float) -> void:
		victim = target
		cooldown = delay


var day: int
var houses: Array[String] = []
var goals: Array[Vector3]
var riders: Array[Rider] = []
var balls: Array[Vector3] = [Vector3.ZERO, Vector3(0, 8, -10), Vector3(0, 8, 10), Vector3.ZERO]
var score: Array[int] = [0, 0]
var players: Array[int] = [-1, -1]
var viewers: Array[bool] = [false, false]
var running: Array[bool] = [false, false]
var elapsed: float = 0
var cheer: float = 0
var caught_by: int = -1
var carrier: int = -1
var saves: int = 0
var _possession: float = 0
var _passes: int = 0
var _attacks: int = 0
var _flight: Throw
var _bludgers: Array[Bludger] = [Bludger.new(8, 0), Bludger.new(1, 1.1)]


func _init(
	date: int, targets: Array[Vector3], lineup: Array[Transform3D], teams: Array[String] = []
) -> void:
	day = date
	goals = targets
	houses = teams
	for pose: Transform3D in lineup:
		riders.append(Rider.new(pose.origin, pose.basis.get_euler().y))
	_give_to(1)
	_fly_snitch(0)


static func team(id: int) -> int:
	return 0 if id < SIZE else 1


static func direction(side: int) -> int:
	return 1 if side == 0 else -1


static func role(id: int) -> Position:
	match id % SIZE:
		0:
			return Position.SEEKER
		4, 5:
			return Position.BEATER
		6:
			return Position.KEEPER
	return Position.CHASER


## A drill puts only the balls of its current exercise on the field.
func in_play(_ball: int) -> bool:
	return true


## Distance at which a keeper reaches the quaffle.
func keeper_reach() -> float:
	return 2.15


func finished() -> bool:
	return caught_by >= 0


func owner() -> int:
	for slot: int in range(2):
		if players[slot] >= 0:
			return slot
	return -1


func empty() -> bool:
	return owner() < 0 and not viewers.has(true)


func join(slot: int, job: Position, side: int) -> int:
	leave(slot)
	var id: int = side * SIZE
	if job == Position.CHASER:
		id += 2 if players.has(id + 1) else 1
	elif players.has(id):
		id = (1 - side) * SIZE
	players[slot] = id
	riders[id].visible = false
	return id


func leave(slot: int) -> void:
	var id: int = players[slot]
	if id >= 0:
		riders[id].visible = true
		players[slot] = -1
		running[slot] = false


func _give_to(id: int) -> void:
	if carrier >= 0:
		riders[carrier].carrying = false
	carrier = id
	_flight = null
	_possession = 0
	riders[id].carrying = true
	balls[0] = riders[id].hand()


func _throw_to(target: Vector3, receiver: int = -1) -> void:
	_flight = Throw.new(team(carrier), balls[0], target, receiver)
	riders[carrier].carrying = false
	carrier = -1


func _pass(id: int) -> void:
	_passes += 1
	_throw_to(riders[id].position, id)


func _change_ends(side: int) -> void:
	_attacks += 1
	_passes = 0
	_give_to(side * SIZE + 1)


func _move_quaffle(delta: float) -> void:
	var shot: Throw = _flight
	shot.age += delta
	var fraction: float = minf(1, shot.age / shot.duration)
	# A pass follows the receiver's hand. A shot keeps its initial line.
	if shot.receiver >= 0:
		shot.end = riders[shot.receiver].hand()
	balls[0] = shot.start.lerp(shot.end, fraction)
	balls[0].y += 4 * fraction * (1 - fraction) * shot.duration
	if fraction < 1:
		return
	if shot.receiver >= 0:
		_give_to(shot.receiver)
		return
	var defending: int = 1 - shot.side
	var keeper: Rider = riders[defending * SIZE + 6]
	if (keeper.position + Vector3.UP).distance_to(shot.end) < keeper_reach():
		saves += 1
	else:
		score[shot.side] += 10
		cheer = 1
	_change_ends(defending)


func goal_at(side: int, lane: int) -> Vector3:
	return goals[3 * (1 - side) + lane]


func aim(id: int) -> Vector3:
	var rider: Rider = riders[id]
	var side: int = team(id)
	var forward: Vector2 = Vector2(-sin(rider.yaw), -cos(rider.yaw))
	var best: float = INF
	var goal: Vector3 = goal_at(side, 1)
	for lane: int in range(3):
		var current: Vector3 = goal_at(side, lane)
		var offset: Vector3 = current - rider.position
		var line: Vector2 = Vector2(offset.x, offset.z)
		var distance: float = line.length()
		var metric: float = distance + 13 * (1 - forward.dot(line) / maxf(0.1, distance))
		if metric < best:
			best = metric
			goal = current
	return goal


func can_shoot(id: int) -> bool:
	return riders[id].position.distance_to(aim(id)) <= 25


func action_label(id: int) -> String:
	if role(id) == Position.SEEKER or carrier < 0 or finished():
		return ""
	if carrier == id:
		return "Бросить в кольцо" if can_shoot(id) else "Дать пас"
	return "Попросить пас" if team(id) == team(carrier) else "Перехватить"


func action(id: int) -> String:
	var rider: Rider = riders[id]
	if finished() or role(id) == Position.SEEKER or rider.slowed > 0 or carrier < 0:
		return ""
	if carrier == id:
		if can_shoot(id):
			_throw_to(aim(id))
		else:
			_pass(team(id) * SIZE + (3 if id % SIZE == 2 else 2))
	elif team(carrier) == team(id):
		_pass(id)
	elif rider.position.distance_to(riders[carrier].position) < 5:
		_passes = 0
		_give_to(id)
	else:
		return "Подлети к квоффлу ближе"
	return ""


func _play_attack(delta: float) -> void:
	if _flight:
		_move_quaffle(delta)
		return
	var rider: Rider = riders[carrier]
	balls[0] = rider.hand()
	var side: int = team(carrier)
	if rider.slowed > 0:
		_change_ends(1 - side)
		return
	_possession += delta
	if not rider.visible:
		return
	if _passes < 2:
		if _possession >= 1.55:
			var next: int = 1 if carrier % SIZE == 3 else carrier % SIZE + 1
			_pass(side * SIZE + next)
	elif _possession > 1.25 and can_shoot(carrier):
		var lane: int = (day + _attacks * 2 + floori(elapsed)) % 3
		_throw_to(goal_at(side, lane))


func _fly_formation(delta: float) -> void:
	for side: int in range(2):
		var face: int = direction(side)
		var offset: int = side * SIZE
		var wave: float = elapsed * 1.7 + side
		for lane: int in range(3):
			var id: int = offset + lane + 1
			var attack: bool = carrier == id
			var edge: int = 0 if lane == 0 else (-face if lane == 1 else face)
			var ahead: float = clampf(balls[0].x + face * 5, -15, 15)
			var target: Vector3 = Vector3(
				18.0 * face if attack else ahead,
				5 + sin(wave + lane) * 1.7 + side,
				edge * 8 + sin(wave * 0.73 + id) * 2
			)
			riders[id].chase(target, 9 if attack else 7, delta)
		var guard: Rider = riders[offset + 6]
		var line: Vector3 = (
			goals[3 * side + 1] + Vector3(face, -1.8 + cos(wave), 5.8 * sin(wave * 0.61))
		)
		if _flight and _flight.side != side and _flight.receiver < 0:
			line = _flight.end - Vector3.UP
		guard.chase(line, 4.5, delta)
		guard.yaw = -face * PI / 2


func _fly_bludger(index: int, delta: float) -> void:
	var bludger: Bludger = _bludgers[index]
	var side: int = team(bludger.victim)
	var victim: Rider = riders[bludger.victim]
	bludger.cooldown = maxf(0, bludger.cooldown - delta)
	var target: Vector3 = victim.position + Vector3.UP
	var flank: int = 1 if index == 1 else -1
	if bludger.cooldown > 0:
		target = Vector3(0, 9.5, 14 * flank)
	var ball: Vector3 = balls[index + 1]
	var gap: float = target.distance_to(ball)
	ball = ball.lerp(target, minf(1, 12 * delta / maxf(0.1, gap)))
	balls[index + 1] = ball
	var beater: Rider = riders[side * SIZE + 4 + index]
	beater.chase(ball - Vector3.UP, 9, delta)
	var intercepted: bool = beater.position.distance_to(ball - Vector3.UP) < 2.4
	var opponent: int = 1 - side
	var reserve: Rider = riders[opponent * SIZE + 4 + index]
	reserve.chase(Vector3(-direction(opponent) * 9, 6.5 + cos(elapsed), 11 * flank), 7, delta)
	if bludger.cooldown > 0 or (not intercepted and gap > 1.6):
		return
	if not intercepted:
		victim.slowed = 1.15
		victim.hits += 1
	var next: int = TARGET_ROLES[(bludger.strikes + index) % TARGET_ROLES.size()]
	bludger.strikes += 1
	bludger.victim = opponent * SIZE + next
	bludger.cooldown = 0 if intercepted else 1.35


func _fly_snitch(delta: float) -> void:
	var t: float = elapsed
	balls[3] = Vector3(
		17 * sin(t * 0.48),
		7 + 3.2 * sin(t * 0.8) * smoothstep(3, 7, t),
		11 * sin(t * 0.95) * smoothstep(3, 6, t)
	)
	for id: int in [0, SIZE]:
		var rider: Rider = riders[id]
		var side: int = team(id)
		if rider.visible:
			var lead: int = score[side] - score[1 - side]
			var advantage: float = clampf(lead * 0.24, -6, 6)
			var form: float = sin(day + id * 0.5) * 2
			var late: float = smoothstep(44, 75, t + advantage + form)
			var target: Vector3 = balls[3] + Vector3.UP * (3.5 * (1 - late) - 1)
			rider.chase(target, 6 + late * 12 + cos(t + id), delta)
		if rider.slowed > 0 or t < 1.1:
			continue
		var reach: float = 1.35 if rider.visible else 2.65
		if (rider.position + Vector3.UP).distance_to(balls[3]) < reach:
			caught_by = id
			score[side] += 150
			cheer = 1
			return


func advance(delta: float) -> void:
	if finished():
		return
	elapsed += delta
	cheer = maxf(0, cheer - delta)
	for rider: Rider in riders:
		rider.slowed = maxf(0, rider.slowed - delta)
	_fly_formation(delta)
	_fly_bludger(0, delta)
	_fly_bludger(1, delta)
	_play_attack(delta)
	_fly_snitch(delta)
