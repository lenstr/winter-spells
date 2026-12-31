extends SchoolProbe

## A real walk through the tall halls with the ordinary controls. Climb,
## ride on turning flights, call them, get lost and return by compass.
const STAIRS: Vector2 = Vector2(17.1, -53.26)
const CLOCK: Vector2 = Vector2(-17.1, -53.26)
const NORTH: Vector2 = Vector2(0, -1)
const SOUTH: Vector2 = Vector2(0, 1)
const BESIDE: float = 7.2

var _worst_eye: float = 0
var _hidden: int = 0
var _occluded: int = 0
var _frames_seen: int = 0


func exercise() -> void:
	var player: PlayerScreen = with_fox()
	if game.players.size() == 2:
		await _pair(player, with_fox(1))
		return
	# The two halves are independent and may run side by side.
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if "--lost" not in args:
		await _stairs(player)
		await _clock(player)
	if "--climb" not in args:
		await _quiet(player)
		await _minutes(player)
		await _lost(player)
	_expect(_worst_eye < 0.75, "camera without jumps, %.2f m in a frame" % _worst_eye)
	_expect(_occluded == 0, "clear view of the pupil, %d obscured frames" % _occluded)
	_expect(
		_hidden < _frames_seen * 0.01, "camera outside walls, %d of %d" % [_hidden, _frames_seen]
	)


func _engine() -> StairEngine:
	return game.session.paths.machine()


func _storey(player: PlayerScreen) -> int:
	return StairEngine.level_of(player.world.traveller.secret_mask)


## One frame of the game. The view may never cut across the hall.
func _step(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var before: Vector3 = stage.camera.position
	var at: Vector3 = walker.hero.position
	player.tick(1.0 / 60)
	_frames_seen += 1
	if at.distance_to(walker.hero.position) < 0.5:
		var jump: float = before.distance_to(stage.camera.position)
		if jump > 0.75:
			print(
				(
					"Camera %.2f m at %s, %s  %s -> %s mask %d"
					% [
						jump,
						walker.hero.position,
						walker.location,
						before,
						stage.camera.position,
						walker.secret_mask
					]
				)
			)
		_worst_eye = maxf(_worst_eye, jump)
	if walker.paths.lens_blocked(stage.camera.position, walker.secret_mask):
		_hidden += 1
	var layout: SceneLayout = walker.paths.layout_at(walker.point)
	var pivot: Vector3 = walker.hero.position + Vector3.UP * 1.63
	if layout.crosses(pivot, stage.camera.position, SceneLayout.LENS, walker.secret_mask):
		_occluded += 1


## Hold a direction like a person with a stick, without the compass.
func _go(player: PlayerScreen, to: Vector2, seconds: float = 12, close: float = 0.25) -> bool:
	var walker: Traveller = player.world.traveller
	player.controls.keys[&"up"] = true
	for i: int in range(int(seconds * 60)):
		var way: Vector2 = to - walker.point
		if way.length() < close:
			break
		walker.yaw = lerp_angle(walker.yaw, atan2(-way.x, -way.y), 0.2)
		_step(player)
	player.controls.keys.clear()
	return walker.point.distance_to(to) < close + 0.05


func _wait(player: PlayerScreen, done: Callable, seconds: float) -> bool:
	for i: int in range(int(seconds * 60)):
		if done.call():
			return true
		_step(player)
	return false


## Cross a flight that stands beside this gallery, passing the pillar.
func _cross(player: PlayerScreen, key: String, up: bool) -> bool:
	var walker: Traveller = player.world.traveller
	for span: StairEngine.Span in _engine().spans:
		if span.key != key:
			continue
		var stop: int = posmod(span.wheel.goal, span.wheel.count())
		for link: StairEngine.Link in _engine().links:
			if link.span != span or link.stop != stop:
				continue
			var goal: Vector2 = link.head if up else link.foot
			for point: Vector2 in span.crossing(walker.point, goal):
				if not _go(player, point, 9, 0.16):
					return false
			return true
	return false


func _ride(player: PlayerScreen, key: String) -> void:
	var walker: Traveller = player.world.traveller
	var span: StairEngine.Span
	for item: StairEngine.Span in _engine().spans:
		if item.key == key:
			span = item
	_expect(walker.secret_mask & span.ride != 0, "standing on " + key)
	var local: Vector2 = (walker.point - span.centre).rotated(span.angle)
	var view: float = angle_difference(span.angle, walker.yaw)
	var from: float = span.angle
	_expect(player.hint() == KeepLife.TURN, "offer to turn " + key)
	simulate(player, 0.6)
	local = (walker.point - span.centre).rotated(span.angle)
	player.press(&"use", true)
	_expect(_wait(player, span.wheel.moving, 4), key + " starts to turn")
	var drift: float = 0
	var pet_gap: float = 0
	var shown: bool = false
	while span.wheel.moving():
		_step(player)
		var now: Vector2 = (walker.point - span.centre).rotated(span.angle)
		drift = maxf(drift, now.distance_to(local))
		pet_gap = maxf(pet_gap, walker.pet.position.distance_to(walker.hero.position))
		if not shown and span.wheel.progress > 0.45:
			shown = true
			var flights: Dictionary[SwingStair, StairEngine.Span] = player.world.keep._flights
			for stair: SwingStair in flights:
				var foot: Vector2 = SchoolPaths.flat(stair.global_basis.z).normalized()
				_expect(
					foot.distance_to(flights[stair].toward_foot()) < 0.001,
					"visible and walkable flight turn together " + stair.key
				)
			await _capture("turning_" + key)
	_step(player)
	_expect(drift < 0.03, "%s carries the hero, drift %.3f" % [key, drift])
	_expect(absf(angle_difference(from, span.angle)) > 1.5, key + " made a quarter turn")
	_expect(
		absf(angle_difference(angle_difference(span.angle, walker.yaw), view)) < 0.05,
		"the view turns with " + key
	)
	_expect(pet_gap < 4.5, "the companion stays near on %s, %.1f m" % [key, pet_gap])


func _stairs(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	_expect(journey(player, "school/15", 40), "compass to the wandering stairs")
	_expect(walker.paths.zone(walker.point, walker.secret_mask) == "keep_west", "wandering stairs")
	_expect(player.world.academy.sector("keep_west").visible, "wandering stairs is loaded")
	await _capture("west_hall")
	_expect(_go(player, STAIRS + Vector2(-6.7, 0)), "walk to the first flight")
	_expect(_cross(player, "west1", true), "climb the first flight")
	_expect(absf(walker.floor_y - 9) < 0.02 and _storey(player) == 1, "second storey")
	await _capture("second_storey")
	# Follow the gallery to the gate where the next flight stands now.
	var wheel: StairEngine.Wheel = _engine().wheel("west")
	_expect(_go(player, STAIRS + Vector2(8, -7.4), 9), "gallery to the north")
	_expect(_go(player, STAIRS + NORTH * BESIDE), "north gate")
	if not _engine().wheel("west").docked(0):
		_expect(player.hint() == KeepLife.CALL, "offer to call the stairs")
		player.press(&"use", true)
	_expect(_wait(player, wheel.docked.bind(0), 22), "the called flight arrives")
	_expect(_go(player, STAIRS + NORTH * 4.4, 6), "step on the flight")
	await _ride(player, "west2")
	_expect(_storey(player) == 1, "still at the foot")
	_expect(_cross(player, "west2", true), "leave at another gallery")
	_expect(absf(walker.floor_y - 14) < 0.02 and _storey(player) == 2, "third storey")
	await _capture("third_storey")
	_expect(player.world.traveller.pet.position.y > 11.4, "the companion climbs with the hero")


func _clock(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	walker.place(Vector2(-9.4, -57), 0, 2)
	simulate(player, 0.5)
	_expect(absf(walker.floor_y - 14) < 0.02, "place the hero on an upper gallery")
	_expect(walker.location.begins_with("Часовая галерея"), "name of the storey")
	var wheel: StairEngine.Wheel = _engine().wheel("east")
	_expect(_go(player, CLOCK + Vector2(BESIDE, 0)), "east gate of the clock hall")
	_expect(
		_wait(player, func() -> bool: return wheel.docked(1), 40),
		"the hand comes by itself without any call"
	)
	_expect(_go(player, CLOCK + Vector2(3.5, 0), 6), "step on the hand")
	await _ride(player, "east2")
	_expect(_cross(player, "east2", true), "cross to the far end")
	_expect(absf(walker.floor_y - 14) < 0.02, "the hand is level")
	await _capture("clock_hall")


func _quiet(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	walker.place(Vector2(-4.6, -60), 0)
	simulate(player, 0.4)
	_expect(journey(player, "school/17", 40), "compass to the tapestry room")
	_expect(walker.paths.zone(walker.point, walker.secret_mask) == "keep_parlour", "tapestry room")
	await _capture("tapestries")
	# The way below the stair joins both halls under another walkable floor.
	walker.place(Vector2(-4.4, -63.86), -PI / 2)
	simulate(player, 0.4)
	_expect(_go(player, Vector2(0, -63.86), 6), "enter the hidden passage")
	_expect(absf(walker.floor_y - 4) < 0.01, "stay below the landing")
	_expect(walker.location == "Тайный ход под лестницей", "name of the passage")
	await _capture("passage")
	_expect(journey(player, "to/hall", 30), "compass finds the way out of the passage")
	walker.place(Vector2(-4.4, -63.86), -PI / 2)
	_expect(_go(player, Vector2(4.4, -63.86), 8), "leave on the other side")


func _minutes(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	_expect(stage.keep.minutes.size() == KeepLife.MINUTES, "seven minutes are hidden")
	player.save.minutes.clear()
	stage.keep.refresh()
	for fugitive: KeepLife.Fugitive in stage.keep.minutes:
		var at: Vector3 = fugitive.at()
		var level: int = roundi((at.y - 1.3 - _engine().base) / StairEngine.STOREY)
		var mask: int = StairEngine.LEVELS[level]
		if fugitive.index == 5:
			mask |= StairEngine.GROUND
		var spot: Vector2 = Vector2.INF
		for ring: int in range(12):
			for i: int in range(16):
				var near: Vector2 = (
					SchoolPaths.flat(at) + Vector2.from_angle(TAU * i / 16) * ring * 0.2
				)
				if not spot.is_finite() and walker.paths.can_step(near, mask):
					spot = near
		_expect(spot.is_finite(), "a place beside minute %d" % fugitive.index)
		if not spot.is_finite():
			continue
		if fugitive.index == 5:
			walker.place(Vector2(-4.2, -63.86), 0)
			_go(player, spot, 6)
		else:
			walker.place(spot, 0, level)
		simulate(player, 0.4)
		if not fugitive.caught:
			_go(player, SchoolPaths.flat(at), 2)
		_expect(
			fugitive.index in player.save.minutes,
			"catch minute %d on storey %d" % [fugitive.index, level]
		)
	_expect(player.save.minutes.size() == 7, "all minutes return")
	var copy: Progress = Progress.decode(player.save.encode(), 0)
	_expect(copy.minutes == player.save.minutes, "minutes are saved")
	simulate(player, 0.3)
	await _capture("minutes")


## From an isolated balcony of the top storey back to a lesson and home.
func _lost(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	for start: Array in [
		[Vector2(15.4, -60.8), 3, "to/hall"],
		[Vector2(9.4, -53.2), 2, "school/0"],
		[Vector2(-24.8, -50.8), 3, "school/4"],
		[Vector2(-24.8, -53.2), 2, "to/yard"],
		[Vector2(-15.8, -60.9), 3, "school/15"]
	]:
		var at: Vector2 = start[0]
		var level: int = start[1]
		var key: String = start[2]
		walker.place(at, 0, level)
		simulate(player, 0.3)
		_expect(_storey(player) == level, "balcony %s on storey %d" % [at, level + 1])
		player.command(key)
		_expect(not walker.destination.is_empty(), "compass accepts " + key)
		player.controls.keys[&"guide"] = true
		var waited: bool = false
		for i: int in range(150 * 60):
			_step(player)
			if walker._awaited:
				waited = true
			if walker.destination.is_empty():
				break
		player.controls.keys.clear()
		_expect(
			walker.destination.is_empty() and walker.point.distance_to(walker.goal) < 0.6,
			"%s from balcony %s, waited %s" % [key, at, waited]
		)
	await _capture("home_again")


func _pair(first: PlayerScreen, second: PlayerScreen) -> void:
	var a: Traveller = first.world.traveller
	var b: Traveller = second.world.traveller
	a.place(STAIRS + NORTH * BESIDE, PI, 1)
	b.place(STAIRS + SOUTH * BESIDE, 0, 2)
	var wheel: StairEngine.Wheel = _engine().wheel("west")
	for i: int in range(24 * 60):
		if wheel.docked(0):
			break
		wheel.request(0)
		first.tick(1.0 / 60)
		second.tick(1.0 / 60)
	_expect(wheel.docked(0), "one flight for both players")
	_expect(_go(first, STAIRS + NORTH * 4.4, 6), "left steps on the flight")
	second.press(&"use", true)
	for i: int in range(5 * 60):
		if wheel.moving() and wheel.progress > 0.4:
			break
		if not wheel.moving():
			wheel.nudge()
		first.tick(1.0 / 60)
		second.tick(1.0 / 60)
	first.world.refresh_partner(second.world)
	second.world.refresh_partner(first.world)
	var left: SwingStair = first.world.academy.sector("keep_west").find_child("LowerStair")
	var right: SwingStair = second.world.academy.sector("keep_west").find_child("LowerStair")
	_expect(
		absf(angle_difference(left.rotation.y, right.rotation.y)) < 0.02,
		"both screens show the same angle"
	)
	await _capture("pair_turning")
	for i: int in range(6 * 60):
		if not wheel.moving():
			break
		first.tick(1.0 / 60)
		second.tick(1.0 / 60)
	_expect(_cross(first, "west2", true), "left reaches the next storey")
	_expect(absf(a.floor_y - 14) < 0.02 and absf(b.floor_y - 14) < 0.02, "both on one storey")
	b.place(a.point + Vector2(-1.7, 0.4), 0, 2)
	simulate(second, 0.4)
	first.world.refresh_partner(second.world)
	second.world.refresh_partner(first.world)
	_expect(first.world.partner.visible, "friends see each other upstairs")
	first.world.keep.catch_minute(2)
	_expect(second.save.minutes.is_empty(), "each player looks for the minutes")
	await _capture("pair_together")
