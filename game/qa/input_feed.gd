extends Node

## A read-only view of the regular controls for end-to-end keyboard, gamepad
## and touch tests in the browser. The driver sends normal OS events. This
## node is only installed for --verify --inputs, using the isolated ledger.
var _wand: bool = "--wand" in OS.get_cmdline_user_args()
var _game: WinterGame
var _remaining: float = 0


func _ready() -> void:
	_game = get_parent() as WinterGame


func _process(delta: float) -> void:
	_remaining -= delta
	if _remaining > 0 or _game._rebuilding:
		return
	_remaining = 0.08
	var views: Array[Dictionary] = []
	for player: PlayerScreen in _game.players:
		# The driver flies without repeating the practical lessons.
		if "--novice" not in OS.get_cmdline_user_args():
			for skill: String in AirSchool.COURSES:
				player.save.learn(skill)
		views.append(_view(player))
	print("INPUT_STATE ", JSON.stringify(views))


func _point(point: Vector2) -> Array[float]:
	return [point.x, point.y]


func _view(player: PlayerScreen) -> Dictionary:
	var page: SpellPage = player.panel()
	var buttons: Dictionary = {}
	for id: String in page.hits:
		var at: Vector2 = page.hits[id].get_center()
		if page.action_at(at) == id:
			buttons[id] = _point(player.position + at)
	var view: Dictionary = {
		"buttons": buttons,
		"focus": page.focused,
		"size": _point(player.size),
		"screen": _point(Vector2(player.viewport.size)),
		"mobile": PhoneGraphics.enabled,
		"economy": player.save.economy,
		"player": player.save.player,
		"device": player.controls.device,
		"hero": player.save.hero_name(),
		"house": player.save.house,
		"day": player.save.day,
		"muted": player.save.muted,
		"levels": player.save.levels,
		"playing": player.is_playing(),
		"clock": player.context.clock,
	}
	if player.transfer:
		view.page = player.transfer.page
		view.message = player.transfer.description
		return view
	if player.wardrobe:
		var editor: WardrobePage = player.wardrobe
		view.page = "creator"
		view.draft = editor.draft.encode()
		view.winter = editor.winter
		view.angle = editor.angle
		view.typing = editor.typing()
		buttons.name = _point(player.position + editor._input_name.get_rect().get_center())
		buttons.portrait = _point(player.position + editor.portrait.get_center())
		return view
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	view.page = player.menu.page if player.menu.visible else "play"
	if stage.assembly:
		view.page = "assembly"
		view.step = stage.assembly.state
	view.partner = player.ui.buddy.text
	view.partner_visible = stage.partner != null and stage.partner.is_visible_in_tree()
	view.lessons = player.save.lessons
	view.stick = _point(player.position + player.ui.stick_area().get_center())
	view.hint = player.ui.action
	view.point = _point(walker.point)
	view.place = walker.location
	view.yaw = walker.yaw
	view.tilt = walker.tilt
	view.altitude = walker.jump_height
	view.route = walker.destination
	view.air = stage.flight.active
	view.broom = stage.flight.broom
	view.race = stage.flight.race.elapsed
	view.cast = walker.hero.spell
	view.tray = _point(player.save.tray)
	view.time = stage.time
	view.zoom = stage.camera.fov
	if _wand:
		_wand_state(player, view)
	if player.menu.activity is PhotoStudio:
		var studio: PhotoStudio = player.menu.activity
		view.format = studio.camera.ratio
		view.grid = studio.camera.grid
		view.portrait = studio.camera.portrait
		view.theta = studio.camera.theta
		view.shots = player.album.serial
	return view


func _wand_state(player: PlayerScreen, view: Dictionary) -> void:
	var stage: Stage = player.world
	var reticle: WandAim = player.ui.reticle.target
	view.aim = ""
	if reticle:
		view.aim = str(WandAim.Target.keys()[reticle.kind])
		view.aim_at = _point(reticle.center * player.size / reticle.viewport)
		view.aim_radius = reticle.size / reticle.pixel_scale
	var spots: Dictionary = {}
	var frame: Rect2 = Rect2(Vector2(15, 102), player.size - Vector2(30, 184))
	if stage.clock.room:
		for prop: EnchantedProp in stage.clock.room.targets:
			var point: Vector2 = stage.project(prop.aim(), player.size)
			if frame.has_point(point):
				spots["prop" + str(prop.index)] = _point(point)
	else:
		for lamp: Lanterns.Lamp in stage.lights.lights:
			if (
				not lamp.piece
				or not lamp.piece.name in [&"West1", &"Staircase", &"LanternTree", &"East1"]
			):
				continue
			var name: String = lamp.piece.name
			if spots.has(name):
				continue
			var point: Vector2 = stage.project(lamp.at, player.size)
			if not frame.has_point(point) or player.ui.action_at(point):
				continue
			var hit: WandAim = stage.pick(stage.camera.unproject_position(lamp.at), false)
			if hit.kind == WandAim.Target.LAMP and stage.lights.lights[hit.index] == lamp:
				spots[name] = _point(point)
		for index: int in range(stage.stars.size()):
			var star: Node3D = stage.stars[index]
			var point: Vector2 = stage.project(star.position, player.size)
			if star.visible and frame.has_point(point) and player.ui.action_at(point).is_empty():
				spots["star" + str(index)] = _point(point)
	view.candidates = spots
	view.caught = player.save.caught.size()
	view.dark = stage.context.dark_lamps.size()
