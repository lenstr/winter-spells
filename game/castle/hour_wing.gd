class_name HourWing
extends Node3D

## Beyond the clock the school has its own survey. Only walkers enter.
## Each viewport keeps its own residents, games, collected lights and route.
const CLOCK_REACH: float = 2.85
const CHIMES: Array[int] = [0, 1, 2, 0, 1, 2]
var active: bool = false
var near_gate: bool = false
var room: int = HourPlan.ENTRY
var games := HourGames.new()
var people := HourPeople.new()
var reading := ReadingRooms.new()
var _world: Stage
var _survey: SchoolPaths
var _school: SchoolPaths
var _access: int
var _valley: bool
var _portal: Node3D
var _minute: MeshInstance3D
var _inside := Node3D.new()
var _halls: Array[NorthPlan.Room] = []
var _rooms: Dictionary[int, Node3D] = {}
var _clocks: Dictionary[int, Node3D] = {}
var _at_exit: bool = false
var _by_clock: bool = false
var _framing: float = 0
var _chimes: int = 0
var _next_note: float = 0


func setup(stage: Stage) -> void:
	_world = stage
	reading.hide()
	add_child(reading)
	add_child(_inside)
	_inside.hide()
	_inside.add_child(games)
	games.setup(stage)
	games.completed.connect(_complete)


func approach() -> void:
	var hero: Traveller = _world.traveller
	near_gate = false
	if hero.paths != _world.context.paths or _world.flight.active or _world.rail.away():
		return
	if not reading.paths and hero.point.distance_squared_to(LibraryLoft.CENTRE) < 64:
		if hero.paths.zone(hero.point, hero.secret_mask) == "library_stair":
			reading.prepare()
	if LibraryLoft.at_door(hero):
		_from_school()
		reading.arrive(hero, false)
		_world.advice.emit("", 0)
		return
	var gate: Vector2 = hero.paths.passage
	var gap: Vector2 = hero.point - gate
	if gap.length_squared() > 19 * 19:
		if _portal:
			_portal.hide()
		return
	if not _portal:
		var at := Vector3(gate.x, HourPlan.HEIGHT, gate.y - 1.06)
		_portal = HourClock.gate(self, at, 0, false)
		_minute = HourClock.guide(_portal)
	_portal.show()
	(_portal.get_node("Halo") as Node3D).rotation.z = -_world.time * 0.21
	_minute.visible = 5 in _world.save.minutes
	if _minute.visible:
		var phase: float = _world.time * 1.7
		_minute.position = Vector3(0.82 * sin(phase * 0.49), 2.28 + 0.19 * cos(phase), 0.27)
		_minute.rotation = Vector3(0, clampf(gap.x, -1.1, 1.1), 0.18 * cos(phase))
	near_gate = (
		absf(gap.x) < 1.31
		and hero.paths.zone(hero.point, hero.secret_mask) == "keep_passage"
	)
	# Crossing from one gallery to the other must never take the player
	# away from the flying minute. Only walking into the face opens it.
	if near_gate and gap.y < -0.65 and hero.velocity.y < -0.65:
		_enter_halls()


func _build(index: int) -> void:
	var hall: NorthPlan.Room = _halls[index]
	var root := Node3D.new()
	root.name = hall.title
	root.position = Vector3(hall.at.x, HourPlan.HEIGHT, hall.at.y)
	_inside.add_child(root)
	_rooms[index] = root
	HourArt.build(root, hall)
	_clocks[index] = HourClock.marker(root, hall)
	people.populate(root, hall)
	if index == HourPlan.ENTRY:
		var door: Node3D = HourClock.gate(root, Vector3(0, 0, 8.5), PI, false)
		door.scale = Vector3.ONE * 1.42
	elif index == HourPlan.READING:
		HourClock.gate(root, Vector3(0, 0, -8.5), 0, true)


## On the first frame after passing through a wall, the room straight
## ahead must already be visible through its arch. The rest can wait.
func _arrival(index: int, from_north: bool) -> void:
	var side: int = -1 if from_north else 1
	var forward: int = NorthPlan.SOUTH if from_north else NorthPlan.NORTH
	var id: int = index
	while id >= 0 and id < _halls.size():
		if not _rooms.has(id):
			_build(id)
		if (_halls[id].doors & forward) == 0:
			break
		id += side * HourPlan.COLUMNS


func _stream(hero: Traveller) -> void:
	var next: int = -1
	var closest: float = INF
	for hall: NorthPlan.Room in _halls:
		var gap: Vector2 = (hero.point - hall.at).abs()
		var distance: float = gap.length_squared()
		# Consecutive doors share a sightline along a whole row.
		var aligned: bool = minf(gap.x, gap.y) < HourPlan.SPAN * 0.62
		if _rooms.has(hall.id):
			_rooms[hall.id].visible = aligned or distance < 38 * 38
		elif distance < closest and (aligned or distance < 35 * 35):
			closest = distance
			next = hall.id
	if next >= 0:
		_build(next)
	for id: int in _rooms:
		if not _rooms[id].visible:
			continue
		HourArt.animate(_rooms[id], _world.time + id)
		var marker: Node3D = _clocks[id]
		marker.visible = games.room != id
		(marker.get_node("Light") as Node3D).visible = id in _world.save.hour_lights
		HourClock.animate(marker, _world.time + id, hero.hero.position)


## Both entrances share the school return state. Crossing the secret wall
## or walking back through it must not overwrite that state.
func _from_school() -> void:
	var hero: Traveller = _world.traveller
	_school = hero.paths
	_access = hero.secret_mask
	_valley = _world.valley.visible
	_world.valley.hide()
	_world.north.hide()
	_world.spire.hide()
	_world.target = -1
	_world.reachable.clear()
	active = true
	near_gate = false


func _enter_halls() -> void:
	var from_library: bool = reading.visible
	if from_library:
		reading.hide()
	else:
		_from_school()
	if not _survey:
		_survey = HourPlan.survey()
		for index: int in range(HourPlan.NAMES.size()):
			_halls.append(HourPlan.hall(index))
	var hero: Traveller = _world.traveller
	hero.paths = _survey
	_inside.show()
	var id: int = HourPlan.READING if from_library else HourPlan.ENTRY
	var side: int = -1 if from_library else 1
	_arrival(id, from_library)
	hero.controls.clear()
	hero.place(_halls[id].at + Vector2.DOWN * side * 3.3, PI if from_library else 0.0)
	advance(0)
	_world.sound.play("moonray", 0.82)
	_world.advice.emit("Палаты времени · Подойди к крылатым часам в любом из 20 залов", 4.7)


func _close_halls() -> void:
	games.stop()
	_chimes = 0
	people.clear()
	_inside.hide()


func leave() -> void:
	if not active:
		return
	_close_halls()
	active = false
	_world.valley.visible = _valley
	_world.north.show()
	_world.spire.show()
	var hero: Traveller = _world.traveller
	hero.paths = _school
	hero.secret_mask = _access
	if reading.visible:
		reading.hide()
		hero.place(LibraryLoft.return_point(), PI)
		_world.advice.emit("", 0)
	else:
		hero.controls.clear()
		hero.place(_school.passage, PI * 0.5)
		_world.advice.emit(hero.location, 2.1)
		_world.sound.play("moonray", 0.76)


func advance(delta: float) -> void:
	var walker: Traveller = _world.traveller
	if reading.visible:
		if ReadingRooms.by_stairs(walker.point):
			leave()
		elif ReadingRooms.behind_banner(walker.point):
			_enter_halls()
		else:
			reading.advance(walker.point)
		return
	var zone: String = walker.paths.zone(walker.point)
	room = zone.trim_prefix("hour").to_int()
	if games.active and games.room != room:
		games.stop()
	var local: Vector2 = walker.point - _halls[room].at
	_at_exit = room == HourPlan.ENTRY and walker.point.distance_to(HourPlan.EXIT) < 2.35
	if _at_exit and local.y > 8.06:
		leave()
		return
	if room == HourPlan.READING and absf(local.x) < 1.15 and local.y < -8.06:
		_close_halls()
		walker.controls.clear()
		reading.arrive(walker, true)
		_world.advice.emit(walker.location, 1.6)
		_world.sound.play("moonray", 0.76)
		return
	_by_clock = local.distance_to(_halls[room].focus) < CLOCK_REACH
	if games.active and _framing > 0:
		_frame_game(walker, local, delta)
	if _chimes > 0 and _world.time >= _next_note:
		_next_note = _world.time + 0.41
		var note: int = CHIMES[CHIMES.size() - _chimes]
		_chimes -= 1
		_world.sound.play("bell", 0.5, Soundscape.PITCH[note] / 2033.0)
		_world.effects.celebrate(walker.hero.position + Vector3.UP)
	_stream(walker)
	games.advance(delta)
	people.advance(walker.hero.position, _world.time, delta)


## The clock often faces a corner. Turn towards the playing floor once,
## yielding immediately if the player steers or turns the camera.
func _frame_game(walker: Traveller, local: Vector2, delta: float) -> void:
	if walker.controls.look().length() > 0.05 or walker.controls.movement().length() > 0.05:
		_framing = 0
		return
	_framing -= delta
	walker.yaw = rotate_toward(walker.yaw, atan2(local.x, local.y), delta * 4.2)
	walker.tilt = move_toward(walker.tilt, -0.52, delta * 1.1)


func hint() -> String:
	if reading.visible:
		return ""
	if near_gate:
		return "Войти в Палаты времени"
	if _at_exit:
		return "Под лестницу"
	if games.active:
		return ""
	if _by_clock:
		return HourGames.title(room)
	return people.hint()


func progress() -> String:
	if reading.visible:
		return "Верхняя библиотека"
	if games.active:
		return games.progress()
	return "%s · Огни %d из 20" % [HourPlan.TIMES[HourPlan.row(room)], _world.save.hour_lights.size()]


func use(player: PlayerScreen) -> void:
	if reading.visible:
		return
	if near_gate:
		_enter_halls()
	elif _at_exit:
		leave()
	elif not games.active:
		if _by_clock:
			_world.traveller.cancel()
			games.start(_halls[room])
			_framing = 0.82
		else:
			people.speak(player)


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if reading.visible:
		return false
	if not games.active and people.tap(_world.camera, cursor):
		people.speak(player)
		return true
	if not _at_exit and (games.active or not _by_clock):
		return false
	var point: Vector3 = _clocks[room].global_position + Vector3.UP * 1.63
	if _at_exit:
		point = Vector3(HourPlan.EXIT.x, HourPlan.HEIGHT + 2.1, HourPlan.EXIT.y)
	var relative: Vector3 = point - _world.camera.global_position
	var ray: Vector3 = _world.camera.project_ray_normal(cursor)
	if relative.dot(ray) <= 0 or relative.cross(ray).length() > 1.21:
		return false
	use(player)
	return true


func _complete(id: int) -> void:
	_world.sound.play("seal", 0.8)
	_world.effects.celebrate(_world.traveller.hero.position)
	var lights: Array[int] = _world.save.hour_lights
	if id in lights:
		_world.advice.emit("Снова получилось! Этот огонь уже горит.", 2.8)
		return
	lights.append(id)
	_world.context.ledger.store()
	var text: String = "Зажжён огонь · %d из 20" % lights.size()
	if lights.size() == 5:
		text = "Пять огней! Теперь карта переносит тебя в зажжённые залы."
	elif lights.size() == 20:
		text = "Все 20 огней горят! Прислушайся к бою часов."
		_chimes = CHIMES.size()
		_next_note = _world.time + 0.4
	_world.advice.emit(text, 4.0)


func guide(id: int) -> void:
	if id < 0 or id >= _halls.size():
		return
	games.stop()
	var hall: NorthPlan.Room = _halls[id]
	var at: Vector2 = hall.at + hall.focus * 0.62
	_world.traveller.guide("hour%d" % id, hall.title, at, atan2(-hall.focus.x, -hall.focus.y))


func guide_exit() -> void:
	games.stop()
	_world.traveller.guide("hours-exit", "Под лестницу", HourPlan.EXIT + Vector2.UP * 1.5, PI)


func visit(id: int) -> void:
	var lit: Array[int] = _world.save.hour_lights
	if lit.size() < 5 or id not in lit:
		return
	games.stop()
	_world.traveller.place(_halls[id].at + Vector2.DOWN * 3)
	advance(0)
	_world.sound.play("moonray", 0.8)


func command(player: PlayerScreen, key: String, action: String) -> bool:
	match action:
		"map", "atlas", "journal", "journal_card", "schedule", "calendar", "hour-map":
			_world.close_talk()
			if reading.visible:
				reading.directory(player.menu, _world.traveller.location)
			else:
				HourChart.new(player, room)
		"reading-stair", "reading-room":
			if reading.visible and player.menu.has_action(key):
				player._close()
				reading.guide(_world.traveller, key)
		"hour-go":
			if player.menu.has_action(key):
				player._close()
				guide(key.get_slice("/", 1).to_int())
		"hour-leave":
			player._close()
			leave()
		"jump":
			_world.traveller.jump()
		"wind", "learn", "to", "school", "travel_day", "walk", "fly", "residence", "finale", "broom", "griffin":
			player._close()
			if reading.visible:
				player.ui.toast("К винтовой лестнице ведёт южная дверь Зала карт")
			else:
				player.ui.toast("Вернись под лестницу через карту или меню паузы")
		_:
			return false
	return true
