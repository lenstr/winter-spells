class_name SleeperCoach
extends RefCounted

## Each traveller has a private view of the same interior. Counterpart poses
## are supplied by Stage when both players occupy the coach.
const DURATION: float = 7.0
const IDLE: int = -2

var room: Campus
var paths: SchoolPaths
var window: PassingScenery
var seat: Compartment
var seated_time: float = 0
var prompt: bool = false
var arrived: bool = false
var destination: int = IDLE
var elapsed: float = 0
var _walker: Traveller
var _bench: Node3D
var _departure: Transform3D
var _origin: Transform3D
var _pet_start: Transform3D
var _seat_focus: Transform3D
var _position: Marker3D
var _pet: Marker3D
var _exit: SchoolTrigger
var _alight: SchoolTrigger
var _compartments: Array[SchoolTrigger] = []


func _init(world: Stage) -> void:
	_walker = world.traveller
	room = preload("res://game/scenes/coach.tscn").instantiate() as Campus
	world.add_child(room)
	window = room.get_node("За окном")
	for trigger: SchoolTrigger in room.triggers:
		match trigger.key:
			"train_exit":
				_exit = trigger
			"train_arrived":
				_alight = trigger
			"compartment":
				_compartments.append(trigger)
	paths = SchoolPaths.new(null, null, room)


func enter() -> void:
	room.show()
	prompt = false
	arrived = false
	destination = IDLE
	seat = null
	_walker.paths = paths
	return_to_aisle()


func return_to_aisle() -> void:
	var gate: Dictionary = paths.waypoints["coach_in"]
	_walker.place(SchoolPaths.flat(School.point(gate)), School.number(gate.angle))


func can_exit() -> bool:
	var marker: SchoolTrigger = _alight if arrived else _exit
	return not seat and marker.contains(_walker.hero.position)


func available_seat() -> Compartment:
	for link: SchoolTrigger in _compartments:
		if link.contains(_walker.hero.position):
			return link.get_parent() as Compartment
	return null


func sit() -> void:
	seat = available_seat()
	if not seat:
		return
	_bench = seat.bench(_walker.save.player)
	_position = _bench.get_node("Место")
	_pet = _bench.get_node("Спутник")
	var suffix: String = " вдвоём" if _walker.session.ledger.duo else ""
	var camera: Marker3D = _bench.get_node("Камера" + suffix)
	var target: Marker3D = _bench.get_node("Взгляд" + suffix)
	_seat_focus = camera.global_transform.looking_at(target.global_position, Vector3.UP)
	_departure = _walker.camera.transform
	_origin = _walker.hero.transform
	_pet_start = _walker.pet.transform
	_walker.restore()
	_walker.cancel()
	_walker.velocity = Vector2.ZERO
	_walker.hero.target = Vector3.INF
	_walker.air_time = 0
	_walker.jump_height = 0
	arrived = false
	seated_time = 0
	prompt = false


func stand() -> void:
	if seat:
		var aisle: Marker3D = seat.exit_marker()
		_walker.place(SchoolPaths.flat(aisle.global_position), aisle.global_rotation.y)
		seat = null
	prompt = false


func travel(stop: int) -> void:
	if seat and destination == IDLE:
		destination = stop
		elapsed = 0
		prompt = false


func alight() -> int:
	var stop: int = destination
	destination = IDLE
	seat = null
	prompt = false
	arrived = true
	return_to_aisle()
	return stop


func motion() -> float:
	if destination == IDLE:
		return 0
	return clampf(minf(elapsed, DURATION - elapsed) / 1.2, 0, 1)


func advance(delta: float, night: float) -> void:
	if not seat:
		_walker.walk(delta)
	else:
		var before: float = seated_time
		seated_time += delta
		if before < 1.12 and seated_time >= 1.12 and destination == IDLE:
			prompt = true
		if destination != IDLE:
			elapsed += delta
		_sitting(delta)
	window.advance(delta, motion(), night)


func _sitting(delta: float) -> void:
	var blend: float = smoothstep(0, 0.55, seated_time)
	var strength: float = motion()
	var lateral: float = clampf(_walker.controls.look().x, -1, 1) * 0.26
	var sway: float = strength * 0.012 * sin(elapsed * 5.7)
	var camera: Camera3D = _walker.camera
	var focus: Transform3D = _seat_focus.rotated_local(Vector3.UP, -lateral)
	focus.origin.y += sway
	camera.transform = _departure.interpolate_with(focus, smoothstep(0, 0.62, seated_time))
	camera.fov = lerpf(
		_walker.field_of_view(),
		53.0 if camera.get_viewport().get_visible_rect().size.x > 900 else 66.0,
		blend
	)
	var hero: SchoolActor = _walker.hero
	hero.transform = _origin.interpolate_with(_position.global_transform, blend)
	hero.position.y += 0.18 * sin(blend * PI)
	hero.seated = blend
	hero.pace = 0.16 * (1 - blend)
	hero.jump = 0
	hero.animate(delta)
	var pet: SchoolActor = _walker.pet
	pet.transform = _pet_start.interpolate_with(_pet.global_transform, blend)
	pet.pace = 0.36 * (1 - blend)
	pet.animate(delta)
	_walker.point = SchoolPaths.flat(hero.position)
	_walker.floor_y = 0


func guide(number: int) -> bool:
	if number == 0:
		var exit: Dictionary = paths.waypoints["coach_exit"]
		return _walker.guide(
			"coach_exit",
			str(exit.title),
			SchoolPaths.flat(School.point(exit)),
			School.number(exit.angle)
		)
	for link: SchoolTrigger in _compartments:
		var compartment: Compartment = link.get_parent() as Compartment
		if compartment.number == number:
			var spot: Marker3D = compartment.exit_marker()
			return _walker.guide(
				"coach_seat",
				"Купе №%d" % number,
				SchoolPaths.flat(spot.global_position),
				spot.global_rotation.y
			)
	return false
