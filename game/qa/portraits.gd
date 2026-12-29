extends SchoolProbe

## Recreate the 360 × 300 studio used by the source portrait tests.
## All measurements use the rendered 3D pixels, including skinning and MSAA.
const TILE: Vector2i = Vector2i(360, 300)
const CAST: Array[int] = [-1, -2, -3, 0, 1, 2, 3, 4, 5, 10, 13, 7]
const BACKGROUND: Color = Color("293853")
const SPEECH: Array[float] = [-1.0, 0.32, 1.94, 6.1]
var view: SubViewport
var camera: Camera3D
var display: CanvasLayer
var preview: TextureRect
var actor: SchoolActor
var wardrobe: Progress = Progress.new()


class Contour:
	var area: int = 0
	var split: int = 0
	var bend: float = 0


func exercise() -> void:
	var player: PlayerScreen = pupil()
	player.ui.hide()
	var original: SchoolActor = player.world.people[FriendshipStory.SONYA]
	var initial: String = original.model_key
	var stance: Transform3D = original.transform
	_build_studio()
	for season: String in School.SEASONS:
		await _sheet(season)
	_expect(
		initial == original.model_key and stance == original.transform,
		"studio changes no gameplay pose"
	)
	await _sonya(true)
	await _sonya(false)
	display.free()
	view.free()


func _build_studio() -> void:
	view = SubViewport.new()
	view.size = TILE
	view.own_world_3d = true
	view.render_target_update_mode = SubViewport.UPDATE_DISABLED
	view.msaa_3d = Viewport.MSAA_4X
	game.add_child(view)
	camera = Camera3D.new()
	camera.fov = 26
	camera.near = 0.05
	camera.far = 30
	var room: Environment = Environment.new()
	room.background_mode = Environment.BG_COLOR
	room.background_color = BACKGROUND
	room.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	room.ambient_light_color = Color("ffedff")
	room.ambient_light_energy = 0.39
	camera.environment = room
	view.add_child(camera)
	_light(Vector3(3, 5, -4), Color("ffe6cc"), 1.25)
	_light(Vector3(-2, 3, 2), Color("ffc680"), 1.79)
	actor = SchoolActor.new()
	view.add_child(actor)
	display = CanvasLayer.new()
	display.layer = 119
	game.add_child(display)
	preview = TextureRect.new()
	preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	preview.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var background: ColorRect = ColorRect.new()
	background.color = BACKGROUND
	display.add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	display.add_child(preview)


func _light(at: Vector3, color: Color, power: float) -> void:
	var lamp: DirectionalLight3D = DirectionalLight3D.new()
	lamp.light_color = color
	lamp.light_energy = power
	view.add_child(lamp)
	lamp.position = at
	lamp.look_at(Vector3.ZERO)


func _pose(season: String, id: int, seconds: float, downcast: bool, seated: bool = false) -> void:
	actor.sad = downcast
	actor.speech = seconds
	actor.seated = 1.0 if seated else 0.0
	if id < 0:
		wardrobe.hero = -id - 1
		actor.outfit(wardrobe, season)
	else:
		actor.resident(id, season)
	actor.offset = 0
	actor.time = 2.84
	actor.target = Vector3(0, 1.46, -2)
	# Keep the idle pose stationary while the speech time changes.
	for i: int in range(32):
		actor.time = 2.84 - 1.0 / 60
		actor.animate(1.0 / 60)


func _picture(height: float, distance: float, angle: float) -> Image:
	camera.position = Vector3(sin(angle) * distance, height + 0.09, -cos(angle) * distance)
	camera.look_at(Vector3.UP * height)
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	await _frames(2)
	var pixels: Image = view.get_texture().get_image()
	view.render_target_update_mode = SubViewport.UPDATE_DISABLED
	pixels.convert(Image.FORMAT_RGBA8)
	return pixels


func _sheet(season: String) -> void:
	var album: Image = Image.create_empty(TILE.x * 4, TILE.y * 3, false, Image.FORMAT_RGBA8)
	var wide: bool = season == "summer"
	var angled: bool = season == "spring"
	var faces: int = 0
	for i: int in range(CAST.size()):
		_pose(season, CAST[i], 1.94 if season == "winter" and i >= 3 else -1.0, i == 9, i == 9)
		actor.scale = Vector3.ONE
		actor.animate(0)
		var height: float = 0.98 if wide else 1.419 if i < 3 else 1.524
		var distance: float = 4.7 if wide else 2.08
		var angle: float = 0.43 if season == "autumn" else 0
		if angled:
			angle = -1.35 if i % 2 == 0 else 0.91
		var pixels: Image = await _picture(height, distance, angle)
		if i == 0 and season == "winter":
			actor.coat.set_shader_parameter("weave", 0.0)
			var plain: Image = await _picture(height, distance, angle)
			actor.coat.set_shader_parameter("weave", 1.0)
			var scarf: float = _contrast(pixels, plain, Rect2i(126, 242, 104, 51))
			var face: float = _contrast(pixels, plain, Rect2i(142, 140, 75, 60))
			print("WOOL mean difference on scarf and face ", scarf, " ", face)
			_expect(scarf > 2.8 and face < 0.24, "stitch relief stays off the face")
		var offset: Vector2i = Vector2i(i % 4, floori(i / 4.0)) * TILE
		album.blit_rect(pixels, Rect2i(Vector2i.ZERO, TILE), offset)
		if _present(pixels):
			faces += 1
	_expect(faces == CAST.size(), "twelve lit faces " + season)
	preview.texture = ImageTexture.create_from_image(album)
	await _capture("portraits_" + season)


func _contrast(left: Image, right: Image, patch: Rect2i) -> float:
	var sum: float = 0
	for x: int in range(patch.position.x, patch.end.x):
		for y: int in range(patch.position.y, patch.end.y):
			sum += absf(
				left.get_pixel(x, y).get_luminance() - right.get_pixel(x, y).get_luminance()
			)
	return sum * 255 / patch.get_area()


func _present(pixels: Image) -> bool:
	var backdrop: float = pixels.get_pixel(0, 0).get_luminance()
	var covered: int = 0
	for x: int in range(40, 320, 8):
		for y: int in range(24, 282, 8):
			if absf(pixels.get_pixel(x, y).get_luminance() - backdrop) > 0.094:
				covered += 1
	return covered > 64


func _sonya(worried: bool) -> void:
	var line: Image = Image.create_empty(TILE.x * 4, TILE.y, false, Image.FORMAT_RGBA8)
	var parts: Array[Contour] = []
	var title: String = "sonya" if worried else "reunited"
	for i: int in range(SPEECH.size()):
		_pose("winter", FriendshipStory.SONYA, SPEECH[i], worried)
		var scale_now: float = actor.scale.y
		var frame: Image = await _picture(
			1.45 * scale_now, 1.55 * scale_now, 1.06 if i == 2 else 0.0
		)
		line.blit_rect(frame, Rect2i(Vector2i.ZERO, TILE), Vector2i(i * TILE.x, 0))
		if i != 2:
			var shape: Contour = _lips(frame, worried)
			print(
				"LIPS ",
				title,
				" t ",
				SPEECH[i],
				" area ",
				shape.area,
				" bend ",
				shape.bend,
				" split ",
				shape.split
			)
			parts.append(shape)
	preview.texture = ImageTexture.create_from_image(line)
	await _capture(title)
	for frame: Contour in parts:
		_expect(frame.area > 140 and frame.split < 3, "one continuous lip outline " + title)
		_expect(
			(frame.bend > 0) if worried else (frame.bend < 0), "preserve the expression " + title
		)
	_expect(parts[1].area > maxi(parts[0].area, parts[2].area) * 1.2, "open during speech " + title)


func _lips(frame: Image, worried: bool) -> Contour:
	var result: Contour = Contour.new()
	var top: Array[int] = []
	for x: int in range(120, 240):
		var last: int = -1
		var split: bool = false
		# Match the source test for the frown. Raised smile corners
		# reach another 17 pixels above its 120 × 56 patch.
		for height: int in range(56 if worried else 73):
			var color: Color = frame.get_pixel(x, 227 - height)
			if color.b <= color.g * 0.9:
				continue
			if last >= 0 and height - last > 2:
				split = true
			result.area += 1
			last = height
		if last >= 0:
			top.append(last)
		if split:
			result.split += 1
	if top.size() > 7:
		var margin: int = floori(top.size() / 8.0)
		var corners: float = 0.5 * (top[margin] + top[-1 - margin])
		result.bend = top[floori(top.size() / 2.0)] - corners
	return result
