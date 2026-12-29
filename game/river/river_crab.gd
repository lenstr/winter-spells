@tool
class_name RiverCrab
extends ReefFoe

## A river crab with habits of its own. The coral one is shy, the amber one
## never stops running and the lilac one hides in the sand. A bubble from
## the wand holds any of them for a while.
const NAMES: Array[String] = ["Коралловый краб", "Янтарный краб", "Сиреневый краб"]
const TINTS: Array[Color] = [Color("ff8a78"), Color("ffc45e"), Color("c9a0ff")]
const HELD: float = 6.0
const TETHER: float = 8.0
@export_range(0.5, 6, 0.1) var round_size: float = 2.6

var home: Vector2
var point: Vector2
var bubble: float = 0
var buried: float = 0
var taken: bool = false
var _age: float = 0
var _heading: float = 0
var _aim: Vector2
var _rest: float = 0
var _panic: float = 0
var _tired: float = 0
var _pace: float = 0
var _shell: MeshInstance3D


func settle(paths: RiverPaths) -> void:
	home = SchoolPaths.flat(global_position)
	point = home
	_aim = home
	_age = fposmod(home.x * 1.7 + home.y, 9.0)
	_heading = global_rotation.y
	_place(paths)


func held() -> bool:
	return bubble > 0


## The lilac crab can only be picked up while it looks out of the sand.
func catchable() -> bool:
	return visible and not taken and (held() or buried < 0.45)


func body() -> Vector3:
	return global_position + Vector3.UP * 0.25


func trap() -> void:
	bubble = HELD
	if not _shell:
		_shell = AirSphere.make(1.35)
		add_child(_shell)
	_shell.show()


func release() -> void:
	bubble = 0
	if _shell:
		_shell.hide()


func advance(delta: float, seconds: float, paths: RiverPaths, guest: Vector2, rush: float) -> void:
	if taken or not rig:
		return
	_age += delta
	var before: Vector2 = point
	if held():
		bubble -= delta
		buried = move_toward(buried, 0, delta * 3)
		if not held():
			release()
	else:
		match species:
			0:
				_shy(delta, paths, guest, rush)
			1:
				_busy(delta, paths)
			_:
				_sly(delta, paths, guest)
	var moved: float = before.distance_to(point) / maxf(delta, 0.0001)
	_pace = lerpf(_pace, clampf(moved / 2.4, 0.12, 1.4), 1 - exp(-delta * 8))
	_place(paths)
	if held():
		position.y += 0.35 + 0.12 * sin(seconds * 2.2)
		rig.rotation.y += delta * 0.9
	animate(_age * (0.4 + _pace), 0.0, 0.5 if held() else 0.0)


func _place(paths: RiverPaths) -> void:
	var spot: Vector3 = paths.ground(point)
	spot.y += (0.44 - 1.15 * buried) * scale.y
	global_position = spot
	if rig and not held():
		rig.rotation.y = lerp_angle(rig.rotation.y, _heading - rotation.y, 0.2)


## Crabs walk sideways, so the shell faces across the way.
func _crawl(goal: Vector2, speed: float, delta: float, paths: RiverPaths) -> bool:
	var way: Vector2 = goal - point
	if way.length() < 0.12:
		return true
	var next: Vector2 = paths.slide(point, way.limit_length(speed * delta), 0)
	if next.distance_to(point) < speed * delta * 0.2:
		return true
	point = next
	_heading = atan2(way.y, -way.x)
	return false


func _shy(delta: float, paths: RiverPaths, guest: Vector2, rush: float) -> void:
	var gap: float = guest.distance_to(point)
	_tired = maxf(0, _tired - delta)
	if _panic > 0:
		_panic -= delta
		_crawl(_aim, 4.6, delta, paths)
		if _panic <= 0:
			_tired = 2.4
		return
	if gap < 6.5 and rush > 4.6 and _tired <= 0:
		var away: Vector2 = guest.direction_to(point) if gap > 0.1 else Vector2.RIGHT
		_aim = point + away * 5.5
		if _aim.distance_to(home) > TETHER:
			_aim = home + away.orthogonal() * 3.0
		_panic = 1.5
		return
	_stroll(delta, paths, 0.7)


func _stroll(delta: float, paths: RiverPaths, speed: float) -> void:
	if _rest > 0:
		_rest -= delta
		return
	if _crawl(_aim, speed, delta, paths):
		_rest = 1.2 + fposmod(_age * 3.7, 2.0)
		_aim = home + Vector2.from_angle(_age * 5.1) * round_size * 0.6


func _busy(delta: float, paths: RiverPaths) -> void:
	# A short stop at every third corner gives the visitor a chance.
	if _rest > 0:
		_rest -= delta
		return
	if _crawl(_aim, 3.1, delta, paths):
		_tired += 1
		_rest = 1.7 if int(_tired) % 3 == 0 else 0.0
		_aim = home + Vector2.from_angle(_tired * TAU * 0.4) * round_size


func _sly(delta: float, paths: RiverPaths, guest: Vector2) -> void:
	# It looks around for three seconds and hides for two and a half.
	var hidden: bool = fposmod(_age, 5.6) > 3.1
	if guest.distance_to(point) > 14:
		hidden = false
	buried = move_toward(buried, 1.0 if hidden else 0.0, delta * 2.6)
	if buried < 0.05:
		_stroll(delta, paths, 0.5)
