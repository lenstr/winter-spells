class_name CrownTowers
extends Node3D

## Each player has their own current floor. The two sides of a stair
## overlap, so changing the survey does not move the hero or camera.
var active: bool = false
var level: int = 0
var _world: Stage
var _halls: CrownHalls
var fireflies: CrownFireflies = CrownFireflies.new()
var _school: SchoolPaths
var _surveys: Dictionary[int, SchoolPaths] = {}
var _destination: int = -1
var _near: int = -1
var _door: bool = false
var _previous_mask: int
var _valley_visible: bool


func setup(stage: Stage) -> void:
	_world = stage
	add_child(fireflies)
	hide()


func _floor(floor_index: int) -> void:
	level = floor_index
	for index: int in _surveys.keys():
		if absi(index - level) > 1:
			_surveys.erase(index)
	if not _surveys.has(level):
		_surveys[level] = CrownPlan.survey(level)
	_world.traveller.paths = _surveys[level]


func enter(floor_index: int, room: int) -> void:
	var walker: Traveller = _world.traveller
	if active or _world.flight.active:
		return
	if not _halls:
		_halls = CrownHalls.new()
		add_child(_halls)
		_halls.build()
	active = true
	_world.north.hide()
	_world.spire.hide()
	_valley_visible = _world.valley.visible
	_world.valley.hide()
	_school = walker.paths
	_previous_mask = walker.secret_mask
	_world.target = -1
	_world.reachable.clear()
	_floor(floor_index)
	var angle: float = PI if room < CrownPlan.COLUMNS else 0
	var offset := Vector2(3.35, -1.6 if room < CrownPlan.COLUMNS else 1.6)
	walker.controls.clear()
	walker.place(CrownPlan.centre(room) + offset, angle)
	show()
	advance()
	_world.sound.play("moonray", 0.82)
	_world.advice.emit("Десять башен · Голубые стрелки ведут вверх, золотые вниз", 4.4)


func leave(at: Vector2, angle: float) -> void:
	var walker: Traveller = _world.traveller
	fireflies.stop()
	active = false
	hide()
	_destination = -1
	_world.north.show()
	_world.spire.show()
	_world.valley.visible = _valley_visible
	walker.controls.clear()
	walker.paths = _school
	walker.secret_mask = _previous_mask
	walker.place(at, angle)
	_world.north.advance()
	_world.spire.advance()
	_world.sound.play("moonray", 0.79)


func courtyard() -> void:
	leave(CrownPlan.GATE + Vector2.LEFT * 3.3, PI / 2)


func _cross(walker: Traveller, column: int) -> void:
	var next: int = CrownPlan.adjacent(level, column)
	var along: float = (CrownPlan.CENTRE - walker.point.y) * signi(next - level)
	if next == level or along < 0.74:
		return
	_floor(next)
	walker.update_location()
	_world.sound.play("star", 0.28, 0.76 + level * 0.024)
	if _destination >= 0:
		guide(_destination)


func advance() -> void:
	var walker: Traveller = _world.traveller
	if not walker.destination:
		_destination = -1
	var zone: String = walker.paths.zone(walker.point)
	_near = -1
	_door = false
	if zone.begins_with("crown_link"):
		_cross(walker, zone.trim_prefix("crown_link").to_int())
	elif zone.begins_with("crown") and zone != "crown_view":
		var index: int = zone.trim_prefix("crown").to_int()
		var offset: Vector2 = walker.point - CrownPlan.centre(index)
		var frame := Vector2(0, -4.1 if index < CrownPlan.COLUMNS else 4.1)
		_door = offset.distance_to(frame) < 2.2 and not CrownHalls.caption(level, index).is_empty()
		if _door or offset.length() < 3.55:
			_near = index
	_halls.advance(_world, level)
	if fireflies.active:
		fireflies.advance()


func hint() -> String:
	if _near < 0 or fireflies.active:
		return ""
	if _door:
		return CrownHalls.caption(level, _near)
	if _near == CrownPlan.lantern(level):
		return "Выпустить светлячков"
	if level * CrownPlan.COUNT + _near in _world.save.crown_lights:
		return "Сыграть мелодию"
	return "Зажечь созвездие"


func progress() -> String:
	if fireflies.active:
		return fireflies.progress()
	return "Этаж %d · %d из %d" % [level + 1, _lit(), CrownPlan.COUNT]


func _lit() -> int:
	var found: int = 0
	for room: int in range(CrownPlan.COUNT):
		if level * CrownPlan.COUNT + room in _world.save.crown_lights:
			found += 1
	return found


func lift_open(index: int) -> bool:
	var id: int = index * CrownPlan.COUNT + CrownPlan.lantern(index)
	return id in _world.save.crown_lights


func lift(index: int) -> void:
	if not active or not lift_open(index):
		return
	fireflies.stop()
	_world.sound.play("lift", 0.7)
	_floor(index)
	_world.traveller.place(CrownPlan.centre(CrownPlan.lantern(index)))
	advance()
	_world.effects.celebrate(_world.traveller.hero.position + Vector3.UP)


func _through(room: int) -> void:
	var note: int = CrownPlan.note_room(level, room)
	if note >= 0:
		leave(SpirePlan.centre(note), 0)
	elif room == CrownPlan.school_door(level):
		var spot: Dictionary = _world.context.paths.stop(CrownPlan.CLASSES[level])
		leave(SchoolPaths.flat(School.point(spot)), School.number(spot.angle))
	else:
		courtyard()


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if fireflies.active:
		return fireflies.tap(cursor)
	if _near < 0:
		return false
	var at: Vector2 = CrownPlan.centre(_near)
	if _door:
		at.y += -4.1 if _near < CrownPlan.COLUMNS else 4.1
	var camera: Camera3D = _world.camera
	var point := Vector3(at.x, CrownPlan.height(level) + (2.0 if _door else 3.36), at.y)
	var relative: Vector3 = point - camera.global_position
	var ray: Vector3 = camera.project_ray_normal(cursor)
	if relative.dot(ray) <= 0 or relative.cross(ray).length() > 2:
		return false
	use(player)
	return true


func use(_player: PlayerScreen) -> void:
	if _near < 0 or fireflies.active:
		return
	if _door:
		_through(_near)
		return
	if _near == CrownPlan.lantern(level):
		_world.traveller.cancel()
		fireflies.release(_world, level)
		return
	light(_near)
	var found: int = _lit()
	var words: String = "На этаже зажжено %d из %d созвездий" % [found, CrownPlan.COUNT]
	if found == CrownPlan.COUNT:
		words = "Этаж %d сияет целиком!" % (level + 1)
		_world.sound.cue("jingle")
	_world.advice.emit(words, 3.3)


func light(index: int) -> void:
	var id: int = level * CrownPlan.COUNT + index
	var lights: Array[int] = _world.save.crown_lights
	if id not in lights:
		lights.append(id)
		_world.context.ledger.store()
	var point: Vector2 = CrownPlan.centre(index)
	_world.effects.celebrate(Vector3(point.x, CrownPlan.height(level) + 2.71, point.y))
	var tone: float = HighSpire.NOTES[index % 4]
	_world.sound.play("star", 0.92, tone)
	_world.sound.play("moonray", 0.37, tone * 1.23)


func guide(id: int) -> void:
	if id < 0 or id >= CrownPlan.COUNT * CrownPlan.STOREYS:
		return
	var walker: Traveller = _world.traveller
	var floor_index: int = floori(id / float(CrownPlan.COUNT))
	var room: int = id % CrownPlan.COUNT
	var goal: Vector2 = CrownPlan.centre(room)
	var facing: float = 0.0 if room < CrownPlan.COLUMNS else PI
	var title: String = CrownPlan.title(floor_index, room)
	var door: String = CrownHalls.caption(floor_index, room)
	if door:
		goal.y += -2.64 if room < CrownPlan.COLUMNS else 2.64
		title = door
	if floor_index != level:
		var step: int = signi(floor_index - level)
		var best: float = INF
		var towards: Vector2
		for col: int in CrownPlan.STAIRS:
			if CrownPlan.adjacent(level, col) != level + step:
				continue
			var stair := Vector2(CrownPlan.centre(col).x, CrownPlan.CENTRE - step * 2)
			var cost: float = walker.point.distance_to(stair) + 0.45 * goal.distance_to(stair)
			if cost < best:
				best = cost
				towards = stair
		goal = towards
		facing = 0.0 if step > 0 else PI
		title = "Этаж %d · %s" % [floor_index + 1, title]
	if walker.guide("crown-%d" % id, title, goal, facing):
		_destination = id
	else:
		_destination = -1
		_world.advice.emit("Выбери другую лестницу на плане башен", 3.0)


func command(player: PlayerScreen, action: String) -> bool:
	match action:
		"map", "atlas", "journal", "journal_card", "schedule", "calendar", "crown-map":
			CrownChart.new(player, self)
		"crown-leave":
			player._close()
			courtyard()
		"jump":
			_world.traveller.jump()
		"wind", "learn", "to", "school", "travel_day", "walk", "fly", "residence", "finale", "broom", "griffin":
			player._close()
			player.ui.toast("Из башен можно выйти через карту или меню паузы")
		_:
			return false
	return true
