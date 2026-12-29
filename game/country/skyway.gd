class_name Skyway
extends RefCounted

## Scenery, walking and flying use the same local gates. Only an actual
## crossing changes the station or town. Looking at a town from the air
## does not teleport the second camera or move a passenger off a train.
const TITLES: Array[String] = ["Двор замка", "Цветогорье", "Лунная Гавань"]
const ICONS: Array[String] = ["academy", "spring", "boat"]
const START: int = -1
const PREVIEW_X: float = 44.0
const WARM_X: float = 24.0
const BAND_BUDGET_USEC: int = 2100
var landscape: Campus
var paths: CountryPaths
var _world: Stage
var _walker: Traveller
var _rail: RailJourney
var _river: ValleyRiver
var herds: Array[Pasture] = []
var houses: Array[Farmhouse] = []
var wheels: Array[TownMotion] = []
var _last_season: int = -1
var _visible: bool = false
var _requested: bool = false
var _addresses: PackedVector2Array = []
var _aviation: PackedVector2Array = []


func _init(world: Stage) -> void:
	_world = world
	_walker = world.traveller
	_rail = world.rail


func prepare() -> void:
	prime()
	_requested = true


## Resolve the terrain, gates and scale of each span once while opening
## the school. The scenery stays hidden and its sectors sleep until use.
func prime() -> void:
	if landscape:
		return
	var before: int = Time.get_ticks_usec() if LoadTrace.streaming else 0
	var template: PackedScene = load("res://game/scenes/country.tscn")
	landscape = template.instantiate() as Campus
	landscape.hide()
	_world.add_child(landscape)
	paths = CountryPaths.new(landscape, _world.context.paths)
	_world.locals.attach(landscape)
	_river = landscape.get_node("Река") as ValleyRiver
	for model: WorldPiece in landscape.pieces:
		if model is Pasture:
			herds.append(model as Pasture)
		elif model is Farmhouse:
			houses.append(model as Farmhouse)
		elif model is TownMotion:
			var sails: TownMotion = model
			wheels.append(sails)
	for stop: int in range(-1, 2):
		var places: SchoolPaths = _world.context.paths if stop == START else paths.town_paths(stop)
		_addresses.append(
			SchoolPaths.flat(
				School.point(
					places.site("yard") if stop == START else places.waypoints["walk_arrival"]
				)
			)
		)
		_aviation.append(SchoolPaths.flat(School.point(places.waypoints["landing"])))
	season_changed()
	if LoadTrace.streaming:
		LoadTrace.asset("country", "prepare", before)


func season_changed() -> void:
	if not landscape:
		return
	var next: int = School.SEASONS.find(_walker.season)
	if next != _last_season:
		_last_season = next
		landscape.set_season(next)
		_world.lights.sync_scene(landscape)


func available() -> bool:
	return not _rail.riding() and not _rail.in_station() and not _rail.visit.touring()


func take_paths() -> void:
	prepare()
	_walker.paths = paths
	_world.flight.paths = paths


## First surfacing after the escape. Leave the pupil beside the swim entry.
func come_ashore() -> void:
	take_paths()
	var landing: Marker3D = landscape.get_node("Выход из реки")
	_walker.place(SchoolPaths.flat(landing.global_position), landing.global_rotation.y)
	advance(0.0)


func river_route() -> bool:
	prepare()
	var bank: Marker3D = landscape.get_node("Выход из реки")
	var at: Vector3 = bank.global_position + Vector3.FORWARD * 4
	return hike(START, "river_bank", "Река у ферм", {"x": at.x, "z": at.z, "angle": 0.0})


func destination(stop: int) -> Vector2:
	return _aviation[stop + 1]


func nearest_stop(at: Vector2) -> int:
	if at.x < _aviation[1].x * 0.5:
		return START
	return 0 if at.x < (_aviation[1].x + _aviation[2].x) * 0.5 else 1


func road_stop(stop: int) -> Vector2:
	return _addresses[stop + 1]


func hike(
	stop: int, local_id: String = "", local_title: String = "", local_data: Dictionary = {}
) -> bool:
	if not available() or _world.flight.active or stop < START or stop > 1:
		return false
	take_paths()
	var at: Vector2 = (
		_addresses[stop + 1]
		if local_data.is_empty()
		else SchoolPaths.flat(School.point(local_data))
	)
	if _walker.point.distance_to(at) < 0.6:
		return false
	var id: String = "walk_" + str(stop) if local_id.is_empty() else local_id
	var label: String = TITLES[stop + 1] if local_title.is_empty() else local_title
	var heading: float = local_data.get("angle", 0.0)
	_walker.controls.clear()
	_walker.cancel()
	_walker.velocity = Vector2.ZERO
	if not _walker.guide(id, label, at, heading):
		return false
	_world.notice.emit("Пешком · " + label)
	return true


func fly(stop: int) -> bool:
	if not available() or stop < START or stop > 1 or _world.cup.playing:
		return false
	if (not _world.flight.active or _world.flight.eagle) and not _world.save.knows("griffin"):
		return false
	take_paths()
	var rider: Pilot = _world.flight
	if rider.field.confined or rider.race.active:
		return false
	if not rider.active and not rider.launch(false):
		return false
	return rider.travel(stop)


func _town_view(at: Vector2, part: int) -> void:
	var visit: TownVisit = _rail.visit
	var nearest: int = 0 if at.x < (_addresses[1].x + _addresses[2].x) * 0.5 else 1
	var gap: float = absf(at.x - _addresses[nearest + 1].x)
	_prepare_town(at, nearest)
	if gap < 246 or part == 2 or part == 4:
		if visit.town != nearest or not visit.street or not visit.street.visible:
			visit.show_town(nearest)
		paths.streets[nearest] = visit.paths
	elif visit.street and visit.street.visible and gap > 282:
		visit.depart()


func _prepare_town(at: Vector2, nearest: int) -> void:
	var visit: TownVisit = _rail.visit
	# Stagger scene activation even when two griffins fly together.
	var lead: float = 420.0 if _world.save.player == 0 else 393.0
	if visit.pending:
		var destination: Vector2 = _addresses[visit.pending.destination + 1]
		if absf(at.x - destination.x) > lead + 42:
			visit.pending = null
	var next: int = nearest
	var rider: Pilot = _world.flight
	if visit.town == nearest:
		# Flying between the towns leaves little time after crossing the
		# midpoint. A second street can be assembled behind the first one.
		var crossing_east: bool = nearest == 0 and at.x > _addresses[1].x and rider.velocity.x > 0
		var crossing_west: bool = nearest == 1 and at.x < _addresses[2].x and rider.velocity.x < 0
		if not rider.active or not (crossing_east or crossing_west):
			return
		next = 1 - nearest
	var gap: float = absf(at.x - _addresses[next + 1].x)
	if gap < lead:
		visit.approach(next)


func _shift(part: int) -> void:
	if part == 0:
		_rail.place = RailJourney.Place.GROUNDS
		_rail.town = START
	elif part == 1 or part == 3:
		_rail.place = RailJourney.Place.ROAD
		_rail.town = START
	else:
		_rail.place = RailJourney.Place.TOWN
		_rail.town = 0 if part == 2 else 1
	_walker.paths = paths
	_world.flight.paths = paths


func _stream(at: Vector3, showing: bool, preparing: bool = false) -> void:
	var changed: bool = _visible != showing
	if changed:
		landscape.visible = showing
		_visible = showing
	var budget: int = 1
	var available: int = _world.context.streaming_usec
	var slice: int = mini(available, BAND_BUDGET_USEC) if available >= 0 else BAND_BUDGET_USEC
	var began: int = Time.get_ticks_usec() if preparing else 0
	var deadline: int = began + slice if preparing else 0
	for sector: SchoolSector in landscape.sectors:
		var before: int = sector.cursor
		if sector.stream(at, budget, deadline) and showing:
			changed = true
		if sector.cursor > before:
			budget = 0
	if preparing and available >= 0:
		_world.context.streaming_usec = maxi(0, available - (Time.get_ticks_usec() - began))
	if changed:
		_world.lights.sync_scene(landscape)


func advance(delta: float) -> void:
	var point: Vector2 = _walker.point
	if _rail.riding() or _rail.in_station():
		if _visible:
			_visible = false
			landscape.hide()
			_world.lights.sync_scene(landscape)
		return
	if not _requested:
		if not _world.flight.active and _walker.area & SchoolPaths.INSIDE:
			return
		if point.x < 29 or (point.y > 102 and point.x < 106):
			return
		prepare()
	var part: int = paths.road.region(point)
	# After a trip to the farms the scenery is already primed. Entering
	# the eastern galleries must not load it again through the walls.
	if part == 0 and not _world.flight.active and _walker.area & SchoolPaths.INSIDE:
		if _visible:
			_stream(_walker.hero.position, false)
		if not _walker.destination:
			_walker.paths = _world.context.paths
			_world.flight.paths = _world.context.paths
		return
	if part != 0 or point.x > 43 or _walker.paths == paths:
		_shift(part)
	if part == 0 and point.x < 38 and not _walker.destination and not _world.flight.active:
		_walker.paths = _world.context.paths
		_world.flight.paths = _world.context.paths
	_town_view(point, part)
	var active: bool = point.x > PREVIEW_X and (point.y < 124 or part != 0)
	var center: Vector3 = _walker.hero.position
	var rider: Pilot = _world.flight
	var outward: bool = rider.active and rider.voyage >= 0
	var guided: bool = (
		not rider.active and not _walker.destination.is_empty() and _walker.paths == paths
	)
	var preparing: bool = not active and (outward or guided or point.x >= WARM_X)
	if preparing:
		center.x = maxf(center.x, PREVIEW_X)
	elif point.x < WARM_X:
		center.x = -800
	_stream(center, active, preparing)
	if not active:
		return
	season_changed()
	var coast: float = 0
	if _rail.visit.town == 1 and _rail.visit.street and _rail.visit.street.visible:
		coast = _rail.visit.street.global_position.x
	_river.flow(
		_world.time,
		_world.context.dark(),
		_last_season == 1,
		_world.ambiance.environment.fog_light_color,
		coast
	)
	landscape.animate(_world.time)
	var eye: Vector3 = _world.camera.position
	for pen: Pasture in herds:
		pen.update(_world.time, eye)
	for home: Farmhouse in houses:
		if home.art and home.is_visible_in_tree():
			home.smoke_at(_world.time, eye.distance_to(home.global_position))
	for wheel: TownMotion in wheels:
		if wheel.art and wheel.is_visible_in_tree():
			wheel.animate(_world.time)
	if _rail.visit.street and _rail.visit.street.visible and part % 2 == 1:
		_rail.visit.animate()
