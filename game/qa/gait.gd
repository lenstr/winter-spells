extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var walker: Traveller = player.world.traveller
	simulate(player, 0.44)
	player.command("travel_day/28")
	simulate(player, 0.93)
	player.ui.toast("", 0)
	await _jump(player)
	await _snow(player, other)
	await _stairs(player)
	await _swimming(player)
	_expect(walker.air_time == 0 and walker.jump_height == 0, "dry feet after the swim")


func _jump(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var initial: float = walker.floor_y
	var score: int = player.save.caught.size()
	var before: int = walker.snow.boots
	await _frames(4)
	_expect(player.ui.hits.has("jump"), "jump is available")
	player.press(&"jump", true)
	simulate(player, 0.316)
	await _capture("apex")
	_expect(walker.jump_height > 0.85 and walker.jump_height < 0.88, "ballistic apex")
	_expect(not player.ui.hits.has("jump"), "cannot jump again in midair")
	var time: float = walker.air_time
	player.press(&"jump", true)
	player.press(&"griffin", true)
	_expect(
		not player.world.flight.active and walker.air_time == time, "no double jump or take-off"
	)
	player.command("pause")
	simulate(player, 1.35)
	_expect(walker.air_time == time, "game menu freezes the jump")
	player.command("close")
	simulate(player, 0.415)
	_expect(walker.air_time == 0 and walker.hero.landing > 0.4, "knees flex on impact")
	_expect(walker.snow.boots - before == 2, "two prints on landing")
	_expect(initial == walker.floor_y and score == player.save.caught.size(), "no cast on jump")
	await _capture("knees")
	simulate(player, 0.44)
	_expect(walker.hero.landing == 0, "straighten again")


func _snow(player: PlayerScreen, other: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var marks: SnowTracks = walker.snow
	player.controls.keys[&"up"] = true
	simulate(player, 0.92)
	player.controls.keys[&"sprint"] = true
	simulate(player, 0.33)
	await _capture("run")
	player.controls.keys.clear()
	simulate(player, 0.61)
	print(
		"SNOW steps ",
		marks.boots,
		" paws ",
		marks.paws,
		" at ",
		walker.point,
		" pet ",
		walker.pet.position
	)
	_expect(marks.boots >= 6 and marks.paws >= 6 and marks.visible, "snow boots and paws")
	if other:
		other.world.refresh_partner(player.world)
		_expect(not other.world.partner_tracks.visible, "no snow marks in the other season")
		other.command("travel_day/28")
		simulate(other, 0.31)
		other.world.refresh_partner(player.world)
		_expect(
			(
				other.world.partner_tracks.visible
				and other.world.partner_tracks.multimesh == marks.multimesh
			),
			"shared snow trail in winter"
		)
		other.controls.keys[&"up"] = true
		simulate(other, 0.95)
		other.controls.keys.clear()
		_expect(other.world.traveller.snow.paws >= 2, "the kitten leaves a separate track")
		await _capture("shared")
	player.ui.hide()
	var camera: Camera3D = player.world.camera
	camera.fov = 52
	var spot: Vector3 = walker.hero.position + Vector3.BACK * 2
	camera.position = spot + Vector3(1.02, 4.6, 1.9)
	camera.look_at(spot)
	await _capture("footprints")
	if marks.boots >= 2:
		var photo: Image = camera.get_viewport().get_texture().get_image()
		marks.hide()
		await _frames(3)
		var blank: Image = camera.get_viewport().get_texture().get_image()
		marks.show()
		_compare(marks, camera, photo, blank)
	player.ui.show()
	walker.follow(0)
	var total: int = marks.boots + marks.paws
	player.command("journal")
	simulate(player, 9.7)
	_expect(marks.visible and total == marks.boots + marks.paws, "pause preserves impressions")
	player.command("close")
	simulate(player, 9.7)
	_expect(
		not marks.visible and marks.multimesh.visible_instance_count == 0,
		"marks dissolve after 9.5 seconds"
	)
	if other:
		other.world.refresh_partner(player.world)
		_expect(not other.world.partner_tracks.visible, "faded on the other screen too")
	player.controls.keys[&"down"] = true
	simulate(player, 0.64)
	player.controls.keys.clear()
	_expect(marks.visible, "fresh tracks after resting")
	player.command("travel_day/55")
	_expect(
		not marks.visible and marks.boots == 0 and marks.paws == 0, "no prints on thawed ground"
	)


func _compare(marks: SnowTracks, camera: Camera3D, photo: Image, blank: Image) -> void:
	var seen: Array[int] = [0, 0]
	var all: Array[int] = [0, 0]
	var total: Array[float] = [0.0, 0.0]
	for index: int in range(marks.multimesh.visible_instance_count):
		var pose: Transform3D = marks.multimesh.get_instance_transform(index)
		var kind: int = roundi(marks.multimesh.get_instance_custom_data(index).g)
		if camera.is_position_behind(pose.origin):
			continue
		var point: Vector2i = Vector2i(camera.unproject_position(pose.origin))
		var gap: int = clampi(roundi(photo.get_height() * 0.008), 2, 8)
		if not Rect2i(Vector2i.ZERO, photo.get_size()).grow(-gap).has_point(point):
			continue
		var sum: float = 0
		for x: int in range(point.x - gap, point.x + gap):
			for y: int in range(point.y - gap, point.y + gap):
				sum += absf(
					photo.get_pixel(x, y).get_luminance() - blank.get_pixel(x, y).get_luminance()
				)
		var mean: float = sum * 255.0 / (4 * gap * gap)
		all[kind] += 1
		total[kind] += mean
		if mean > 3.0:
			seen[kind] += 1
	print("SNOW_PIXELS seen ", seen, " of ", all, " contrast ", total)
	_expect(seen[0] >= 2 and seen[1] >= 2, "footprints change captured pixels")


func _stairs(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var school: SchoolPaths = player.context.paths
	var flight: SceneLayout.Shape
	for tile: SceneLayout.Shape in school.layout._shapes:
		if tile.treads == 28:
			flight = tile
			break
	_expect(flight != null, "front steps")
	if not flight:
		return
	var frame: Transform2D = flight.inverse.affine_inverse()
	var start: Vector2 = frame * Vector2(0, flight.extent.y - 0.18)
	walker.place(start, atan2(frame.y.x, frame.y.y))
	player.command("travel_day/27")
	player.controls.keys[&"up"] = true
	var strikes: int = 0
	var last: Vector3 = walker.camera.position
	var movement: float = 0
	var marks: SnowTracks = walker.snow
	for i: int in range(150):
		player.tick(1.0 / 60)
		movement = maxf(movement, last.distance_to(walker.camera.position))
		last = walker.camera.position
		if walker.feet.strike >= 0:
			strikes += 1
		if i in [51, 54, 57, 60, 63, 66]:
			var camera: Camera3D = walker.camera
			var normal: Vector3 = walker.hero.global_basis.x
			var target: Vector3 = walker.hero.position + Vector3.UP * 0.68
			var old: Transform3D = camera.transform
			camera.position = target + normal * 2.35 + Vector3(0, 0.23, 0.58)
			camera.look_at(target)
			player.ui.hide()
			await _capture("stairs%d" % i)
			camera.transform = old
			player.ui.show()
	player.controls.keys.clear()
	_expect(strikes >= 6 and marks.boots == 0, "step cadence without prints on stone")
	print(
		"STAIRS actual ",
		walker.point,
		" floor ",
		walker.floor_y,
		" strikes ",
		strikes,
		" camera max ",
		movement
	)
	_expect(walker.floor_y > 3 and movement < 0.2, "camera rides the slope")
	await _capture("stairs_view")
	walker.place(start, 0)
	player.controls.keys[&"up"] = true
	simulate(player, 0.48)
	player.press(&"jump", true)
	var seconds: float = 0
	while walker.air_time > 0 and seconds < 1.0:
		seconds += 1.0 / 60
		player.tick(1.0 / 60)
	_expect(seconds < 0.6 and seconds > 0.28, "the higher step shortens a jump")
	player.controls.keys.clear()
	player.command("travel_day/30")
	walker.home()


func _swimming(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	player.command("travel_day/44")
	_expect(journey(player, "to/lake"), "walk to pier")
	var middle: Vector2 = SchoolPaths.flat(player.world.lake.water.global_position)
	walker.guide("swim", "Озеро", middle, 0.75)
	_expect(follow(player), "enter the lake")
	simulate(player, 0.45)
	player.press(&"jump", true)
	await _capture("floating")
	_expect(
		walker.swimming > 0.89 and walker.air_time == 0 and not player.ui.hits.has("jump"),
		"swimming excludes jumping"
	)
	_expect(journey(player, "to/lake"), "return to the jetty")
	simulate(player, 0.43)
	await _frames(2)
	_expect(walker.swimming < 0.03 and player.ui.hits.has("jump"), "walking resumes at the pier")
