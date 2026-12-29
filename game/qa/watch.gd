extends "res://game/qa/kingdom.gd"

const DT: float = 1.0 / 60
var partner: PlayerScreen


func exercise() -> void:
	var player: PlayerScreen = pupil()
	_enter(player, true)
	simulate(player, 1.9)
	if game.players.size() > 1:
		partner = pupil(1)
		_enter(partner, false)
		simulate(partner, 1.9)
		_threshold(partner, false)
		simulate(partner, 0.61)
	var dive: LakeDive = player.world.depths
	_expect(dive.trial.guards.size() == 2, "an independent patrol in each gallery")
	for east: bool in [false, true]:
		await _challenge(player, east)
	_expect(dive.trial.lights == 3, "both patrols yield to completed mosaics")
	if partner:
		_expect(partner.world.depths.trial.lights == 0, "other visitor still needs two lights")
		_expect(partner.world.depths.trial.caught <= 0, "partner remains safe")
		await _capture("watch_pair")


func _tick(player: PlayerScreen) -> void:
	player.tick(DT)
	if partner:
		partner.tick(DT)
		player.world.refresh_partner(partner.world)
		partner.world.refresh_partner(player.world)


func _guard(player: PlayerScreen, east: bool) -> PalacePatrol:
	for guard: PalacePatrol in player.world.depths.trial.guards:
		if east == guard.east:
			return guard
	return null


## The doorway belongs to nobody. A pupil can study the patrol from here.
func _threshold(player: PlayerScreen, east: bool) -> void:
	var dive: LakeDive = player.world.depths
	var guard: PalacePatrol = _guard(player, east)
	var at: Vector2 = _at(dive, 12.3 if east else -12.3, -3.6)
	player.world.traveller.place(at, 0)
	_expect(not guard.contains(player.world.traveller.hero.position), "safe doorway")


func _shelter(player: PlayerScreen, east: bool) -> SchoolTrigger:
	var guard: PalacePatrol = _guard(player, east)
	var best: SchoolTrigger
	var nearest: float = INF
	for cover: SchoolTrigger in player.world.depths.trial.covers:
		var gap: float = cover.global_position.distance_to(guard.global_position)
		var away: float = cover.global_position.distance_to(player.world.traveller.hero.position)
		if gap < 8 and away < nearest:
			nearest = away
			best = cover
	return best


## Stand in the light at the given distance, straight ahead of the guard.
func _bait(player: PlayerScreen, guard: PalacePatrol, gap: float) -> bool:
	var pilot: Traveller = player.world.traveller
	var dive: LakeDive = player.world.depths
	for frame: int in range(900):
		var spot: Vector3 = guard.soldier.model.global_position
		var forward: Vector3 = guard.global_basis * Vector3(sin(guard.facing), 0, cos(guard.facing))
		var goal: Vector2 = SchoolPaths.flat(spot + forward * gap)
		var water: Vector3 = dive.paths.ground(goal, dive.trial.access())
		if (
			guard.cooldown == 0
			and guard.contains(water)
			and dive.paths.can_step(goal, dive.trial.access())
			and dive.trial.clear(spot, water)
		):
			pilot.place(goal, atan2(forward.x, forward.z))
			return true
		_tick(player)
	return false


func _challenge(player: PlayerScreen, east: bool) -> void:
	var dive: LakeDive = player.world.depths
	var guard: PalacePatrol = _guard(player, east)
	var title: String = "east" if east else "west"
	var walker: Traveller = player.world.traveller
	_threshold(player, east)
	var safe: bool = true
	for i: int in range(1140):
		_tick(player)
		safe = safe and guard.notice == 0 and dive.trial.caught <= 0
		if i == 200:
			await _capture("doorway_" + title)
	_expect(safe and guard.glow.visible, "watch a full round from the doorway " + title)
	await _suspicion(player, guard, title)
	await _alarm(player, guard, title)
	var key: String = "waltz" if east else "whale"
	for mosaic: SchoolTrigger in dive.trial.mosaics:
		if mosaic.key == key:
			walker.place(SchoolPaths.flat(mosaic.global_position))
			break
	for i: int in range(270):
		_tick(player)
	_expect(guard.cooldown == 0 and not guard.glow.visible, "no beam after lighting " + title)
	walker.place(SchoolPaths.flat(guard.to_global(Vector3(2.4, 0, 1))))
	for i: int in range(117):
		_tick(player)
	_expect(
		not guard.alert and dive.trial.caught <= 0 and guard.cooldown == 0,
		"safe on return " + title
	)
	await _capture("open_" + title)


## Noticed at the edge of the light. Step out in time and nothing happens.
func _suspicion(player: PlayerScreen, guard: PalacePatrol, title: String) -> void:
	var dive: LakeDive = player.world.depths
	if not _bait(player, guard, 2.9):
		_expect(false, "open stretch of gallery " + title)
		return
	for i: int in range(48):
		_tick(player)
	_expect(guard.seen and not guard.alert, "a second to think " + title)
	_expect(guard.suspicion() > 0.4 and guard.suspicion() < 0.9, "alarm fills up " + title)
	_expect(dive.trial.guide().contains("замечают"), "hint to leave the light " + title)
	await _capture("notice_" + title)
	_framing(player, guard, title)
	var shell: SchoolTrigger = _shelter(player, guard.east)
	player.world.traveller.place(SchoolPaths.flat(shell.global_position), shell.global_rotation.y)
	for i: int in range(90):
		_tick(player)
	_expect(dive.trial.shelter == shell, "inside the giant shell " + title)
	_expect(guard.notice == 0 and dive.trial.caught <= 0, "forgotten " + title)
	await _capture("shelter_" + title)


func _alarm(player: PlayerScreen, guard: PalacePatrol, title: String) -> void:
	var dive: LakeDive = player.world.depths
	var walker: Traveller = player.world.traveller
	if not _bait(player, guard, 2.4):
		_expect(false, "second encounter " + title)
		return
	var seconds: float = 0
	while not guard.alert and seconds < 3:
		_tick(player)
		seconds += DT
	_expect(guard.alert and dive.trial.caught <= 0, "pursuit " + title)
	_expect(dive.trial.guide().contains("Погоня"), "chase hint " + title)
	await _capture("alert_" + title)
	_framing(player, guard, title + " alarm")
	var chase: float = 0
	while dive.trial.caught <= 0 and chase < 2:
		_tick(player)
		chase += DT
	print("PATROL ", title, " notice ", seconds, " chase ", chase)
	_expect(seconds > 0.95 and chase > 0.24 and chase < 1.2, "catch on contact " + title)
	_expect(
		dive.trial.caught > 0 and guard.cooldown > 3.9 and not guard.glow.visible,
		"cooldown begins " + title
	)
	var point: WorldAnchor = dive.trial.return_point
	if not point:
		_expect(false, "return point " + title)
		return
	for i: int in range(60):
		_tick(player)
	_expect(
		walker.point.distance_to(SchoolPaths.flat(point.global_position)) < 0.1,
		"safe marker " + title
	)


func _framing(player: PlayerScreen, guard: PalacePatrol, side: String) -> void:
	var lens: Camera3D = player.world.camera
	var pixels: Vector2 = lens.get_viewport().get_visible_rect().size
	var actor: Skeleton3D = guard.soldier.model
	var head: Transform3D = actor.get_bone_global_pose(actor.find_bone(&"head"))
	var face: Vector2 = lens.unproject_position(actor.to_global(head.origin)) / pixels
	var visitor: Vector2 = (
		lens.unproject_position(player.world.traveller.hero.joint(&"head")) / pixels
	)
	print(
		"WATCH camera ",
		side,
		" face ",
		face,
		" visitor ",
		visitor,
		" fov ",
		lens.fov,
		" near ",
		player.world.depths._camera._arm
	)
	var frame: Rect2 = Rect2(0.045, 0.12, 0.91, 0.76)
	_expect(frame.has_point(visitor) and frame.has_point(face), "both faces in view " + side)
	_expect(not player.world.depths.lens_blocked(lens.position), "lens clear of wall " + side)
	var ui: GameOverlay = player.ui
	_expect(ui.reef_alarm.has_area(), "guard warning visible " + side)
	_expect(
		(
			not ui.reef_alarm.grow(12).has_point(face * ui.size)
			and not ui.reef_alarm.grow(10).has_point(visitor * ui.size)
			and not ui.reef_alarm.intersects(ui.reef_info)
		),
		"warning clear of eyes and clues " + side
	)
	var free: bool = not ui.reef_info.grow(10).has_point(face * ui.size)
	for key: String in ui.hits:
		var action: Rect2 = ui.hits[key]
		if action.grow(6).has_point(face * ui.size) or action.grow(6).has_point(visitor * ui.size):
			print("HUD intersects face ", key, action)
			free = false
	_expect(free and ui.hits.has("reef-exit"), "alarm leaves faces and exit clear " + side)
