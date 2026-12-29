extends SchoolProbe

## Same positions, headings and baseline lenses as the source camera suite.
## --verify --scenery --views=viaduct,beyond,forest --season=winter
const LAND: Array[String] = [
	"stones", "viaduct", "beyond", "southField", "pitch", "forest", "meadow", "station"
]
const POINTS: Dictionary[String,Vector3] = {
	"belfryOutside": Vector3(48, 1.5, PI / 2),
	"belfryNear": Vector3(41, 1.5, PI / 2),
	"starsOutside": Vector3(-48, 1.5, -PI / 2),
	"valleyMill": Vector3(53, -10, 0),
	"schoolEntry": Vector3(0, -4.5, 0),
	"schoolDoor": Vector3(0, -14, 0),
	"schoolStairs": Vector3(0, -50, 0),
	"thirdFloor": Vector3(0, -86.7, 0),
	"gardenEntry": Vector3(0, -88.3, 0),
	"meadowRoad": Vector3(-3.3, 175, PI),
	"meadowHill": Vector3(1.9, 207, PI),
	"meadowBend": Vector3(0.65, 238, PI),
	"viaductNight": Vector3(0, 83, 0),
	"stationNight": Vector3(-2, 24, 2.64),
	"boughs": Vector3(-47, 267, 1.94),
	"duel": Vector3(-41, 280.1, -2.35),
	"hollow": Vector3(-60.6, 272, PI / 2),
	"millInside": Vector3(52.58, -24.68, 0),
	"millDoor": Vector3(53, -21.55, 0),
	"millRoom": Vector3(53, -24.72, 0),
	"glide": Vector3(27, 52.61, 0),
	"brewView": Vector3(-23.445, 42.47, PI / 2),
	"polar": Vector3(0, 58.5, PI),
	"polarYard": Vector3(-1.78, 11.02, 0),
	"polarPond": Vector3(30, 37, -2.62),
	"viaduct": Vector3(0, 83, PI),
	"beyond": Vector3(0, 133, 0),
	"southField": Vector3(0, 182, 0),
	"seaside": Vector3(-22.46, 2.99, PI / 2),
	"skate": Vector3(27, 52.61, 0),
	"swim": Vector3(28, 44, -0.5),
	"beach": Vector3(15.2, 45, -1.735),
	"holiday": Vector3(3.03, 9.33, -0.41),
	"hares": Vector3(-12.31, 41.774, 0.52),
	"tree": Vector3(5.3, 1.98, -1.842),
	"fir": Vector3(8.98, 7.37, PI),
	"door": Vector3(-19.32, 42, PI / 2),
	"alcove": Vector3(-23.55, 41.72, 1.14),
	"exit": Vector3(-23.445, 42, -PI / 2),
	"threshold": Vector3(0, -22.3, 0),
	"east": Vector3(11.7, 1.5, -PI / 2),
	"west": Vector3(-11.7, 1.5, PI / 2),
	"bridge": Vector3(3, -15.3, -PI / 2),
	"gate": Vector3(0, 28, 0),
	"shore": Vector3(26, 50, 0.35),
	"return": Vector3(-12, 31, -0.45),
	"paths": Vector3(-39, 27, 0.92),
	"stair": Vector3(0, -3, 0),
	"front": Vector3(-2.6, 11, PI),
	"south": Vector3(4, 14, PI),
	"fork": Vector3(0.5, 241.5, 2.34),
	"alley": Vector3(-45.8, 266.4, 1.86),
	"trail": Vector3(-2.9, 184.3, PI),
	"valleyView": Vector3(0, 185, 0)
}

var references: Dictionary = {}


func exercise() -> void:
	if "--ceremony" in OS.get_cmdline_user_args():
		var guest: PlayerScreen = game.players[0]
		enroll(guest)
		await _capture("invitation")
		_check_clock(guest)
		guest.world.assembly.invite()
		simulate(guest, 2.52)
		_expect(guest.world.assembly.state == &"choice", "hat presents the four houses")
		await _capture("choice")
	var player: PlayerScreen = pupil()
	var list: Array[String] = LAND.duplicate()
	for argument: String in OS.get_cmdline_user_args():
		if argument.begins_with("--season="):
			var season: int = School.SEASONS.find(argument.get_slice("=", 1))
			_expect(season >= 0, "season in camera study")
			player.save.change_day(maxi(season, 0) * 21)
			player.world.sync_season()
		if argument.begins_with("--cameras="):
			var encoded: String = argument.trim_prefix("--cameras=")
			var data: Variant = JSON.parse_string(Marshalls.base64_to_utf8(encoded))
			if not data is Dictionary:
				_expect(false, "camera fixture")
				return
			references = data
		if argument.begins_with("--views="):
			list.assign(argument.get_slice("=", 1).split(",", false))
	for id: String in list:
		if id == "lanterns":
			await _lanterns(player)
		else:
			await _frame(player, id)


func _lanterns(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var stairs: WorldPiece = stage.court.get_node("Architecture/Staircase")
	var post: WorldPiece = stage.court.get_node("Lanterns/East1")
	var previous: float = game.session.clock
	stage.traveller.place(Vector2(0, 7), 0)
	simulate(player, 0.6)
	player.ui.hide()
	stage.traveller.hero.hide()
	stage.traveller.pet.hide()
	stage.effects.hide()
	var nearest: Lanterns.Lamp
	var freestanding: Lanterns.Lamp
	for lamp: Lanterns.Lamp in stage.lights.lights:
		if lamp.piece == post:
			freestanding = lamp
		if lamp.piece != stairs or stairs.to_local(lamp.at).x < 0:
			continue
		if not nearest or lamp.at.y < nearest.at.y:
			nearest = lamp
	_expect(nearest != null, "lamp by the right stair rail")
	if nearest:
		await _glass(stage, nearest, "rail", School.DAY)
	_expect(freestanding != null, "lamp by the east bench")
	if freestanding:
		await _glass(stage, freestanding, "post", 180.0)
	game.session.clock = previous
	stage.effects.show()
	stage.traveller.hero.show()
	stage.traveller.pet.show()
	stage._light()


func _glass(stage: Stage, lamp: Lanterns.Lamp, label: String, clock: float) -> void:
	game.session.clock = clock
	var camera: Camera3D = stage.camera
	camera.position = lamp.at + Vector3(-1.35, 0.28, 3.9)
	camera.look_at(lamp.at)
	camera.fov = 49
	stage._light()
	var initial: bool = lamp.active
	for on: bool in [true, false]:
		if lamp.active != on:
			game.session.toggle_lamp(lamp.key)
		stage.lights.around(lamp.at, stage.time, stage.save.economy)
		_expect(lamp.piece.bulb_lit(lamp.id) == on, "glass state " + label)
		await _capture(label + ("_on" if on else "_off"))
	if lamp.active != initial:
		game.session.toggle_lamp(lamp.key)
	stage.lights.around(lamp.at, stage.time, stage.save.economy)


func _frame(player: PlayerScreen, id: String) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var camera: Camera3D = stage.camera
	var point: Vector3
	var gallery: Node3D
	var previous_time: float = game.session.clock
	if id == "mountainPass":
		stage.skyway.take_paths()
		var pass_road: Vector3 = stage.skyway.paths.road.at(176)
		point = Vector3(pass_road.x, pass_road.z + 1.65, -PI / 2)
		game.session.clock = 30
	elif id.begins_with("gallery"):
		gallery = stage.wings.get_node("Skyways/Bridge_grove")
		var travel: float = -8.42 if id == "galleryStone" else -6.41
		var place: Vector3 = gallery.to_global(Vector3(0, 0, travel))
		point = Vector3(place.x, place.z, gallery.global_rotation.y)
		game.session.clock = 600
	elif POINTS.has(id):
		point = POINTS[id]
	else:
		var key: String = "yard" if id in ["postcard", "dawn", "summit"] else id
		if id.begins_with("hall"):
			key = "hall"
		var place: Dictionary = walker.paths.site(key)
		if place.is_empty():
			_expect(false, "unknown view " + key)
			return
		var angle: float = place.angle
		var location: Vector3 = School.point(place)
		point = Vector3(location.x, location.z, angle)
	if (
		id.ends_with("Night")
		or id.begins_with("meadow")
		or id in ["thirdFloor", "gardenEntry", "schoolEntry", "schoolDoor", "schoolStairs"]
	):
		game.session.clock = School.DAY
	player.save.aurora = id.begins_with("polar")
	walker.hero.show()
	walker.pet.show()
	walker.place(Vector2(point.x, point.y), point.z)
	var inside: bool = (
		walker.area & SchoolPaths.INSIDE != 0
		and walker.paths.zone(walker.point) not in ["mill", "cottage"]
	)
	walker.tilt = 0.02 if inside else 0.207
	if id in ["meadowRoad", "meadowHill", "meadowBend"]:
		walker.tilt = -0.37
	elif id == "mountainPass":
		walker.tilt = -0.29
	elif id == "viaductNight":
		walker.tilt = -0.09
	elif id == "thirdFloor":
		walker.tilt = -0.4
	walker.distance = 4.97 if inside else 4.814
	stage._light()
	for i: int in range(39):
		player.tick(1.0 / 30)
	if id in ["skate", "glide"]:
		player.controls.keys[&"up"] = true
		player.controls.keys[&"sprint"] = true
		for i: int in range(52):
			player.tick(1.0 / 30)
		player.controls.clear()
	player.ui.hide()
	walker.hero.visible = (
		id
		not in ["postcard", "hares", "brewView", "millRoom", "hallFloor", "hallWindow", "hallBooks"]
	)
	walker.pet.visible = walker.hero.visible
	stage.contact.visible = walker.hero.visible
	stage.effects.visible = walker.hero.visible
	match id:
		"hallFloor":
			camera.position = Vector3(2.84, 5.54, -30.8)
			camera.look_at(Vector3(0, 4.5, -37.4))
			camera.fov = 53
		"hallWindow":
			camera.position = Vector3(-4.2, 6.35, -41.7)
			camera.look_at(Vector3(2, 10.51, -37))
			camera.fov = 61
		"hallBooks":
			camera.position = Vector3(2.73, 6.02, -34.22)
			camera.look_at(Vector3(7.67, 6.33, -32.3))
			camera.fov = 54
		"gallerySide":
			camera.position = gallery.to_global(Vector3(0.1, 2.12, -6.98))
			camera.look_at(gallery.to_global(Vector3(-1.32, 1.95, -8)))
			camera.fov = 55
		"galleryStone":
			camera.position = gallery.to_global(Vector3(-0.14, 1.98, -5.54))
			camera.look_at(gallery.to_global(Vector3(0.23, 1.88, -10.51)))
			camera.fov = 56
		"galleryFace":
			camera.position = gallery.to_global(Vector3(0.68, 1.57, -9.52))
			camera.look_at(gallery.to_global(Vector3(0, 1.03, -6.41)))
			camera.fov = 45.4
		"glide":
			camera.position = Vector3(30.44, 1.258, 43.89)
			camera.look_at(Vector3(26.75, 0.91, 40.31))
		"brewView":
			camera.position = Vector3(-21.678, 2.04, 42)
			camera.look_at(Vector3(-25.78, 1.34, 42))
		"millRoom":
			camera.position = Vector3(53, 1.9, -22.67)
			camera.look_at(Vector3(53, 1.87, -26.25))
		"postcard":
			camera.position = Vector3(1.13, 3.34, 13.62)
			camera.look_at(Vector3(3.12, 6.39, -2.52))
		"dawn":
			camera.position = Vector3(45, 34, 73)
			camera.look_at(Vector3(0, 8, -2))
		"summit":
			camera.position = Vector3(-4, 54, -58)
			camera.look_at(Vector3(0, 15, 12))
		"hares":
			camera.position = Vector3(-11.21, 0.69, 40.5)
			camera.look_at(Vector3(-13.46, 0.41, 38.62))
		"valleyView":
			camera.position = Vector3(18, 37, 202)
			camera.look_at(Vector3(0, 1.6, 150))
	_record(id, camera, walker)
	if references.has(id):
		var reference: Dictionary = references[id]
		var position: Vector3 = School.vector(reference.position)
		var direction: Vector3 = School.vector(reference.direction)
		var field: float = reference.field
		camera.position = position
		camera.look_at(position + direction)
		camera.fov = field
		_expect(
			(
				camera.position.distance_to(position) < 0.0001
				and -camera.global_basis.z.dot(direction) > 0.99999
			),
			"source pose " + id
		)
	stage._light()
	stage.lake.update(stage, 0)
	if id in ["schoolEntry", "schoolDoor", "schoolStairs"]:
		_expect(stage.court.sector("hall").is_visible_in_tree(), "hall behind arch " + id)
	if id in ["schoolEntry", "schoolDoor", "schoolStairs", "thirdFloor", "gardenEntry"]:
		var stairs: SchoolSector = stage.academy.sector("gallery")
		for piece: String in ["Landing36", "Stair26", "Landing14", "Stair4"]:
			var part: WorldPiece = stairs.get_node(piece)
			_expect(part.art and part.art.is_visible_in_tree(), id + " connected to " + piece)
	if id in ["belfryOutside", "belfryNear", "starsOutside"]:
		var tower: String = "Observatory" if id == "starsOutside" else "Belfry"
		var windows: MeshInstance3D = stage.court.get_node("Architecture/" + tower + "/Окна башни")
		_expect(
			windows.is_visible_in_tree() and windows.mesh.get_faces().size() == 66,
			"eleven glazed bays " + id
		)
		var material: ShaderMaterial = windows.material_override as ShaderMaterial
		_expect(
			is_same(material.get_shader_parameter("furnished"), id == "belfryNear"),
			"window backing " + id
		)
	if id == "valleyMill":
		var sails: MillSpindle = stage.valley.get_node("Windmill/Sails")
		for frame: int in range(8):
			var before: float = sails.art.rotation.z
			player.tick(1.0 / 60)
			var step: float = angle_difference(before, sails.art.rotation.z)
			_expect(step > 0.003 and step < 0.006, "smooth sails frame " + str(frame))
	await _capture(id)
	if "--show-air" in OS.get_cmdline_user_args():
		var air: WeatherField = stage.weather
		print(
			"AIR ",
			air.is_visible_in_tree(),
			" ",
			air.particles.get_aabb(),
			" ",
			air.particles.multimesh.visible_instance_count,
			" ",
			air.seconds,
			" ",
			air.roof.count,
			" ",
			air.roof.field
		)
		air.hide()
		await _capture(id + "_clear")
	stage.contact.show()
	stage.effects.show()
	game.session.clock = previous_time
	_expect(camera.position.is_finite() and camera.fov <= 96, "finite view " + id)


func _record(id: String, camera: Camera3D, walker: Traveller) -> void:
	var lens: Dictionary = {
		"position": _array(camera.position),
		"direction": _array(-camera.global_basis.z),
		"hero": [walker.point.x, walker.floor_y, walker.point.y],
		"field": camera.fov,
		"dimensions":
		[
			camera.get_viewport().get_visible_rect().size.x,
			camera.get_viewport().get_visible_rect().size.y
		]
	}
	print("LENS ", id, " ", JSON.stringify(lens))


func _array(point: Vector3) -> Array[float]:
	return [point.x, point.y, point.z]
