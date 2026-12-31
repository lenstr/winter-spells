class_name SchoolSession
extends RefCounted

signal mode_changed
signal profile_changed(slot: int)
signal morning
signal bedtime_prompt(index: int, text: String)
signal dreaming
signal lamp_changed(at: Vector3, glowing: bool)

const DREAM: float = 3.6
const SUNRISE: float = 1.6

var ledger: Ledger
var web: WebEdition
var updates: AndroidUpdates
var audio: SchoolMix
var fixtures: Dictionary[int,CupMatch] = {}
var court_scene: PackedScene
var paths: SchoolPaths
var clock: float = 0.0
## Toys of the firefly garden, common to both screens.
var playtime: Playtime = Playtime.new()
var dark_lamps: Dictionary[Vector3i, bool] = {}
var ready_for_bed: Array[bool] = [false, false]
var _last_store: float = 0.0
var _sleep: float = 0.0
var _street_frame: int = -1
var _register: Array[PupilRoster.Entry] = []
var _routes: RouteBook
var _school: Dictionary[int, SchoolLife] = {}
## Remaining time to stream off-screen geometry during a shared tick.
## Outside the main loop, each simulation step has its own allowance.
var streaming_usec: int = -1


## A whole second street can be ready on the same frame as the first.
## Attaching that many nodes at once is more expensive than the upload.
func reserve_street() -> bool:
	var frame: int = Engine.get_process_frames()
	if frame == _street_frame:
		return false
	_street_frame = frame
	return true


func _init(storage: Ledger, source: PackedScene = null) -> void:
	court_scene = source if source else load("res://game/scenes/courtyard.tscn")
	paths = SchoolPaths.new(court_scene)
	ledger = storage
	web = WebEdition.new(storage)
	clock = ledger.elapsed


## The pupils of one calendar day. Two players with the same date watch the
## same people, and a player who turns the calendar enters another day.
func school_life(date: int) -> SchoolLife:
	if _school.has(date):
		return _school[date]
	if _register.is_empty():
		_register = PupilRoster.read()
		_routes = RouteBook.new(paths)
	for other: int in _school.keys():
		var kept: bool = false
		for i: int in range(2 if ledger.duo else 1):
			kept = kept or ledger.players[i].day == other
		if not kept:
			_school.erase(other)
	_routes.forget()
	_school[date] = SchoolLife.new(
		_register, paths, PupilTimetable.current(), date, clock, _routes
	)
	return _school[date]


func advance_cups(seconds: float) -> void:
	for day: int in fixtures:
		var fixture: CupMatch = fixtures[day]
		if fixture.running.has(true):
			fixture.advance(seconds)


func tick(seconds: float) -> void:
	if _sleep > 0:
		var previous: float = _sleep
		_sleep = maxf(0, _sleep - seconds)
		if previous > DREAM - SUNRISE and _sleep <= DREAM - SUNRISE:
			_wake()
		return
	if clock >= School.DAY:
		return
	clock = minf(clock + seconds, School.DAY)
	ledger.elapsed = clock
	_last_store += seconds
	if _last_store >= 5 or clock == School.DAY:
		ledger.store()
		_last_store = 0


func set_duo(two: bool) -> void:
	if PhoneGraphics.enabled:
		return
	ledger.duo = two
	ready_for_bed.fill(false)
	ledger.store()
	mode_changed.emit()


func reload(slot: int) -> void:
	clock = ledger.elapsed
	_last_store = 0
	_sleep = 0
	ready_for_bed.fill(false)
	if OS.has_feature("web"):
		JavaScriptBridge.force_fs_sync()
	if slot < 0:
		dark_lamps.clear()
		mode_changed.emit()
	else:
		profile_changed.emit(slot)


func night() -> bool:
	return clock >= School.DAY


func dark() -> float:
	return smoothstep(540, 600, clock)


func slumber() -> float:
	return _sleep


func cancel_sleep(slot: int) -> void:
	if ready_for_bed[slot]:
		ready_for_bed[slot] = false
		bedtime_prompt.emit(slot, "Ожидание отменено")


func sleep(slot: int) -> void:
	if _sleep > 0:
		return
	if ready_for_bed[slot]:
		cancel_sleep(slot)
		return
	ready_for_bed[slot] = true
	if ready_for_bed[0] and (not ledger.duo or ready_for_bed[1]):
		ready_for_bed.fill(false)
		_sleep = DREAM
		dreaming.emit()
	else:
		bedtime_prompt.emit(slot, "Подожди, пока вы оба нажмёте «Спать».")
		bedtime_prompt.emit(1 - slot, "Тебя ждут. Подойди к своей кровати и нажми «Спать».")


func _wake() -> void:
	for i: int in range(2 if ledger.duo else 1):
		var player: Progress = ledger.players[i]
		player.change_day(player.day + 1)
		if player.river_letter == "waiting":
			player.river_letter = "arrived"
	ready_for_bed.fill(false)
	clock = 0
	ledger.elapsed = 0
	ledger.store()
	morning.emit()


func lamp_on(point: Vector3) -> bool:
	return not dark_lamps.has(Vector3i((point * 10).round()))


func toggle_lamp(point: Vector3) -> void:
	var key: Vector3i = Vector3i((point * 10).round())
	if dark_lamps.has(key):
		dark_lamps.erase(key)
	else:
		dark_lamps[key] = true
	lamp_changed.emit(point, lamp_on(point))
