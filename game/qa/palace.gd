extends "res://game/qa/kingdom.gd"

## Walk the whole palace by hand: no compass, only the stick, the look
## direction and the action button, the way a child would play on a phone.
const TICK: float = 1.0 / 60
var _hero: Traveller
var _dive: LakeDive


func exercise() -> void:
	var player: PlayerScreen = pupil()
	_enter(player, true)
	simulate(player, 1.9)
	_dive = player.world.depths
	_hero = player.world.traveller
	var flags: PackedStringArray = OS.get_cmdline_user_args()
	if "--chambers" in flags:
		await _chambers(player)
		return
	var all: bool = not ("--west" in flags or "--east" in flags or "--songs" in flags)
	if all or "--west" in flags:
		await _arrive(player)
		await _upper_west(player)
		await _star_by_passage(player)
	if all or "--east" in flags:
		_dive.trial.lights = 1
		if not all:
			_expect(_steer(player, [Vector2(0, 14.6), Vector2(0, 2)]), "enter")
		await _past_guard(player)
		await _throne(player)
	if all or "--songs" in flags:
		_dive.trial.lights = 3
		await _songs(player)
		await _map(player)
		await _home(player)


func find_king(player: PlayerScreen) -> void:
	_dive = player.world.depths
	_hero = player.world.traveller
	await _arrive(player)
	await _upper_west(player)
	await _star_by_passage(player)
	await _past_guard(player)
	await _throne(player, false)


func _steer(player: PlayerScreen, stops: Array[Vector2], fast: bool = false) -> bool:
	for stop: Vector2 in stops:
		var goal: Vector2 = _at(_dive, stop.x, stop.y)
		var best: float = INF
		var idle: int = 0
		while _hero.point.distance_to(goal) > 0.32:
			var way: Vector2 = goal - _hero.point
			_hero.yaw = lerp_angle(_hero.yaw, atan2(-way.x, -way.y), 0.11)
			player.controls.keys[&"up"] = true
			player.controls.keys[&"sprint"] = fast
			player.tick(TICK)
			if way.length() < best - 0.01:
				best = way.length()
				idle = 0
			idle += 1
			if idle > 150:
				player.controls.keys.clear()
				print("BLOCKED ", stop, " at ", _dive.level.to_local(_hero.hero.position))
				return false
	player.controls.keys.clear()
	simulate(player, 0.3)
	return true


func _face(player: PlayerScreen, yaw: float, tilt: float = 0.02) -> void:
	for i: int in range(50):
		_hero.yaw = lerp_angle(_hero.yaw, yaw, 0.14)
		_hero.tilt = lerpf(_hero.tilt, tilt, 0.14)
		player.tick(TICK)


func _ride_lift(player: PlayerScreen, storey: int, label: String) -> void:
	var hint: String = "Подняться" if storey > _dive.trial.storey else "Спуститься"
	_expect(player.hint() == hint, "current offers " + hint + " " + label)
	player.press(&"use", true)
	simulate(player, 0.42)
	_expect(_dive.ride.active, "ride " + label)
	simulate(player, 1.4)
	_expect(
		not _dive.ride.active and _dive.trial.storey == storey, "arrive at the landing " + label
	)
	_expect(absf(_hero.hero.position.y - _hero.floor_y) < 0.35, "stand on the landing " + label)


func _arrive(player: PlayerScreen) -> void:
	await _capture("palace_front")
	_expect(_steer(player, [Vector2(0, 14.6), Vector2(0, 9.6)]), "steps")
	_expect(_steer(player, [Vector2(0, 6.2)]), "enter")
	await _capture("palace_nave")
	_face(player, 0, 0.44)
	await _capture("palace_nave_up")
	_expect(_steer(player, [Vector2(-3, 2.4), Vector2(-6.6, 1.05), Vector2(-9.8, 1.05)]), "library")
	await _capture("palace_library")


func _upper_west(player: PlayerScreen) -> void:
	_expect(_steer(player, [Vector2(-12.0, -2.9), Vector2(-15.05, -2.75)]), "foot of the stairs")
	await _capture("palace_stairs")
	_expect(_steer(player, [Vector2(-15.05, 2.4)]), "climb")
	await _capture("palace_stairs_middle")
	_expect(_steer(player, [Vector2(-15.05, 6.7)]), "top of the stairs")
	_expect(_dive.trial.storey == 1 and absf(_hero.floor_y - 0.6) < 0.02, "upper storey by stairs")
	_expect(_steer(player, [Vector2(-10.0, 6.8)]), "garden")
	_face(player, 0.5, 0.1)
	await _capture("palace_garden")
	_expect(_steer(player, [Vector2(-10.0, 6.1)]), "roof current")
	player.press(&"use", true)
	simulate(player, 0.5)
	await _capture("palace_ride_low")
	simulate(player, 0.25)
	await _capture("palace_ride_cloud")
	simulate(player, 0.3)
	await _capture("palace_ride_high")
	simulate(player, 0.8)
	_expect(_dive.trial.storey == 2 and absf(_hero.floor_y - 8.4) < 0.02, "terrace")
	_face(player, -0.7, 0.02)
	await _capture("palace_terrace")
	_expect(
		_steer(
			player,
			[Vector2(-7.4, 2.9), Vector2(-6.4, -3.4), Vector2(-7.4, -7.4), Vector2(-12.4, -7.2)]
		),
		"walk between the domes"
	)
	_face(player, -2.2, 0.0)
	await _capture("palace_terrace_garden")
	_expect(
		_steer(
			player,
			[Vector2(-7.4, -7.4), Vector2(-6.4, -3.4), Vector2(-7.4, 2.9), Vector2(-10.0, 6.1)]
		),
		"back to the current"
	)
	_ride_lift(player, 1, "to garden")


func _star_by_passage(player: PlayerScreen) -> void:
	_expect(_steer(player, [Vector2(-9.9, 1.0), Vector2(-9.9, -2.6)]), "shell door")
	simulate(player, 0.8)
	_expect(_steer(player, [Vector2(-9.9, -5.6)]), "hidden passage")
	await _capture("palace_passage")
	_face(player, 0.9, -0.5)
	await _capture("palace_passage_view")
	_expect(_steer(player, [Vector2(-9.9, -13.0)]), "far shell")
	simulate(player, 0.8)
	_expect(_steer(player, [Vector2(-10.35, -16.5)]), "star balcony")
	await _capture("palace_star_balcony")
	_ride_lift(player, 0, "to the star")
	_expect(_steer(player, [Vector2(-12.3, -19.3)]), "western star")
	await _capture("palace_star")
	_expect(_dive.trial.lights == 1, "first star without meeting the guard")
	_expect(_steer(player, [Vector2(-12.3, -15.9), Vector2(-12.3, -13.2)]), "return door")
	await _capture("palace_friendly_guard")
	_expect(
		_steer(
			player,
			[
				Vector2(-10.1, -12.2),
				Vector2(-10.1, -6.6),
				Vector2(-12.3, -4.9),
				Vector2(-12.3, -2.4),
				Vector2(-9.6, 1.05),
				Vector2(-3, 1.05)
			]
		),
		"back through the gallery"
	)


func _past_guard(player: PlayerScreen) -> void:
	_expect(_steer(player, [Vector2(3, 1.05), Vector2(9.6, 1.05), Vector2(12.3, -3.2)]), "treasury")
	var guard: PalacePatrol = _dive.trial.guards.filter(func(item: PalacePatrol) -> bool: return item.east)[0]
	_expect(guard.glow.visible, "patrol on duty")
	await _capture("palace_guard")
	# From the doorway the button aims at the bell on the sea side.
	_face(player, -0.62, 0)
	player.press(&"cast", true)
	simulate(player, 0.9)
	_expect(guard.lure_time > 0, "bell from the doorway")
	var closest: float = INF
	simulate(player, 1.1)
	await _capture("palace_lure")
	_expect(
		_steer(player, [Vector2(9.6, -5.2), Vector2(9.4, -9.4), Vector2(9.7, -13.4)]),
		"pass behind the guard"
	)
	closest = guard.distance
	_expect(_dive.trial.caught <= 0 and guard.catches == 0 and closest > 1.5, "walk past unnoticed")
	await _capture("palace_shelter")
	_expect(_steer(player, [Vector2(12.0, -14.5), Vector2(12.3, -19.3)]), "eastern star")
	_expect(_dive.trial.lights == 3, "two stars")


func _throne(player: PlayerScreen, finish: bool = true) -> void:
	_expect(
		_steer(player, [Vector2(12.3, -15.9), Vector2(12.0, -13.4), Vector2(9.9, -11.9)]), "grille"
	)
	_expect(_steer(player, [Vector2(9.7, -9.4)]), "royal grille")
	simulate(player, 1.2)
	await _capture("palace_grille")
	_expect(_steer(player, [Vector2(6.4, -9.4), Vector2(0.4, -8.2)]), "throne hall")
	_face(player, 0, 0.12)
	await _capture("palace_throne")
	_talk(player, _dive.king)
	await _capture("palace_king")
	if finish:
		player.command("close")
		simulate(player, 0.6)


func _songs(player: PlayerScreen) -> void:
	for shell: SchoolTrigger in _dive.trial.shells:
		var at: Vector2 = SchoolPaths.flat(shell.to_global(Vector3(0, 0, 1.2)))
		var storey: int = DepthPaths.storey_at(shell.global_position.y)
		if not _dive.paths.stands(at, storey, 3):
			at = SchoolPaths.flat(shell.to_global(Vector3(0, 0, -1.2)))
		_dive.paths.aim(at, storey)
		_expect(_walk(player, at), "route to shell %d" % shell.index)
		_expect(_dive.trial.songs & (1 << shell.index) != 0, "shell sings %d" % shell.index)
		_expect(DepthPaths.storey_at(shell.global_position.y) == _dive.trial.storey, "right storey")
		await _capture("palace_song%d" % shell.index)
	_expect(_dive.trial.whale_awake(), "wake the glass whale")
	var gallery: Vector2 = _at(_dive, 0, 6.4)
	_dive.paths.aim(gallery, 1)
	_expect(_walk(player, gallery), "to the gallery")
	simulate(player, 4)
	await _capture("palace_whale")


## The table in the chart hall lists the rooms and plots a course.
func _map(player: PlayerScreen) -> void:
	var table: Vector2 = SchoolPaths.flat(_dive.trial.chart.global_position)
	var beside: Vector2 = table + Vector2(-2.45, 0.4)
	_dive.paths.aim(beside, 1)
	_expect(_walk(player, beside), "to the chart table")
	_expect(player.hint() == "Рассмотреть карту", "read the chart")
	player.press(&"use", true)
	simulate(player, 0.4)
	_expect(player.menu.has_action("reef-room/room_terrace"), "rooms on the chart")
	await _capture("palace_chart")
	player.command("reef-room/room_terrace")
	_expect(not player.menu.visible and _hero.destination == "room", "course to the gardens")
	_expect(follow(player, 40) and _dive.trial.storey == 2, "ride to the hanging gardens")


func _home(player: PlayerScreen) -> void:
	var king: Vector2 = SchoolPaths.flat(School.point(_dive.paths.waypoints.king))
	_expect(_walk(player, king) and _dive.trial.storey == 0, "ride down to the king")
	_expect(_walk(player, SchoolPaths.flat(School.point(_dive.paths.waypoints.landing))), "way out")
	player.command("reef-exit")
	simulate(player, 1.5)
	_expect(not _dive.active, "surface")


## The same views on both sides of the palace walls. Freeze time while
## switching the visibility tests so every fish keeps its exact pose.
func _chambers(player: PlayerScreen) -> void:
	var measure: bool = "--measure-chambers" in OS.get_cmdline_user_args()
	var samples: Dictionary[String, Vector3] = {
		"observatory": Vector3(-12.5, PI, -20.4),
		"looking_east": Vector3(-12.5, -PI / 2, -20.4),
		"gallery": Vector3(0, 0, 6.2),
		"entry": Vector3(0, PI, 5.7),
		"throne": Vector3(0, PI, -16),
		"walk": Vector3(-12.6, PI, -6.65),
		"lobby": Vector3(-12.6, 0, 2.4),
		"street": Vector3(0, 0, 18.3),
		"return": Vector3(0, PI, 26.5),
		"bell_house": Vector3(0, 0, 29.5),
	}
	var screens: bool = player.viewport.use_occlusion_culling
	_dive.trial.lights = 3
	for key: String in samples:
		var pose: Vector3 = samples[key]
		_hero.place(_at(_dive, pose.x, pose.z), pose.y)
		_dive.trial.arrived()
		simulate(player, 0.8)
		var benchmark: bool = measure and key in ["observatory", "gallery", "street"]
		await _frames(12)
		await _chamber_frame(key + "_full", benchmark)
		player.viewport.use_occlusion_culling = false
		if screens:
			await _chamber_frame(key + "_open", benchmark)
		_dive.show_all_shoals()
		await _chamber_frame(key + "_original", benchmark)
		player.viewport.use_occlusion_culling = screens
	_camera_turns(_dive._shoals)
	_dive.leave()
	simulate(player, 1.5)
	_expect(not _dive.active and not player.viewport.use_occlusion_culling, "return to surface")


func _chamber_frame(tag: String, benchmark: bool) -> void:
	if benchmark:
		await _measure(tag)
		return
	await _capture(tag)
	var calls: int = int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
	var faces: int = int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
	print("CHAMBER ", tag, " ", _hero.location, " ", calls, " ", faces)


func _warmup() -> void:
	await _frames(22)


func _finished(frame: int) -> bool:
	return frame >= 150


## Follow a full turn at the water's edge. A camera may discard swimmers
## behind it, but never alter a pose, colour or the joining of a jelly.
func _camera_turns(shoals: Shoals) -> void:
	var eye: Camera3D = Camera3D.new()
	shoals.add_child(eye)
	eye.position = Vector3(3, -2, 17)
	var fish: MultiMesh = (shoals.get_node("fish") as MultiMeshInstance3D).multimesh
	var caps: MultiMesh = (shoals.get_node("cap") as MultiMeshInstance3D).multimesh
	var silk: MultiMesh = (shoals.get_node("threads") as MultiMeshInstance3D).multimesh
	var batches: Array[MultiMesh] = [fish, caps, silk]
	var omitted: int = 0
	var seen: int = 0
	var consistent: bool = true
	for i: int in range(18):
		var time: float = i * 0.63
		eye.rotation.y = TAU * i / 18
		shoals.animate(time)
		var original: Array[Dictionary] = []
		for batch: MultiMesh in batches:
			consistent = consistent and batch.visible_instance_count == batch.instance_count
			original.append(_poses(batch))
		shoals.animate(time, eye)
		consistent = consistent and caps.visible_instance_count == silk.visible_instance_count
		for j: int in range(caps.visible_instance_count):
			var top: Vector3 = caps.get_instance_transform(j).origin
			consistent = consistent and top == silk.get_instance_transform(j).origin
		for index: int in range(batches.size()):
			var current: Dictionary[Transform3D, Color] = _poses(batches[index])
			var all_poses: Dictionary[Transform3D, Color] = original[index]
			for pose: Transform3D in current:
				consistent = consistent and all_poses.has(pose) and all_poses[pose] == current[pose]
			for pose: Transform3D in all_poses:
				var world: Transform3D = shoals.global_transform * pose
				if _in_frame(eye, world, batches[index].mesh.get_aabb()):
					consistent = consistent and current.has(pose)
					seen += 1
				elif not current.has(pose):
					omitted += 1
	_expect(consistent, "preserve visible fish, tentacles and colours during a full turn")
	_expect(seen > 0 and omitted > 0, "camera samples both sides of the frustum")
	eye.free()


## A fin can enter the picture before the body of the fish.
func _in_frame(eye: Camera3D, pose: Transform3D, bounds: AABB) -> bool:
	if eye.is_position_in_frustum(pose.origin):
		return true
	for corner: int in range(8):
		if eye.is_position_in_frustum(pose * bounds.get_endpoint(corner)):
			return true
	return false


func _poses(batch: MultiMesh) -> Dictionary[Transform3D, Color]:
	var result: Dictionary[Transform3D, Color] = {}
	for index: int in range(batch.visible_instance_count):
		result[batch.get_instance_transform(index)] = batch.get_instance_color(index)
	return result
