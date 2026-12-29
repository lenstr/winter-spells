class_name RiddleSolver
extends RefCounted

## Opens the enchanted locks with the same sticks, buttons and pauses as a
## player. Other scenarios use it when a passage is only on their way.
var player: PlayerScreen
var walker: Traveller


func _init(screen: PlayerScreen) -> void:
	player = screen
	walker = screen.world.traveller


func wait(seconds: float) -> void:
	for i: int in range(maxi(1, ceili(seconds * 60.0))):
		player.tick(1.0 / 60)


## Walk straight to a point in the coordinates of the lock.
func step_to(lock: Node3D, at: Vector3, pace: float = 0.8, seconds: float = 12) -> bool:
	var goal: Vector2 = SchoolPaths.flat(lock.to_global(at))
	for i: int in range(roundi(seconds * 60)):
		var way: Vector2 = goal - walker.point
		if way.length() < 0.07:
			break
		player.controls.stick = way.normalized().rotated(walker.yaw) * minf(pace, 0.12 + way.length())
		player.tick(1.0 / 60)
	player.controls.stick = Vector2.ZERO
	return walker.point.distance_to(goal) < 0.16


func face(lock: Node3D, angle: float = 0, tilt: float = 0.02) -> void:
	walker.yaw = lock.global_rotation.y + angle
	walker.tilt = tilt


func open(riddle: SecretRiddle) -> bool:
	if riddle is MothRiddle:
		lead(riddle as MothRiddle, 9)
	elif riddle is StarRiddle:
		align(riddle as StarRiddle)
		player.press(&"use", true)
	elif riddle is PearlRiddle:
		var game_piece: PearlRiddle = riddle
		for i: int in range(game_piece.shells.size() - 1):
			push(game_piece)
		wait(2.0)
	elif riddle is IceRiddle:
		var bells: IceRiddle = riddle
		for voice: int in range(4):
			ring(bells, bells.order.find(voice))
	elif riddle is SunRiddle:
		warm(riddle as SunRiddle)
	return riddle.state == SecretRiddle.State.OPEN


## A lock must not open from a single press.
func skipped(riddle: SecretRiddle) -> bool:
	wait(0.3)
	return riddle.state == SecretRiddle.State.OPEN


func call_moth(riddle: MothRiddle) -> void:
	var lamp: Vector3 = riddle.lamp.position
	step_to(riddle, Vector3(0.1, 0, lamp.z), 0.8, 20)
	player.press(&"use", true)
	wait(0.3)


## Lead the moth past the given number of flowers, resting beside each.
func lead(riddle: MothRiddle, flowers: int) -> void:
	if riddle.mood == MothRiddle.Mood.ASLEEP:
		call_moth(riddle)
	while riddle.lit < flowers and riddle.state != SecretRiddle.State.OPEN:
		var before: int = riddle.lit
		var next: Vector3 = riddle.home(riddle.lit + 1)
		next.x *= 0.45
		next.z += 1.45
		var here: Vector3 = riddle.footing()
		step_to(riddle, here.lerp(Vector3(next.x, here.y, next.z), 0.5), 0.72)
		wait(0.7)
		step_to(riddle, Vector3(next.x, here.y, next.z), 0.72)
		face(riddle)
		for i: int in range(420):
			player.tick(1.0 / 60)
			if riddle.lit != before:
				break
		if riddle.lit == before:
			return


func align(riddle: StarRiddle) -> void:
	var at: Vector3 = riddle.solution()
	step_to(riddle, Vector3(at.x, 0, at.z))
	face(riddle)
	wait(0.8)


func push(riddle: PearlRiddle, good: bool = true) -> void:
	var beside: Vector3 = riddle.pearl.position
	step_to(riddle, Vector3(beside.x * 0.3, 0, beside.z + 1.3))
	face(riddle)
	for i: int in range(600):
		if riddle._roll >= 1 and riddle.carried() == good and (good or not riddle.inward):
			break
		player.tick(1.0 / 60)
	player.press(&"use", true)
	wait(1.2)


func ring(riddle: IceRiddle, index: int) -> void:
	step_to(riddle, Vector3(riddle._hooks[index].position.x, 0, 1.9))
	face(riddle)
	wait(0.1)
	player.press(&"use", true)
	wait(0.45)


func warm(riddle: SunRiddle) -> void:
	if riddle.state == SecretRiddle.State.IDLE:
		step_to(riddle, Vector3(0, 0, 1.9))
		face(riddle)
		player.press(&"use", true)
	for index: int in [0, 1, 2]:
		look(riddle, index)


## Turn with the look keys. Keyboard, pad and touch all change the same yaw.
func look(riddle: SunRiddle, index: int) -> void:
	var goal: float = riddle._suns[index].position.x
	for i: int in range(240):
		var gap: float = goal - riddle.spot
		var side: StringName = &"look_right" if gap > 0 else &"look_left"
		player.controls.keys.clear()
		if absf(gap) > 0.16 and i % 3 == 0:
			player.controls.keys[side] = true
		player.tick(1.0 / 60)
		if riddle.heat[index] >= 1:
			break
	player.controls.keys.clear()
