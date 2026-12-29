class_name TownVisit
extends RefCounted

const STOPS: Array[PackedScene] = [
	preload("res://game/scenes/flowers.tscn"), preload("res://game/scenes/harbour.tscn")
]
var town: int = -1
var pending: SceneryQueue
var street: Campus
var paths: SchoolPaths
var _platform: SchoolTrigger
var _stage: Stage
var motions: Array[TownMotion] = []
var trip: TownTrip
var excursions: Array[TownTrip] = []
var sea: Tide
var butterflies: Array[Butterflies] = []


func _init(world: Stage) -> void:
	_stage = world


func approach(number: int) -> void:
	if number < 0 or number == town:
		pending = null
	elif not pending or pending.destination != number:
		pending = SceneryQueue.new(
			STOPS[number], number, School.SEASONS.find(_stage.traveller.season)
		)
	else:
		pending.warm(_stage, _stage.context)


func load_town(number: int) -> void:
	if town == number:
		return
	var began: int = Time.get_ticks_usec() if LoadTrace.streaming else 0
	if street:
		depart()
		_stage.locals.detach(street)
		street.queue_free()
	town = number
	if not pending or pending.destination != number:
		pending = SceneryQueue.new(
			STOPS[number], number, School.SEASONS.find(_stage.traveller.season)
		)
	street = pending.take()
	paths = pending.paths
	if not street.is_inside_tree():
		_stage.add_child(street)
	_stage.locals.attach(street)
	if not paths:
		paths = SchoolPaths.new(null, null, street, SchoolPaths.STEP)
	pending = null
	motions.clear()
	butterflies.clear()
	for node: Node in street.find_children("*", "Butterflies", true, false):
		butterflies.append(node as Butterflies)
	sea = null
	for piece: WorldPiece in street.pieces:
		if piece is TownMotion:
			motions.append(piece as TownMotion)
		elif piece is Tide:
			sea = piece as Tide
	trip = null
	excursions.clear()
	for node: Node in street.find_children("*", "TourRoute", true, false):
		var route: TourRoute = node as TourRoute
		if route.transport and route.entry and route.arrival:
			excursions.append(TownTrip.new(route, _stage.traveller, sea))
	if excursions:
		trip = excursions.front()
	for marker: SchoolTrigger in street.triggers:
		if marker.key == "town_board":
			_platform = marker
			break
	if LoadTrace.streaming:
		LoadTrace.asset("enter", street.name, began)


func show_town(number: int) -> void:
	load_town(number)
	street.show()
	street.set_season(School.SEASONS.find(_stage.traveller.season))
	_stage.lights.sync_scene(street)
	for door: SchoolDoor in street.doors:
		if not _stage.traveller.doors.has(door):
			_stage.traveller.doors.append(door)


func arrive(number: int) -> void:
	show_town(number)
	var point: Dictionary = paths.waypoints["alight"]
	_stage.traveller.paths = paths
	_stage.traveller.place(SchoolPaths.flat(School.point(point)), School.number(point.angle))
	_stage.notice.emit(RailJourney.NAMES[number + 1])


func depart() -> void:
	if trip:
		trip.return_home()
	if street:
		for door: SchoolDoor in street.doors:
			_stage.traveller.doors.erase(door)
		_stage.reflections.invalidate()
		street.hide()
		_stage.lights.sync_scene(street)


func touring() -> bool:
	return trip and trip.active


func use() -> bool:
	if not trip or trip.hint().is_empty():
		return false
	if trip.active:
		trip.return_home()
	else:
		trip.board()
		_stage.notice.emit(trip.route.title)
	_stage.sound.play("pages")
	return true


func hint() -> String:
	if trip and not trip.hint().is_empty():
		return trip.hint()
	if _platform and _platform.contains(_stage.traveller.hero.position):
		return _platform.caption
	return ""


func guide(id: String) -> bool:
	var marker: Dictionary = paths.site(id)
	if marker.is_empty():
		return false
	var target: Vector2 = SchoolPaths.flat(School.point(marker))
	return _stage.traveller.guide(id, str(marker.title), target, School.number(marker.angle))


func advance(delta: float) -> void:
	if touring():
		trip.advance(delta)
	else:
		if not _stage.in_dialogue() and not _stage.flight.active:
			_stage.traveller.walk(delta)
	animate()


func animate() -> void:
	for outing: TownTrip in excursions:
		if not outing.active:
			outing.route.idle(_stage.time)
			if not touring() and not outing.hint().is_empty():
				trip = outing
	street.animate(_stage.time)
	for flock: Butterflies in butterflies:
		flock.flap(_stage.time)
	for object: TownMotion in motions:
		if not touring() or object != trip.route.transport:
			object.animate(_stage.time)
		if object.movement == TownMotion.Movement.BEAM:
			var tower: WorldPiece = object.get_parent() as WorldPiece
			if tower and tower.fixtures:
				object.visible = _stage.context.lamp_on(tower.bulb_position(tower.fixtures[0]))
	if sea:
		sea.flow(_stage.time, _stage.context.dark(), _stage.ambiance.environment.fog_light_color)
		var gain: float = sea.mirror_gain(_stage.camera)
		_stage.reflections.draw_view(_stage.camera, sea, gain, _stage.save.economy, true)
