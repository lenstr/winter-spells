class_name TurtleCorner
extends PlayCorner

const STEP: float = 0.335
const DECK: float = 0.352
const MOON: float = 3.72
## From the moon to the feet of the turtle in the sling.
const ROPE: float = 0.985
var _turtles: Array[Node3D] = []
var _moods: Array[StringName] = []
var _hung: float = 1.0
var _moon: Node3D
var _rope: Node3D


func _begin() -> void:
	_moon = piece("Crane")
	_rope = piece("Crane/Rope")
	for node: Node in piece("Turtles").get_children():
		_turtles.append(node as Node3D)
		_moods.append(&"")
	var tower: TurtleTower = play.tower
	tower.released.connect(_released)
	tower.stacked.connect(_stacked)
	tower.tumbled.connect(_tumbled)
	tower.completed.connect(_completed)
	tower.cleared.connect(_cleared)


func item_count() -> int:
	return 1


func item_at(_index: int) -> Vector3:
	if play.tower.phase != TurtleTower.Phase.SWING:
		return Vector3.INF
	return _turtles[play.tower.offsets.size()].to_global(Vector3.UP * 0.2)


func foot(_index: int) -> Vector3:
	return spot.global_position


func bulk(_index: int) -> float:
	return 0.75


## The whole tower answers a tap, not only the moving turtle.
func choose(_from: Vector3) -> int:
	return 0


func caption(_index: int) -> String:
	return "Отпустить черепашку" if play.tower.phase == TurtleTower.Phase.SWING else ""


func touch(_index: int) -> void:
	play.tower.drop()


## Point at the turtle only at the moment when it is a good time to drop.
func suggestion() -> int:
	var tower: TurtleTower = play.tower
	if tower.phase != TurtleTower.Phase.SWING or tower.offsets.size() >= 2:
		return -1
	return 0 if absf(tower.swing() - tower.top()) < 0.24 else -1


func pointer_lift(_index: int) -> float:
	return 0.3


func _level(index: int) -> float:
	return DECK + STEP * index


func _at(index: int) -> Vector3:
	return place(Vector3(play.tower.top(), _level(index), 0))


func _released() -> void:
	if watching():
		host.ring(&"slide", 0.5, 1.0, item_place())


func item_place() -> Vector3:
	return place(Vector3(play.tower.swing(), 2.4, 0))


func _stacked(index: int, neat: bool) -> void:
	if not watching():
		return
	var at: Vector3 = _at(index)
	host.ring(&"clack", 0.68, 0.8 + index * 0.12, at)
	stage.effects.burst(at, Color("bdf28a"), 20, 0.85, 0.6)
	if neat:
		host.ring(&"note", 0.55, MushroomTune.PITCHES[index % 4] / 261.63 * 2.0, at)
		stage.effects.burst(at + Vector3.UP * 0.3, Conjuring.ROSE, 28, 1.2, 0.9, 1.2)


func _tumbled() -> void:
	if watching():
		host.ring(&"boing", 0.5, 0.92, item_place())
		host.ring(&"giggle", 0.45, 0.86, item_place())


func _completed() -> void:
	if not watching():
		return
	host.ring(&"tada", 0.75, 1.12, _at(4))
	stage.effects.celebrate(place(Vector3(play.tower.top(), 1.2, 0)))
	stage.notice.emit("Черепашки достали до луны!")


func _cleared() -> void:
	if watching():
		host.ring(&"pop", 0.4, 1.1, spot.global_position)


func advance(delta: float) -> void:
	var tower: TurtleTower = play.tower
	var count: int = tower.offsets.size()
	var angle: float = asin(clampf(tower.swing() / ROPE, -1, 1))
	_moon.position.y = MOON + 0.05 * sin(play.time * 1.2)
	_moon.rotation.y = 0.12 * sin(play.time * 0.8)
	var hanging: bool = tower.phase == TurtleTower.Phase.SWING
	_hung = ease_to(_hung, 1.0 if hanging else 0.0, 10, delta)
	_rope.rotation.z = angle
	_rope.scale.y = 0.35 + 0.65 * _hung
	_rope.visible = tower.phase != TurtleTower.Phase.PARTY
	for i: int in range(_turtles.size()):
		var turtle: Node3D = _turtles[i]
		turtle.visible = i <= count and i < TurtleTower.GOAL
		if i < count:
			_stack_pose(turtle, i, tower)
		elif i == count:
			_next_pose(turtle, i, angle, tower)
		_smile(i, tower)


func _smile(index: int, tower: TurtleTower) -> void:
	var glad: bool = tower.phase in [TurtleTower.Phase.PARTY, TurtleTower.Phase.LEAVE]
	glad = glad or (tower.phase == TurtleTower.Phase.SETTLE and index >= tower.offsets.size() - 2)
	glad = glad or (tower.phase == TurtleTower.Phase.TUMBLE and index == tower.offsets.size())
	var blink: bool = fposmod(play.time + index * 1.37, 4.1) < 0.12
	var mood: StringName = &"Happy" if glad or blink else &"Awake"
	if mood != _moods[index]:
		_moods[index] = mood
		face(_turtles[index], mood)


func _stack_pose(turtle: Node3D, index: int, tower: TurtleTower) -> void:
	var sway: float = 0.012 * index * sin(play.time * 1.9)
	var squash: float = 0.0
	if tower.phase == TurtleTower.Phase.SETTLE:
		squash = jelly(tower.clock + 0.03 * (tower.offsets.size() - index), 0.24, 19)
		sway += jelly(tower.clock, 0.05, 11) * index
	turtle.position = Vector3(tower.offsets[index] + sway, _level(index), 0)
	turtle.rotation = Vector3(0, 0.3 * sin(index * 2.4) + 0.05 * sin(play.time + index), -sway * 0.8)
	turtle.scale = Vector3(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)
	if tower.phase == TurtleTower.Phase.PARTY:
		var wave: float = sin(tower.clock * 7.0 - index * 0.8)
		turtle.position.y += 0.05 * index * maxf(0, wave)
		turtle.rotation.y += TAU * smoothstep(1.2 + index * 0.12, 2.3 + index * 0.12, tower.clock)
		turtle.rotation.z += 0.06 * wave
	elif tower.phase == TurtleTower.Phase.LEAVE:
		# Hop off one after another, starting at the top.
		var t: float = clampf((tower.clock - 0.13 * (4 - index)) / 0.85, 0, 1)
		var side: float = 1.0 if index % 2 else -1.0
		turtle.position.x += side * 0.95 * t
		turtle.position.y = lerpf(turtle.position.y, 0.05, t * t) + 0.9 * t * (1.0 - t)
		turtle.rotation.y += TAU * t
		turtle.scale = Vector3.ONE * maxf(0.001, 1.0 - smoothstep(0.72, 1.0, t))


func _next_pose(turtle: Node3D, index: int, angle: float, tower: TurtleTower) -> void:
	var hang: Vector3 = Vector3(
		sin(angle) * ROPE, _moon.position.y - 0.3 - cos(angle) * ROPE, 0
	)
	turtle.scale = Vector3.ONE
	match tower.phase:
		TurtleTower.Phase.SWING:
			turtle.position = hang
			turtle.rotation = Vector3(0, 0, angle)
			turtle.scale = Vector3.ONE * smoothstep(0.0, 0.3, tower.clock)
		TurtleTower.Phase.FALL:
			var t: float = tower.clock / TurtleTower.FALLING
			turtle.position = Vector3(tower.landing, lerpf(hang.y, _level(index), t * t), 0)
			turtle.rotation = Vector3(0, 0, angle * (1.0 - t))
			turtle.scale = Vector3(0.94, 1.08, 0.94)
		TurtleTower.Phase.TUMBLE:
			var t: float = clampf(tower.clock / 0.7, 0, 1)
			var side: float = signf(tower.landing - tower.top())
			var from: float = _level(index)
			turtle.position = Vector3(
				tower.landing + side * 0.42 * t, lerpf(from, 0.42, t * t) + 0.5 * t * (1.0 - t), 0.35 * t
			)
			turtle.rotation = Vector3(0, 0, -side * PI * smoothstep(0, 0.9, t))
			if tower.clock > 0.7:
				turtle.rotation.y = (tower.clock - 0.7) * 5.0
				turtle.rotation.z += 0.16 * sin(tower.clock * 13)
			turtle.scale = Vector3.ONE * maxf(0.001, 1.0 - smoothstep(1.3, 1.48, tower.clock))
		_:
			turtle.visible = false
