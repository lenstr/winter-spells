class_name MoonCorner
extends PlayCorner

## The moon in the middle of the star ring is a trampoline. The jump
## button works on it as everywhere else, only three times as high.
const SPRING: float = 9.75
const SOFT: float = 4.3
const HIGH: float = 2.35
## The action button belongs to the moon only in its middle. The arrival
## point of the garden, where it catches fireflies, touches the rim.
const MIDDLE: float = 0.55
const TUNE: Array[float] = [1.0, 1.26, 1.5, 1.68, 2.0]
var _stars: Array[Node3D] = []
var _homes: Array[Vector3] = []
var _press: float = INF
var _power: float = 0.0
var _touched: bool = false
var _rain: float = INF
var _next_drop: float = 0.0
var _drum: Node3D


func _begin() -> void:
	_drum = piece("Drum")
	for node: Node in piece("Stars").get_children():
		var star: Node3D = node
		_stars.append(star)
		_homes.append(star.position)
	play.bells.woke.connect(_woke)
	play.bells.shower.connect(_shower)
	play.bells.dozed.connect(_dozed)
	stage.traveller.landed.connect(_landed)


func contains(point: Vector3) -> bool:
	return above(point) and spot.to_local(point).slide(Vector3.UP).length() < MIDDLE


func above(point: Vector3) -> bool:
	return spot.reach.contains(Vector3(point.x, spot.global_position.y, point.z))


func item_count() -> int:
	return 1


func item_at(_index: int) -> Vector3:
	return _drum.to_global(Vector3.UP * 0.05)


func caption(_index: int) -> String:
	return "Подпрыгнуть до звёзд"


func touch(_index: int) -> void:
	var walker: Traveller = stage.traveller
	if above(walker.hero.position):
		leap()
	else:
		# A tap on the moon from afar walks there first.
		var at: Vector2 = SchoolPaths.flat(_drum.global_position)
		if walker.guide("moon", "Луна-батут", at, walker.yaw):
			host.leaping = true


func leap() -> void:
	var walker: Traveller = stage.traveller
	if walker.air_time > 0:
		return
	walker.cancel()
	_launch(SPRING)


func _launch(power: float) -> void:
	_press = 0.0
	_power = power / SPRING
	_touched = false
	stage.traveller.jump(power)
	var at: Vector3 = stage.traveller.hero.global_position
	host.ring(&"boing", 0.3 + 0.3 * _power, 1.5 - 0.5 * _power, at)
	if power > SOFT:
		stage.effects.burst(at, Color("ffe9a0"), 22, 1.0, 0.7)


## Bounce once more on landing. Holding the button keeps the full height.
func _landed(at: Vector3) -> void:
	if not host.live() or not above(at):
		return
	if stage.traveller.controls.held(&"jump"):
		_launch(SPRING)
	elif _power > 0.7:
		_launch(SOFT)
	else:
		_press = 0.0
		_power = 0.3


func suggestion() -> int:
	return 0 if play.bells.lit < 2 and stage.traveller.air_time <= 0 else -1


func pointer_lift(_index: int) -> float:
	return 0.5


func _woke(index: int) -> void:
	if watching():
		var at: Vector3 = _stars[index].global_position
		host.ring(&"note", 0.7, TUNE[index], at)
		stage.effects.burst(at, Color("ffe36b"), 40, 1.25, 1.0, 1.2)


func _shower() -> void:
	_rain = 0.0
	_next_drop = 0.0
	if watching():
		host.ring(&"tada", 0.72, 1.0, spot.global_position)
		stage.notice.emit("Звездопад!")


func _dozed() -> void:
	if watching():
		host.ring(&"bass", 0.3, 1.5, spot.global_position)


func advance(delta: float) -> void:
	_press += delta
	_rain += delta
	var walker: Traveller = stage.traveller
	if host.leaping:
		if walker.destination.is_empty():
			host.leaping = false
			if above(walker.hero.position):
				leap()
	if walker.jump_height > HIGH and not _touched and above(walker.hero.position):
		_touched = true
		play.bells.touch()
	var dent: float = jelly(_press, 0.55 * _power, 15)
	_drum.scale = Vector3(1, 1 - dent, 1)
	_drum.position.y = -0.03 * maxf(0, dent)
	for i: int in range(_stars.size()):
		var star: Node3D = _stars[i]
		var awake: bool = i < play.bells.lit
		face(star, &"Awake" if awake else &"Asleep")
		var age: float = play.bells.since[i]
		star.rotation.z = jelly(age * 0.6, 0.8, 11) + 0.06 * sin(play.time * 1.3 + i * 1.8)
		var eye: Vector3 = stage.camera.global_position - star.global_position
		star.global_rotation.y = atan2(eye.x, eye.z)
		star.scale = Vector3.ONE * (1.0 + jelly(age, 0.4, 14))
	if _rain < MoonStars.SHINE - 1.0:
		_next_drop -= delta
		if _next_drop <= 0 and watching():
			_next_drop = 0.09
			var side: Vector3 = Vector3(randf_range(-3.6, 3.6), 4.7, randf_range(-3.2, 3.2))
			var color: Color = CaterpillarSpell.COLORS[randi() % CaterpillarSpell.COLORS.size()]
			stage.effects.burst(place(side), color.lightened(0.3), 5, 0.5, 2.3, 1.3)
