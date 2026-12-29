class_name RailJourney
extends RefCounted

## Each split-screen player has an independent timetable and journey. The
## platform and the ground underneath share a scene but have different paths.
enum Place { GROUNDS, STATION, COACH, TOWN, ROAD }

const HOME: int = -1
const FLOWERS: int = 0
const HARBOUR: int = 1
const NAMES: Array[String] = ["Звёздный мост", "Цветогорье", "Лунная Гавань"]
const DETAILS: Array[String] = [
	"Обратно к замку", "Мельница и цветочный фонтан", "Парусники и маяк у моря"
]
const SYMBOLS: Array[String] = ["academy", "heart", "waves"]

var place: Place = Place.GROUNDS
var town: int = HOME
var train: RailService
var station: Node3D
var door: SchoolDoor
var platform: SchoolPaths
var coach: SleeperCoach
var visit: TownVisit
var _stage: Stage
var _walker: Traveller
var _entrance: SchoolTrigger
var _waiting: SchoolTrigger
var _steps: Array[SchoolTrigger] = []
var _leaving: bool = false
var _at_door: bool = false
var _shown: bool = false


func _init(world: Stage) -> void:
	_stage = world
	visit = TownVisit.new(world)
	_walker = world.traveller
	var bridge: RailBridge = world.valley.sector("railway") as RailBridge
	if not bridge:
		return
	station = bridge.get_node("Станция")
	door = station.get_node("Вокзал")
	var engine: ExpressTrain = bridge.get_node("Поезд")
	train = RailService.new(bridge, engine)
	for trigger: SchoolTrigger in world.valley.triggers:
		match trigger.key:
			"station_gate":
				_entrance = trigger
			"wait_train":
				_waiting = trigger
			"train_entry":
				_steps.append(trigger)
				var mark: Node3D = trigger.get_parent() as Node3D
				mark.hide()


func riding() -> bool:
	return place == Place.COACH


func away() -> bool:
	return place in [Place.COACH, Place.TOWN, Place.ROAD]


func in_station() -> bool:
	return place == Place.STATION


func seated() -> bool:
	return riding() and coach.seat != null


func stop_name() -> String:
	return NAMES[town + 1]


func _near_door() -> bool:
	return (
		_entrance
		and _entrance.contains(_walker.hero.position)
		and door.to_local(_walker.hero.position).z < 0.05
	)


func hint() -> String:
	if not station or _stage.flight.active:
		return ""
	match place:
		Place.GROUNDS:
			return _entrance.caption if _near_door() and not door.held_open else ""
		Place.STATION:
			if not train.docked():
				return (
					_waiting.caption
					if _waiting.contains(_walker.hero.position) and not train.express
					else ""
				)
			for gate: SchoolTrigger in _steps:
				if gate.contains(_walker.hero.position):
					return gate.caption
		Place.TOWN:
			return visit.hint()
		Place.COACH:
			if coach.destination != SleeperCoach.IDLE:
				return "Пропустить поездку"
			if coach.seat:
				return "Куда поедем?"
			if coach.can_exit():
				return "Выйти · " + stop_name()
			var seat: Compartment = coach.available_seat()
			if seat:
				return "Сесть в купе №%d" % seat.number
	return ""


func status() -> Array[String]:
	if place == Place.ROAD:
		return ["Дорога через фермы", "Карта пути · " + ("O" if _stage.save.player else "M")]
	if visit.touring():
		return [visit.trip.route.title, visit.trip.route.subtitle]
	if place == Place.TOWN:
		return [stop_name(), "Карта города · " + ("O" if _stage.save.player else "M")]
	if in_station():
		return [
			"Звёздный экспресс", "Поезд на платформе" if train.docked() else "Поезд приближается"
		]
	if riding():
		if coach.destination != SleeperCoach.IDLE:
			var remaining: int = ceili(SleeperCoach.DURATION - coach.elapsed)
			return [NAMES[coach.destination + 1], "До прибытия · %d с" % remaining]
		if coach.arrived:
			return [stop_name(), "Выйди на перрон"]
		if coach.seat:
			return ["Купе №%d" % coach.seat.number, "Выбери остановку"]
		return ["Выбери купе", "Пройди вдоль окон"]
	return []


func use(player: PlayerScreen) -> bool:
	if hint().is_empty():
		return false
	player.controls.clear()
	_walker.cancel()
	match place:
		Place.GROUNDS:
			_enter_station(true)
			_stage.sound.play("pages")
			player.ui.toast(
				"Вверх по лестнице · Держи " + player.controls.guide_key(player.save.player)
			)
		Place.STATION:
			if not train.docked():
				train.express = true
				player.ui.toast("Поезд подходит к платформе")
			else:
				board(player)
		Place.TOWN:
			if visit.use():
				return true
			visit.depart()
			board(player)
		Place.COACH:
			if coach.destination != SleeperCoach.IDLE:
				_arrive()
			elif coach.seat:
				offer(player)
			elif coach.can_exit():
				_alight(player)
			else:
				player.ui.toast("", 0)
				coach.sit()
				_stage.sound.play("pages", 0.31)
	return true


func guide(up: bool) -> bool:
	if not in_station():
		return false
	var marker: Dictionary = platform.waypoints["boarding" if up else "station_exit"]
	var goal: Vector2 = SchoolPaths.flat(School.point(marker))
	_leaving = not up
	return _walker.guide(
		"boarding" if up else "station_exit", str(marker.title), goal, School.number(marker.angle)
	)


func _enter_station(up: bool) -> void:
	if not platform:
		platform = SchoolPaths.new(null, null, station)
	door.held_open = true
	_at_door = not up
	place = Place.STATION
	_walker.paths = platform
	if not up or not platform.can_step(_walker.point):
		var spot: Dictionary = (
			platform.waypoints["boarding"] if not up else platform.site("station")
		)
		var angle: float = School.number(spot.angle) if up else School.number(spot.angle) - PI
		_walker.place(SchoolPaths.flat(School.point(spot)), angle)
	guide(up)


func _exit_station() -> void:
	place = Place.GROUNDS
	door.held_open = false
	_walker.paths = _stage.context.paths
	_walker.cancel()
	_at_door = false
	_leaving = false
	_stage.notice.emit("Снова в долине")


func board(player: PlayerScreen) -> void:
	place = Place.COACH
	door.held_open = false
	_stage.target = -1
	_stage.reachable.clear()
	_stage.reflections.invalidate()
	if not coach:
		coach = SleeperCoach.new(_stage)
	coach.enter()
	coach.room.set_season(School.SEASONS.find(_walker.season))
	_stage.lights.sync_scene(coach.room)
	_stage.sound.play("star")
	player.ui.toast("Займи любое из трёх купе")


func _alight(player: PlayerScreen) -> void:
	coach.room.hide()
	_stage.lights.sync_scene(coach.room)
	if town == HOME:
		_enter_station(false)
		player.ui.toast("К замку · Спустись по лестнице")
	else:
		place = Place.TOWN
		visit.arrive(town)
	_stage.sound.play("pages")


func offer(player: PlayerScreen) -> void:
	if not seated() or coach.destination != SleeperCoach.IDLE:
		return
	coach.prompt = false
	player.controls.clear()
	player.menu.open("train", "Куда поедем?", stop_name() + " · Купе №%d" % coach.seat.number)
	for i: int in [FLOWERS, HARBOUR, HOME]:
		if town == i:
			continue
		var key: String = "rail-home" if i == HOME else "rail-%d" % i
		player.menu.add(key, NAMES[i + 1], SYMBOLS[i + 1], DETAILS[i + 1])
	player.menu.add("rail-stand", "Встать и выбрать другое купе", "left")


func choose(player: PlayerScreen, action: String) -> void:
	if player.menu.page != "train" or not seated() or coach.destination != SleeperCoach.IDLE:
		return
	player.command("close")
	if action == "rail-stand":
		coach.stand()
		return
	var stop: int = HOME if action == "rail-home" else action.get_slice("-", 1).to_int()
	if stop == town or stop < HOME or stop > HARBOUR:
		return
	coach.travel(stop)
	_stage.sound.play("seal")
	player.ui.toast("Поезд отправляется · " + NAMES[stop + 1], 1.6)


func _arrive() -> void:
	town = coach.alight()
	if town == HOME:
		train.bring_back()
	_stage.sound.play("bell", 0.77, 0.93)
	_stage.notice.emit("Остановка · " + stop_name())


func advance(delta: float) -> void:
	if not train:
		return
	train.advance(delta, in_station())
	if _shown != train.docked():
		_shown = train.docked()
		for gate: SchoolTrigger in _steps:
			var marker: Node3D = gate.get_parent() as Node3D
			marker.visible = _shown
	if in_station():
		var local: Vector3 = door.to_local(_walker.hero.position)
		_at_door = _at_door or local.z > 0.15 or _leaving
		if (
			(_at_door or local.z < -2.45)
			and local.z < -0.95
			and _walker.velocity.dot(SchoolPaths.flat(door.global_basis.z)) <= 0
		):
			_exit_station()
	elif place == Place.TOWN:
		visit.advance(delta)
	elif place == Place.ROAD:
		if not _stage.flight.active and not _stage.in_dialogue():
			_walker.walk(delta)
	elif riding():
		if coach.destination != SleeperCoach.IDLE:
			visit.approach(coach.destination)
		elif coach.arrived:
			visit.approach(town)
		coach.advance(delta, _stage.context.dark())
		if coach.destination != SleeperCoach.IDLE and coach.elapsed >= SleeperCoach.DURATION:
			_arrive()
