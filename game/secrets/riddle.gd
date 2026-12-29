@tool
class_name SecretRiddle
extends Node3D

## A lock that is opened by a faculty's own skill. The scene owns the layout.
## Each local player has a separate copy together with the rest of the world.
## Local -Z faces the hidden passage and the floor lies at Y = 0.
signal solved

enum State { IDLE, PLAYING, READY, OPEN }
## Shown once when the player first comes close.
@export_multiline var invitation: String = ""
## Seconds without progress before a clearer hint.
@export_range(4, 60, 0.5) var patience: float = 14.0
## Footprint of the lock in local XZ. It also bounds the hints.
@export var area: Rect2 = Rect2(-3.3, 1, 6.6, 6.5)

var state: State = State.IDLE
var guest: SecretVisitor
var time: float = 0
var sparks: Glints
var _idle: float = 0
var _greeted: bool = false
var _dwell: float = 0


func setup(visitor: SecretVisitor) -> void:
	guest = visitor
	sparks = Glints.new()
	sparks.setup(180, 1.55, 0.5)
	add_child(sparks)
	reset()


func contains(point: Vector3) -> bool:
	var local: Vector3 = to_local(point)
	return absf(local.y) < 2.5 and area.has_point(Vector2(local.x, local.z))


func inside() -> bool:
	return contains(guest.feet())


## Hero's feet in the coordinates of the lock.
func footing() -> Vector3:
	return to_local(guest.feet())


## Turn from facing the door, positive to the left like the traveller's yaw.
func bearing() -> float:
	return angle_difference(global_rotation.y, guest.yaw())


func advance(delta: float) -> void:
	time += delta
	if state in [State.PLAYING, State.READY]:
		_idle += delta
		if _idle > patience and inside():
			_idle = 0
			var clue: String = nudge()
			if clue:
				say(clue, 5.0)
	sparks.begin()
	_animate(delta)
	sparks.end()


## Wait until the name of the place has faded from the same line.
func greet(delta: float) -> void:
	_dwell += delta
	if not _greeted and state != State.OPEN and _dwell > 1.9:
		_greeted = true
		if invitation:
			say(invitation, 5.2)


func say(text: String, seconds: float = 3.4) -> void:
	guest.say(text, seconds)


func progress() -> void:
	_idle = 0
	_greeted = true


func reset() -> void:
	state = State.IDLE
	_greeted = false
	_dwell = 0
	_idle = 0
	_restore()


func complete() -> void:
	state = State.OPEN
	_idle = 0
	solved.emit()


func chime(pitch: float, volume: float = 0.6) -> void:
	guest.play("bell", volume, pitch / 2033.0)


## Text of the main button, empty when there is nothing to do here.
func hint() -> String:
	return ""


## A finite cursor means a pointed cast. Return false to let it fly on.
func use(_cursor: Vector2 = Vector2.INF) -> bool:
	return false


## True when the riddle, not the familiar door, should get the button.
func urgent() -> bool:
	return state == State.READY


func nudge() -> String:
	return ""


func _animate(_delta: float) -> void:
	pass


func _restore() -> void:
	pass


## Screen distance to a fixture, in the same units as the touch target.
func aimed(point: Vector3, radius: float, cursor: Vector2) -> bool:
	return on_target(guest.camera(), point, radius, cursor)


static func on_target(camera: Camera3D, point: Vector3, radius: float, cursor: Vector2) -> bool:
	if cursor == Vector2.INF:
		return true
	if camera.is_position_behind(point):
		return false
	var height: float = camera.get_viewport().get_visible_rect().size.y
	var range_y: float = (
		2 * camera.global_position.distance_to(point) * tan(deg_to_rad(camera.fov) * 0.5)
	)
	return (
		cursor.distance_to(camera.unproject_position(point))
		< maxf(28, radius * height / maxf(0.1, range_y))
	)
