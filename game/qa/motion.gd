extends SchoolProbe

## Playable motion is advanced at 60 Hz. In the optional reel, sample
## both simulation steps together and save the actual rendered viewport.
const DT: float = 1.0 / 60
var record: bool = false
var output: String
var frame: int = 0
var player: PlayerScreen
var stage: Stage
var walker: Traveller
var hero: SchoolActor
var camera: Camera3D
var worst_boot: float = 0
var worst_hold: float = 0


func exercise() -> void:
	player = pupil()
	stage = player.world
	walker = stage.traveller
	hero = walker.hero
	camera = stage.camera
	output = OS.get_environment("WINTER_RESULTS")
	record = (
		not OS.has_feature("web")
		and "--reel" in OS.get_cmdline_user_args()
		and not output.is_empty()
	)
	if record:
		DirAccess.make_dir_recursive_absolute(output.path_join("frames"))
	player.ui.hide()
	if game.players.size() > 1:
		var second: PlayerScreen = pupil(1)
		second.command("travel_day/28")
		second.ui.hide()
		second.world.traveller.home()
		simulate(second, 0.6)
	player.command("travel_day/28")
	simulate(player, 0.38)
	await _courtyard()
	await _steps()
	await _wand()
	await _swim()
	await _ride(false)
	await _ride(true)
	await _portrait()
	_expect(frame > 800, "all poses captured")
	print("MOTION samples ", frame, " at 30 Hz, recording ", record)


func _tick() -> void:
	for step: int in range(2):
		player.tick(DT)
		if game.players.size() > 1:
			var second: PlayerScreen = game.players[1]
			second.tick(DT)
			second.world.refresh_partner(stage)


func _shot(look: Vector3, offset: Vector3, fov: float) -> void:
	var size: Vector2 = camera.get_viewport().get_visible_rect().size
	var margin: float = clampf(1.33 * size.y / size.x, 1.0, 2.4)
	camera.fov = rad_to_deg(2 * atan(tan(deg_to_rad(fov * 0.5)) * margin))
	camera.position = look + offset
	camera.look_at(look)


func _frame(phase: String = "") -> void:
	if record:
		await _frames(1)
		var photo: Image = game.get_viewport().get_texture().get_image()
		var destination: String = output.path_join("frames/%05d.jpg" % frame)
		if photo.save_jpg(destination, 0.965) != OK:
			_expect(false, "write motion frame")
			record = false
	elif phase:
		await _capture("motion_" + phase)
	frame += 1


func _courtyard() -> void:
	var path_origin: Vector2 = SchoolPaths.flat(player.context.paths.spawns[0])
	walker.place(path_origin + Vector2(1.04, 3.28), 0)
	simulate(player, 0.41)
	var angle: float = walker.yaw
	var depart: Vector3 = hero.position
	var apex: float = 0
	var lead: int = -1
	var switched: bool = false
	for i: int in range(91):
		if i == 12:
			player.controls.keys[&"up"] = true
		if i == 32:
			player.press(&"jump", true)
			lead = hero.lead
		if i == 67:
			player.controls.keys.clear()
		_tick()
		if walker.air_time > 0 and hero.lead != lead:
			switched = true
		apex = maxf(apex, walker.jump_height)
		var weight: float = float(i) / 90.0
		var point: Vector3 = hero.position + Vector3.UP * (0.93 - walker.jump_height * 0.18)
		var azimuth: float = angle + lerpf(2.21, 0.27, smoothstep(0, 1, weight))
		var eye: Vector3 = Vector3(0, 0.31 + weight * 0.68, 3.12 + weight * 0.4).rotated(
			Vector3.UP, azimuth
		)
		_shot(point, eye, 45)
		var phase: String = ""
		if i == 20:
			phase = "walk"
		elif i == 41:
			phase = "jump"
		elif i == 53:
			phase = "land"
		await _frame(phase)
		if i == 28 and not record and ArtPack.gpu_skin:
			await _garment()
	_expect(apex > 0.85 and not switched, "same leading knee until landing")
	_expect(hero.position.distance_to(depart) > 5.6, "motion across the snow")
	if game.players.size() > 1:
		var second: Stage = game.players[1].world
		var duplicate: SchoolActor = second.partner
		_expect(duplicate.visible and duplicate.coat != null, "costume in the other camera")
		var waves: Vector4 = duplicate.coat.get_shader_parameter("fabric_waves")
		_expect(
			waves.is_equal_approx(hero.fabric.waves),
			"cape and hat keep the same phase across views"
		)


func _garment() -> void:
	var eye: Transform3D = camera.transform
	var fov: float = camera.fov
	var point: Vector3 = hero.position + Vector3.UP * 0.91
	_shot(point, Vector3(-1.3, 0.12, 2.7), 39.0)
	var view: Viewport = camera.get_viewport()
	await _capture("motion_cloak")
	var flowing: Image = view.get_texture().get_image()
	var wind: Vector4 = hero.fabric.waves
	hero.coat.set_shader_parameter("fabric_waves", Vector4.ZERO)
	await _frames(3)
	var flat: Image = view.get_texture().get_image()
	hero.fabric.apply(hero.coat)
	await _frames(3)
	var restored: Image = view.get_texture().get_image()
	var count: int = 0
	var tested: int = 0
	var center: Vector2i = Vector2i(camera.unproject_position(point))
	var span: int = roundi(minf(flowing.get_height() * 0.32, flowing.get_width() * 0.37))
	for x: int in range(center.x - span, center.x + span, 2):
		for y: int in range(center.y - span, center.y + span, 2):
			if x < 0 or y < 0 or x >= flat.get_width() or y >= flat.get_height():
				continue
			tested += 1
			var first: float = flowing.get_pixel(x, y).get_luminance()
			var second: float = flat.get_pixel(x, y).get_luminance()
			var third: float = restored.get_pixel(x, y).get_luminance()
			if absf(first - third) < 0.012 and absf(first - second) > 0.051:
				count += 1
	print("CLOAK pixels ", count, " of ", tested, " wave ", wind)
	_expect(wind.w > 0.42 and count > tested * 0.001, "cloth changes the rendered silhouette")
	camera.transform = eye
	camera.fov = fov


func _steps() -> void:
	var floor_piece: SceneLayout.Shape
	for tile: SceneLayout.Shape in player.context.paths.layout._shapes:
		if tile.treads == 28:
			floor_piece = tile
			break
	if not floor_piece:
		_expect(false, "front stair")
		return
	var plane: Transform2D = floor_piece.inverse.affine_inverse()
	var start: Vector2 = plane * Vector2(0, floor_piece.extent.y + 0.69)
	walker.place(start, atan2(plane.y.x, plane.y.y))
	player.controls.keys[&"up"] = true
	var rise: float = walker.floor_y
	var greatest: float = 0
	for i: int in range(86):
		_tick()
		var weight: float = School.smooth(0, 1, i / 85.0)
		var look: Vector3 = hero.position + Vector3.UP * lerpf(0.93, 1.03, weight)
		var eye: Vector3 = Vector3(-3.21, 0.21, 0.0).rotated(Vector3.UP, 0.08 - 0.55 * weight)
		_shot(look, eye, 45.5)
		greatest = maxf(greatest, absf(walker.floor_y - rise))
		rise = walker.floor_y
		var id: String = "steps%d" % i if i in [31, 36, 39] else ""
		await _frame(id)
	player.controls.keys.clear()
	_expect(rise > 3.36 and greatest < 0.064, "smooth ascent with an independent pair of feet")


func _wand() -> void:
	var focus: Vector3 = Vector3.INF
	var light: Lanterns.Lamp
	for lamp: Lanterns.Lamp in stage.lights.lights:
		if lamp.piece and lamp.piece.name == "West2":
			focus = lamp.at
			light = lamp
			break
	if not focus.is_finite():
		_expect(false, "west lantern")
		return
	walker.place(SchoolPaths.flat(focus) + Vector2(3.31, 0.51), 1.01)
	simulate(player, 0.51)
	var lit: bool = light.active
	var worst: float = 0
	var previous: Vector3 = hero.joint(&"arm_1_wrist")
	var max_delta: float = 0
	for i: int in range(63):
		if i == 11 or i == 36:
			var hit: WandAim = stage.pick(camera.unproject_position(focus), false)
			_expect(
				hit.kind == WandAim.Target.LAMP and hit.point.distance_to(focus) < 0.02,
				"visible light"
			)
			stage.cast_at(hit)
		if i == 31:
			_expect(light.active != lit, "light goes out on impact")
		_tick()
		var wrist: Vector3 = hero.joint(&"arm_1_wrist")
		var tip: Vector3 = hero.joint(&"arm_1_tip")
		if i in [16, 17, 18, 19, 41, 42, 43]:
			worst = maxf(worst, rad_to_deg((tip - wrist).angle_to(focus - wrist)))
		max_delta = maxf(max_delta, previous.distance_to(wrist))
		previous = wrist
		var center: Vector3 = hero.position.lerp(focus, 0.46) + Vector3.UP * 0.43
		var offset: Vector3 = Vector3(-0.88, 0.19, -4.31).rotated(Vector3.UP, -0.15 + i * 0.0045)
		_shot(center, offset, 41)
		await _frame("wand" if i == 17 else "")
	print("CAST angle %.6f wrist %.4f" % [worst, max_delta])
	_expect(
		worst < 0.06 and max_delta < 0.29 and light.active == lit,
		"wand direction and step of casting hand"
	)


func _swim() -> void:
	player.command("travel_day/65")
	var middle: Vector2 = SchoolPaths.flat(stage.lake.water.global_position)
	walker.place(middle + Vector2(0, 3.7), 0)
	simulate(player, 0.41)
	var stroke: float = 0
	var previous: Vector3 = hero.to_local(hero.joint(&"arm_1_wrist"))
	for i: int in range(80):
		if i == 9:
			player.controls.keys[&"up"] = true
		if i == 61:
			player.controls.keys.clear()
		_tick()
		var now: Vector3 = hero.to_local(hero.joint(&"arm_1_wrist"))
		stroke = maxf(stroke, now.distance_to(previous))
		previous = now
		var focus: Vector3 = hero.position + Vector3.UP * 1.14
		var eye: Vector3 = Vector3(0, 0.52, 3.45).rotated(Vector3.UP, PI - 0.37 - i * 0.013)
		_shot(focus, eye, 42)
		await _frame("swim" if i == 33 else "")
	print("SWIM wrist ", stroke, " at ", walker.point, " depth ", walker.swimming)
	_expect(stroke < 0.17 and walker.swimming > 0.89, "continuous stroke")


func _ride(broom: bool) -> void:
	var pilot: Pilot = stage.flight
	var id: String = "broom" if broom else "griffin"
	player.command("travel_day/3" if broom else "travel_day/26")
	var start: Dictionary = player.context.paths.site("yard")
	var offset: Vector2 = Vector2(4.93, 0.32) if broom else Vector2(0.75, 2.31)
	walker.place(SchoolPaths.flat(School.point(start)) + offset, School.number(start.angle))
	simulate(player, 0.69)
	var jump: float = 0
	var current: Vector3 = hero.position
	var change: float = 0
	var base: Vector3 = hero.to_local(hero.joint(&"arm_0_wrist"))
	var rotation: Quaternion = hero.basis.get_rotation_quaternion()
	var turn: float = 0
	var gap: float = 0
	var start_yaw: float = walker.yaw
	for i: int in range(114):
		if i == 14:
			player.press(&"broom" if broom else &"griffin", true)
			_expect(pilot.active and pilot.broom == broom, "start " + id)
			if not pilot.active:
				return
		_tick()
		var hand: Vector3 = hero.to_local(hero.joint(&"arm_0_wrist"))
		change = maxf(change, hand.distance_to(base))
		base = hand
		jump = maxf(jump, hero.position.distance_to(current))
		current = hero.position
		turn = maxf(turn, rad_to_deg(rotation.angle_to(hero.basis.get_rotation_quaternion())))
		rotation = hero.basis.get_rotation_quaternion()
		if pilot.active and hero.riding >= 0.99:
			gap = maxf(gap, _contact(pilot))
		var t: float = float(i) / 113
		var unfold: float = School.smooth(0.08, 0.59, t)
		var length: float = lerpf(3.48, 4.14 if broom else 7.8, unfold)
		var elevation: float = lerpf(0.45, 0.84, unfold)
		var spin: float = start_yaw + lerpf(-2.41, -0.8, t)
		if not broom:
			spin = start_yaw + lerpf(-2.17, -2.86, t)
			elevation += 2.16 * unfold
			length += 0.65 * unfold
		var angle: float = start_yaw + _landing_angle(pilot)
		var arrival: float = School.smooth(0.47, 1, t)
		var aim: float = lerp_angle(spin, angle, arrival)
		var range_now: float = lerpf(length, 4.89 if broom else 7.21, arrival)
		var height: float = lerpf(elevation, 0.48 if broom else 1.81, arrival)
		var eye: Vector3 = Vector3(0, height, range_now).rotated(Vector3.UP, aim)
		var subject: float = lerpf(0.89, 0.52 if broom else 0.1, unfold)
		var focus: Vector3 = hero.position + Vector3.UP * lerpf(subject, 0.52, arrival)
		_shot(focus, eye, 47 + arrival)
		await _frame(id + "_%d" % i if i in [27, 38, 64, 100] else "")
	print("MOUNT ", id, " wrist %.3f step %.3f turn %.3f gap %.3f" % [change, jump, turn, gap])
	_expect(change < 0.18 and jump < 1.2 and turn < 19, "continuous mount " + id)
	_expect(gap < (0.078 if broom else 0.049), "contact with hands and feet " + id)
	if not broom:
		print("CONTACT pommel %.5f stirrups %.5f" % [worst_hold, worst_boot])
		_expect(worst_hold < 0.008 and worst_boot < 0.008, "saddle hand and boot sockets")
	player.press(&"broom" if broom else &"griffin", true)
	var seconds: float = 0
	while pilot.active and seconds < 20:
		_tick()
		seconds += 2 * DT
		var point: Vector3 = hero.position + Vector3.UP * 0.52
		_shot(
			point,
			Vector3(0, 0.48 if broom else 1.81, 4.89 if broom else 7.21).rotated(
				Vector3.UP, walker.yaw + _landing_angle(pilot)
			),
			48
		)
		await _frame()
	_expect(not pilot.active and pilot.returning > 0, "land " + id)
	if pilot.active:
		return
	await _dismount(pilot, id)


func _landing_angle(pilot: Pilot) -> float:
	return 1.24 if pilot.broom else -3.08


func _dismount(pilot: Pilot, id: String) -> void:
	var previous: Vector3 = hero.joint(&"arm_0_wrist")
	var last: float = hero.riding
	var gap: float = 0
	var angle: float = walker.yaw + _landing_angle(pilot)
	for i: int in range(31):
		_tick()
		var current: Vector3 = hero.joint(&"arm_0_wrist")
		gap = maxf(gap, current.distance_to(previous))
		previous = current
		if hero.riding > last + 0.01:
			_expect(false, "monotone dismount " + id)
		last = hero.riding
		var target: Vector3 = hero.position.lerp(pilot.at, 0.38) + Vector3.UP * 0.82
		var t: float = smoothstep(0, 1, i / 30.0)
		var focus: Vector3 = (hero.position + Vector3.UP * 0.52).lerp(target, t)
		var distance: float = lerpf(4.89 if pilot.broom else 7.21, 4.52, t)
		var height: float = lerpf(0.48 if pilot.broom else 1.81, 0.68, t)
		_shot(focus, Vector3(0, height, distance).rotated(Vector3.UP, angle), 48)
		await _frame(id + "_off" if i == 10 else "")
	print("DISMOUNT ", id, " wrist step ", gap)
	_expect(last == 0 and hero.riding == 0 and gap < 0.62, "soft landing " + id)


func _contact(pilot: Pilot) -> float:
	var rider: SkyRider = pilot.mount
	if pilot.broom:
		var far: float = 0
		for i: int in range(2):
			var palm: Vector3 = rider.broom.to_local(hero.joint("arm_%d_wrist" % i))
			var grip: Vector3 = Vector3(
				0, 0.09 - (palm.z + 0.55) * 0.19, clampf(palm.z, -0.84, -0.49)
			)
			far = maxf(far, palm.distance_to(grip))
		return far
	var wrist: Vector3 = hero.joint(&"arm_0_wrist")
	var difference: float = wrist.distance_to(rider.griffin.joint(&"pommel"))
	worst_hold = maxf(worst_hold, difference)
	for i: int in range(2):
		var target: Vector3 = rider.griffin.joint("stirrup_%d" % i)
		var sole: Vector3 = hero.joint("leg_%d_ankle" % i, SaddlePose.FOOT)
		worst_boot = maxf(worst_boot, target.distance_to(sole))
		difference = maxf(difference, target.distance_to(sole))
	var seat: Vector3 = rider.griffin.joint(&"seat")
	return maxf(difference, hero.joint(&"pelvis").distance_to(seat))


func _portrait() -> void:
	var teacher: SchoolActor = stage.people[0]
	var spot: Vector2 = SchoolPaths.flat(teacher.position)
	var step: Vector2 = Vector2(-1.46, 2.08)
	walker.place(spot + step, atan2(step.x, step.y))
	simulate(player, 0.36)
	stage.talk(0)
	var smallest: float = 1
	var largest: float = 0
	var gaze: float = 0
	var face: int = teacher.rig.find_bone(&"head")
	var smile: int = teacher.rig.find_bone(&"mouth")
	var eyes: int = teacher.rig.find_bone(&"eyes")
	for i: int in range(90):
		_tick()
		if i < 14:
			continue
		var head: Transform3D = (
			teacher.rig.global_transform * teacher.rig.get_bone_global_pose(face)
		)
		var look: Vector3 = head.origin.direction_to(camera.position)
		gaze = maxf(gaze, rad_to_deg(look.angle_to(-head.basis.z)))
		var eye: float = teacher.rig.get_bone_pose_scale(eyes).y
		var jaw: float = teacher.rig.get_bone_pose_position(smile).length()
		smallest = minf(smallest, eye)
		largest = maxf(largest, jaw)
		await _frame("hello" if i == 47 else "")
	print("PORTRAIT gaze ", gaze, " opening ", largest, " blink ", smallest)
	_expect(stage.lens.visible != player.save.economy, "portrait focus follows quality settings")
	_expect(gaze < 12 and largest > 0.01, "speaking portrait looks at the viewer")
	stage.close_talk()
	simulate(player, 0.46)
	_expect(not stage.lens.visible, "depth of field off on return")
