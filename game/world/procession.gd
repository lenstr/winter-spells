class_name Procession
extends Node3D

signal completed
signal selected(id: String)
const DURATIONS: Dictionary[StringName, float] = {
	&"opening": INF,
	&"waiting": INF,
	&"arrival": 2.36,
	&"choice": INF,
	&"decision": 1.94,
	&"stand": 0.68,
	&"walk": 3.03,
	&"settle": 0.62,
	&"farewell": 2.6
}
var hall: SortingStage
var magic: SortingMagic
var hero_turn: int = -1
var preview: int = 0
var _focus: FocusLens
var _tutors: Array[SchoolActor] = []
var _pupils: Array[SchoolActor] = []
var _names: Array[String] = []
var _facing: Array[float] = []
var state: StringName = &"opening"
var turn: int = 0
var elapsed: float = 0.0
var time: float = 0.0
var order: Array[int] = []
var _seats: Array[int] = []
var _paths: Array[Curve3D] = []
var _table: Array[Vector3] = []
var _pet: SchoolActor
var _hero: SchoolActor
var _cast: Array[SchoolActor]
var _hat: Node3D
var _camera: Camera3D
var _effects: Conjuring
var _audio: Soundscape
var _save: Progress
var _restore: bool = false
var _last_eye: Vector3
var _last_aim: Vector3


func start(stage: Stage) -> void:
	var site: SortingSite = stage.court.get_node("Distribution")
	hall = site.setting.instantiate() as SortingStage
	add_child(hall)
	hall.global_transform = site.global_transform
	magic = SortingMagic.new()
	add_child(magic)
	magic.setup(hall)
	_hat = hall.hat
	_effects = stage.effects
	_effects.show_wand = false
	_audio = stage.sound
	_camera = stage.camera
	_focus = stage.lens
	_save = stage.save
	_pet = stage.traveller.pet
	stage.traveller.show_pet()
	_pet.pace = 0
	_pet.swimming = 0
	_pet.global_position = hall.companion.global_position
	_pet.global_rotation = hall.companion.global_rotation
	stage.traveller.restore()
	_hero = stage.traveller.hero
	_cast = stage.people
	for person: SchoolActor in _cast:
		person.hide()
		person.greet = 0.0
		person.resting = 0.0
		person.pace = 0.0
		person.seated = 0.0
	for child: Node in hall.tutors.get_children():
		var marker: WorldAnchor = child as WorldAnchor
		var teacher: SchoolActor = _cast[marker.index]
		teacher.show()
		teacher.global_position = marker.global_position
		teacher.global_rotation = marker.global_rotation
		_tutors.append(teacher)
	_assign(stage.pupils)
	advance(0)


## Classmates with a house in the school register always join that house.
func _assign(school: Classmates) -> void:
	var pool: Array[int] = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]
	for child: Node in hall.queue.get_children():
		var member: Pupil = school.find((child as WorldAnchor).index)
		if member and (child as WorldAnchor).kind != WorldAnchor.Kind.SPAWN:
			pool.erase(member.entry.house)
	pool.shuffle()
	var counts: Array[int] = [0, 0, 0, 0]
	for child: Node in hall.queue.get_children():
		var marker: WorldAnchor = child as WorldAnchor
		var i: int = _pupils.size()
		_table.append(Vector3.ZERO)
		_paths.append(null)
		_facing.append(0.0)
		if marker.kind == WorldAnchor.Kind.SPAWN:
			hero_turn = i
			_pupils.append(_hero)
			_names.append(_save.hero_name())
			order.append(-1)
			_seats.append(0)
			continue
		_pupils.append(_cast[marker.index])
		_names.append(str(School.inhabitants[marker.index].name))
		var known: Pupil = school.find(marker.index)
		var house: int = known.entry.house if known else pool.pop_back()
		counts[house] += 1
		order.append(house)
		_seats.append(counts[house])
		_prepare_path(i)


func _prepare_path(i: int) -> void:
	var table: SortingTable = hall.tables[order[i]]
	var place: Marker3D = table.place(_seats[i])
	var point: Vector3 = place.global_position
	var bearing: Vector3 = point - hall.chair.global_position
	_table[i] = point
	_facing[i] = atan2(bearing.x, bearing.z) if i == hero_turn else place.global_rotation.y
	_paths[i] = table.path(hall.stand.global_position, _seats[i])


func current_name() -> String:
	return _names[turn]


func _enter(next: StringName) -> void:
	state = next
	elapsed = 0.0
	match state:
		&"arrival":
			_audio.play("lift", 0.67, 1)
		&"decision":
			var id: String = School.HOUSES[order[turn]]
			_audio.speak(id)
			_audio.play("star", 0.32, 1.14)
			var color: Color = School.color(School.house(id).tint)
			for side: float in [-0.91, 0.91]:
				var point: Vector3 = hall.chair.to_global(Vector3(side, 1.53, 0))
				_effects.burst(point, color, 66, 1.56, 1.96, 0.47)
			_effects.burst(
				hall.chair.to_global(Vector3(0, 2.1, 0)), Color("ffc45a"), 43, 1.1, 1.68, 0.45
			)
		&"farewell":
			_audio.play("seal")


func invite() -> void:
	if turn < hero_turn or state == &"waiting":
		turn = hero_turn
		_enter(&"arrival")


func act() -> void:
	if state == &"opening" or state == &"waiting":
		_enter(&"arrival")


func choose(index: int) -> void:
	if state != &"choice" or index < 0 or index >= 4:
		return
	order[turn] = index
	_prepare_path(turn)
	_save.house = School.HOUSES[index]
	_save.attended = true
	selected.emit(_save.house)
	_enter(&"decision")


func finish() -> void:
	if state == &"done":
		return
	state = &"done"
	_focus.focus(0.0)
	_effects.show_wand = true
	_audio.silence()
	_save.attended = true
	_hero.seated = 0
	for person: SchoolActor in _cast:
		person.greet = 0
		person.seated = 0
		person.target = Vector3.INF
	completed.emit()


func _next() -> void:
	match state:
		&"arrival":
			_enter(&"choice" if turn == hero_turn else &"decision")
		&"decision":
			_enter(&"stand")
		&"stand":
			_enter(&"walk")
		&"walk":
			_enter(&"settle")
		&"settle":
			if turn == _pupils.size() - 1:
				_enter(&"farewell")
			else:
				turn += 1
				_enter(&"waiting" if turn == hero_turn else &"arrival")
		&"farewell":
			finish()


func advance(delta: float) -> void:
	elapsed += delta
	time += delta
	if elapsed >= DURATIONS[state]:
		_next()
		if state == &"done":
			return
	var cheer: float = 0
	if state == &"decision":
		cheer = smoothstep(0, 0.35, elapsed) * (1 - smoothstep(1.35, 1.94, elapsed))
	elif state == &"farewell":
		cheer = 1 - smoothstep(1.3, 2.6, elapsed)
	for i: int in range(_tutors.size()):
		var teacher: SchoolActor = _tutors[i]
		var welcome: float = 1.0 - smoothstep(0.7, 1.58, time) if i == 0 else 0.0
		teacher.greet = maxf(cheer, welcome)
		teacher.target = hall.chair.global_position + Vector3.UP * 1.37
		teacher.animate(delta)
	for i: int in range(_pupils.size()):
		var person: SchoolActor = _pupils[i]
		person.show()
		person.greet = cheer if i < turn else 0.0
		_pupil(person, i, delta)
	_pet.animate(delta)
	var subject: SchoolActor = _pupils[turn]
	var lift: float = _fit_hat(subject)
	_lens(subject.global_position)
	var selected_house: int = -1
	if state == &"choice":
		selected_house = preview
	elif state in [&"decision", &"stand", &"walk", &"settle"]:
		selected_house = order[turn]
	magic.sample(time, lift, selected_house, _camera)


func _pupil(actor: SchoolActor, index: int, delta: float) -> void:
	var last: Vector3 = actor.global_position
	var waiting: bool = state in [&"opening", &"waiting"]
	var centre: Vector3 = hall.chair.global_position
	actor.seated = 0
	actor.target = Vector3.INF
	if index < turn or state == &"farewell":
		actor.global_position = _table[index]
		actor.rotation.y = _facing[index]
		actor.seated = 1
		actor.target = centre + Vector3.UP * 1.37
	elif index > turn or waiting:
		var shift: float = 0.0 if waiting else 1.0
		if state == &"arrival":
			shift = School.smooth(0.51, 1.57, elapsed)
		actor.global_position = hall.waiting(index - turn - shift)
		var heading: Vector3 = actor.global_position - centre
		actor.rotation.y = lerp_angle(
			atan2(heading.x, heading.z), hall.global_rotation.y - 0.092, sin(shift * PI)
		)
	elif state == &"walk" or state == &"settle":
		_walk(actor, index)
	else:
		_sit(actor, index)
	var speed: float = last.distance_to(actor.global_position) / maxf(delta, 0.001)
	actor.pace = minf(1.0, speed / 4.5) * (1 - actor.seated) if delta else 0.0
	actor.animate(delta)


func _walk(actor: SchoolActor, index: int) -> void:
	var path: Curve3D = _paths[index]
	var u: float = 1.0 if state == &"settle" else elapsed / DURATIONS[&"walk"]
	var t: float = u - 0.134 * sin(TAU * u)
	var step: float = path.get_baked_length() * t
	actor.global_position = path.sample_baked(step, true)
	var tangent: Vector3 = path.sample_baked(step + 0.07) - path.sample_baked(step - 0.07)
	var heading: float = atan2(-tangent.x, -tangent.z)
	var start: float = hall.stand.global_rotation.y
	actor.rotation.y = lerp_angle(start, heading, School.smooth(0, 0.106, t))
	actor.rotation.y = lerp_angle(actor.rotation.y, _facing[index], School.smooth(0.89, 1, t))
	if state == &"settle":
		actor.seated = School.smooth(0, DURATIONS[&"settle"], elapsed)


func _sit(actor: SchoolActor, index: int) -> void:
	var arrival: bool = state == &"arrival"
	var entry: float = School.smooth(0, 1.04, elapsed) if arrival else 1.0
	actor.seated = 1
	if state == &"stand":
		actor.seated = 1 - School.smooth(0.21, 0.68, elapsed)
	elif arrival:
		actor.seated = School.smooth(0.99, 1.56, elapsed)
	var seat: Marker3D = hall.hero_position if index == hero_turn else hall.pupil_position
	var step: Vector3 = hall.waiting(0).lerp(hall.stand.global_position, entry)
	actor.global_position = step.lerp(seat.global_position, actor.seated)
	var turn_in: float = School.smooth(0.64, 1.28, elapsed) if arrival else 1.0
	actor.rotation.y = lerp_angle(
		hall.chair.global_rotation.y - 0.74, seat.global_rotation.y, turn_in
	)


func _fit_hat(actor: SchoolActor) -> float:
	var up: float = 1.0 if state in [&"choice", &"decision", &"stand"] else 0.0
	var fit: float = up
	if state == &"arrival":
		up = School.smooth(0.22, 0.98, elapsed)
		fit = School.smooth(1.54, 2.27, elapsed)
	elif state == &"stand":
		fit = 1 - School.smooth(0, 0.44, elapsed)
	elif state == &"walk":
		up = 1 - School.smooth(0.02, 0.91, elapsed)
	var held: Vector3 = hall.cushion.global_position.lerp(hall.hover.global_position, up)
	var head: Vector3 = actor.joint(&"head", Vector3(0, 0.17, 0))
	_hat.global_position = held.lerp(head, fit)
	_hat.rotation.z = 0.16 * sin(time * 4.3) * up * (1 - fit)
	if state == &"decision":
		var speech: float = sin(minf(1, elapsed / 1.26) * PI)
		_hat.rotation.z += 0.056 * speech * sin(time * 12.7)
		_hat.position.y += speech * (0.075 + 0.052 * sin(elapsed * 17))
	return up


func _lens(at: Vector3) -> void:
	var aspect: float = _camera.get_viewport().get_visible_rect().size.aspect()
	var desktop: bool = aspect > 1.15
	var tangent: float = tan(deg_to_rad(_camera.fov * 0.5))
	var reach: float = clampf(7.72 / (tangent * aspect), 9.12, 19.5)
	var lift: float = maxf(0, reach - 13.5)
	var drift: float = 0.42 * sin(time * 0.28)
	var eye: Vector3 = hall.wide.position + Vector3(drift, 0, reach - 9.12 - 0.72 * lift)
	var aim: Vector3 = hall.welcome.position
	if not desktop:
		eye.y += 2.05 + 1.3 * lift
		aim.y += 0.37 + 0.79 * lift
	var span: float = 3.28 if desktop else maxf(5.85, 2.7 / aspect)
	var x: float = span * aspect * 0.202 if turn == hero_turn and desktop else 0.0
	var portrait: Vector3 = hall.portrait.position + Vector3.RIGHT * x
	var detail: Vector3 = hall.close.position
	detail.x += x + drift * 0.36 if turn == hero_turn else 0.9 + drift
	detail.z += span / (2 * tangent) - 3.084
	if not desktop:
		portrait.y += 0.25 - span * 0.218 if turn == hero_turn else 0.01
	var close: float = 1.0 if state in [&"decision", &"choice"] else 0.0
	if state == &"arrival":
		close = School.smooth(0.26, 2.18, elapsed)
	elif state == &"stand":
		close = 1 - School.smooth(0, 1.08, elapsed)
	eye = eye.lerp(detail, close)
	aim = aim.lerp(portrait, close)
	if state in [&"stand", &"walk", &"settle"]:
		var t: float = (
			0.0 if state == &"stand" else elapsed / DURATIONS[&"walk"] if state == &"walk" else 1.0
		)
		var actor: Vector3 = hall.chair.to_local(at)
		var side: float = signf(actor.x)
		var pull: float = School.smooth(0, 0.68, elapsed) if state == &"stand" else 1.0
		var distance: float = (
			hall.table_view.position.x + (4.02 if desktop else 5.7) / (2 * tangent) - 3.78
		)
		var z: float = (
			actor.z + hall.table_view.position.z * (1 - 2 * School.smooth(0.28, 2.13, actor.z))
		)
		var table_eye: Vector3 = Vector3(actor.x - side * distance, hall.table_view.position.y, z)
		eye = eye.lerp(hall.follow.position, pull)
		eye = eye.lerp(table_eye, School.smooth(0.12, 0.94, t))
		aim = aim.lerp(hall.portrait.position + Vector3(0, 0.04, -0.21), pull)
		aim = aim.lerp(Vector3(actor.x - side * 0.66, 1.29, actor.z), School.smooth(0, 0.74, t))
		_last_eye = eye
		_last_aim = aim
		_restore = true
	elif _restore:
		var length: float = 1.35 if state in [&"waiting", &"farewell"] else 0.98
		var weight: float = School.smooth(0, length, elapsed)
		eye = _last_eye.lerp(eye, weight)
		aim = _last_aim.lerp(aim, weight)
		_restore = weight < 1 and state not in [&"choice", &"opening", &"decision"]
	_camera.global_position = hall.chair.to_global(eye)
	_camera.look_at(hall.chair.to_global(aim))
	_focus.focus(span / (2 * tangent), close * 0.68)
