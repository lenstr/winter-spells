extends "res://game/qa/kingdom.gd"

## Follow the arrows through the village, into a house, up the stairs and
## the currents. Every place is photographed without and with them.
const TICK: float = 1.0 / 60
var _hero: Traveller
var _dive: LakeDive
var _player: PlayerScreen


func exercise() -> void:
	_player = pupil()
	_enter(_player, true)
	simulate(_player, 1.9)
	_dive = _player.world.depths
	_hero = _player.world.traveller
	_expect(_dive.below and _dive.depth == 1, "dive")
	if not _dive.below:
		return
	simulate(_player, 0.5)
	_expect(not _arrows().visible, "no arrows without a goal")
	if game.players.size() > 1:
		await _split_view()
		return
	await _village()
	await _palace()
	await _quest()
	await _cell()
	if "--measure" in OS.get_cmdline_user_args():
		_time_row()


func _arrows() -> RouteArrows:
	return _dive.arrows


func _spot(key: String) -> Vector2:
	return SchoolPaths.flat(School.point(_dive.paths.waypoints[key]))


## The same frame twice. The first one is how the game looked before.
func _pair(id: String) -> void:
	# The camera may still be turning towards the way.
	for i: int in range(15):
		if _on_screen() >= 2:
			break
		_swim(0.1)
	_expect(_arrows().visible and _arrows().count > 0, "arrows " + id)
	_check_row(id)
	_arrows().hide()
	await _capture("arrows_%s_before" % id)
	_arrows().show()
	await _capture("arrows_%s_after" % id)


## No arrow may hang inside a wall or away from the floor of its storey.
func _check_row(id: String) -> void:
	var row: RouteArrows = _arrows()
	for i: int in range(row.places.size()):
		var at: Vector3 = row.places[i]
		var flat: Vector2 = SchoolPaths.flat(at)
		var free: bool = false
		for level: int in DepthPaths.MASKS:
			var mask: int = _hero.secret_mask & ~DepthPaths.LEVELS | level
			if _hero.paths.can_step(flat, mask):
				free = free or absf(_hero.paths.height(flat, mask) - at.y) < 0.02
		_expect(free, "%s arrow %d on the way" % [id, i])
	var seen: int = _on_screen()
	print("ARROWS ", id, " total ", row.count, " on screen ", seen)
	_expect(seen >= 2, "arrows in the picture " + id)


func _on_screen() -> int:
	var row: RouteArrows = _arrows()
	var seen: int = 0
	var lens: Camera3D = _hero.camera
	var extent: Vector2 = lens.get_viewport().get_visible_rect().size
	for i: int in range(row.multimesh.visible_instance_count):
		var point: Vector3 = row.multimesh.get_instance_transform(i).origin
		if lens.is_position_behind(point):
			continue
		seen += int(Rect2(Vector2.ZERO, extent).has_point(lens.unproject_position(point)))
	return seen


## Hold the compass button for a moment, so the camera faces the way.
func _swim(seconds: float) -> void:
	_player.controls.keys[&"guide"] = true
	simulate(_player, seconds)
	_player.controls.keys.clear()


func _village() -> void:
	_dive.village.lead("tea")
	_swim(1.2)
	await _pair("trail")
	simulate(_player, 1.0)
	await _pair("standing")
	var before: PackedVector3Array = _arrows().places.duplicate()
	_player.controls.keys[&"up"] = true
	simulate(_player, 0.5)
	_player.controls.keys.clear()
	var still: int = 0
	for at: Vector3 in _arrows().places:
		for old: Vector3 in before:
			still += int(at.distance_to(old) < 0.4)
	_expect(still >= 5, "arrows stay in the water %d" % still)
	while _hero.remaining() > 5.5 and _hero.destination:
		_swim(0.1)
	await _pair("house")
	_expect(follow(_player, 25), "into the house")
	simulate(_player, 0.6)
	_expect(not _arrows().visible, "gone at the goal")
	_dive.village.lead("bell")
	_swim(0.9)
	await _pair("leave_house")
	_hero.cancel()
	simulate(_player, 0.6)
	_expect(not _arrows().visible, "gone with a cancelled route")


func _palace() -> void:
	_hero.place(_at(_dive, 0, 15), 0)
	_dive._visit("room_terrace")
	_swim(0.5)
	await _pair("steps")
	while (not _arrows()._lift or _arrows()._lift_gap > 3.4) and _hero.destination:
		_swim(0.1)
	await _pair("current_up")
	_expect(_arrows()._lift != null and not _arrows()._lift_down, "arrows rise in the bubbles")
	# Ride by hand, the way somebody would without holding the button.
	var lift: BubbleLift = _dive.paths.rides[0]
	_hero.point = SchoolPaths.flat(lift.global_position) + Vector2(0.4, 0)
	simulate(_player, 0.1)
	_dive.board(lift)
	simulate(_player, 0.5)
	_expect(not _arrows().visible, "hidden inside the bubbles")
	simulate(_player, 1.9)
	_expect(_dive.trial.storey == 1 and _dive.paths.rides.size() == 1, "one more current")
	_expect(_arrows().visible and absf(_arrows().places[0].y - _hero.floor_y) < 0.1, "new storey")
	_swim(1.0)
	await _pair("upper")
	_expect(follow(_player, 40) and _dive.trial.storey == 2, "terrace")
	_hero.place(_at(_dive, -7, 2.4), 1.2, 0)
	_dive.trial.move_to(2)
	_hero.update_location()
	_dive._visit("room_garden")
	_swim(0.8)
	await _pair("current_down")
	_expect(_arrows()._lift != null and _arrows()._lift_down, "arrows sink in the bubbles")
	_expect(follow(_player, 25) and _dive.trial.storey == 1, "garden")


func _quest() -> void:
	_player.save.rescue = "crabs"
	_dive.trial.arrived()
	_dive.trial.move_to(1)
	_hero.place(_at(_dive, -10, 3.4), 0)
	_dive.trial.move_to(1)
	_dive.mission.track()
	_expect(_hero.destination == "reef_crabs", "the way to the cave")
	_expect(_dive.paths.rides.is_empty(), "the hidden passage stays a secret")
	while _hero.point.distance_to(_at(_dive, -15, 3.6)) > 1.2 and _hero.destination:
		_swim(0.1)
	_swim(0.5)
	await _pair("stairs")
	var row: PackedVector3Array = _arrows().places
	_expect(row[0].y - row[-1].y > 2, "arrows follow the stairs down")
	while _hero.remaining() > 26 and _hero.destination:
		_swim(0.1)
	await _pair("cave")
	_player.controls.keys[&"guide"] = true
	for i: int in range(1200):
		_player.tick(TICK)
		if _dive.battling:
			break
	_player.controls.keys.clear()
	simulate(_player, 0.5)
	_expect(_dive.battling and not _arrows().visible, "hidden in a battle")


## Another story may set a goal in the dungeon with the same compass.
func _cell() -> void:
	_dive.mission.exit()
	_dive.captivity.lock_up()
	simulate(_player, 0.6)
	_expect(_dive.captive and not _arrows().visible, "nothing to follow in the cell")
	var found: bool = false
	for i: int in range(48):
		var reach: float = 4.0 - 0.8 * floorf(i / 16.0)
		var way: Vector2 = _hero.point + Vector2.from_angle(TAU * i / 16) * reach
		if _hero.paths.can_step(way, 0) and _hero.guide("test", "К двери", way, _hero.yaw):
			found = true
			break
	_expect(found, "a way across the cell")
	simulate(_player, 0.7)
	_expect(_arrows().visible and _arrows().count > 0, "arrows in the dungeon")
	await _capture("arrows_cell_after")
	_dive.leave()
	simulate(_player, 1.6)
	_expect(not _arrows().visible, "no arrows above the water")


func _split_view() -> void:
	var other: PlayerScreen = pupil(1)
	_enter(other, false)
	simulate(other, 1.9)
	_dive.village.lead("tea")
	_swim(1.0)
	other.tick(TICK)
	_expect(_arrows().visible, "arrows for the first diver")
	_expect(not other.world.depths.arrows.visible, "none for the second")
	other.world.depths.village.lead("snail")
	other.controls.keys[&"guide"] = true
	simulate(other, 1.0)
	other.controls.keys.clear()
	_expect(other.world.depths.arrows.visible, "arrows for the second diver")
	await _pair("pair")


## Best of several batches, in microseconds per frame. Not a pass or fail.
func _time_row() -> void:
	_player.save.rescue = ""
	_enter(_player, true)
	simulate(_player, 1.9)
	_dive.trial.lights = 3
	for room: String in ["tea", "room_terrace", "king"]:
		_hero.place(_spot("landing"), 0)
		_dive.trial.move_to(0)
		_hero.guide(room, room, _spot(room), 0)
		simulate(_player, 1.0)
		var best: float = INF
		for batch: int in range(12):
			var began: int = Time.get_ticks_usec()
			for i: int in range(60):
				_arrows().advance(_player.world, TICK)
			best = minf(best, (Time.get_ticks_usec() - began) / 60.0)
		print("ARROWS_COST ", room, " us ", snappedf(best, 0.1), " count ", _arrows().count)
		_expect(_arrows().count > 0, "measured with arrows " + room)
