extends SchoolProbe

## Include the command, navigation search, first crossing and changes of
## sector in a frame-time sample. Leave the HUD and sounds on, as in play.
const TOUR: Array[String] = [
	"hall",
	"stars",
	"bells",
	"school/0",
	"school/5",
	"school/11",
	"school/8",
	"yard",
	"lake",
	"hut",
	"brew",
	"mill",
	"meadow",
	"pitch",
	"station",
	"yard"
]
const PARTNER: Array[String] = [
	"lake",
	"hut",
	"brew",
	"mill",
	"pitch",
	"station",
	"meadow",
	"yard",
	"hall",
	"school/4",
	"school/9",
	"school/6",
	"stars",
	"bells",
	"school/10",
	"yard"
]
var _step: float = 0.08
var _targets: PackedStringArray
var _goals: PackedVector2Array = []
var _settle: float = 0.0
var _cancelled: bool = false
var _preset: String = ""


func exercise() -> void:
	var pair: bool = game.players.size() == 2
	print(
		"ANDROID_WEB ",
		OS.has_feature("web_android"),
		" prepass ",
		ProjectSettings.get_setting_with_override("rendering/driver/depth_prepass/enable")
	)
	var schedule: PackedStringArray = []
	for arg: String in OS.get_cmdline_user_args():
		if arg.begins_with("--stops="):
			schedule = arg.trim_prefix("--stops=").split(",", false)
		if arg == "--sixty":
			_step = 1.0 / 60
	if schedule.is_empty():
		for i: int in range(TOUR.size()):
			schedule.append(TOUR[i] + ("+" + PARTNER[i] if pair else ""))
	for i: int in range(game.players.size()):
		var player: PlayerScreen = pupil(i)
		player.save.change_day(21 if i == 0 else 0)
		player.world.sync_season()
		player.world.traveller.home()
		simulate(player, 0.41)
	await _frames(3)
	print("READY ", Time.get_ticks_msec())
	for arg: String in OS.get_cmdline_user_args():
		if arg.begins_with("--displays="):
			var displays: PackedStringArray = arg.trim_prefix("--displays=").split(",", false)
			for index: int in range(displays.size()):
				_preset = str(index) + "_" + displays[index] + "_"
				for player: PlayerScreen in game.players:
					_set_display(player, displays[index])
				await _frames(8)
				await _tour(schedule)
			return
	await _tour(schedule)


func _set_display(player: PlayerScreen, option: String) -> void:
	player.world.traveller.home()
	player.resize_game()
	var limit: int = option.trim_suffix("aa").to_int()
	if limit > 0:
		var extent: Vector2 = player.size
		var density: float = minf(PhoneGraphics.density, limit / maxf(extent.x, extent.y))
		player.viewport.size = Vector2i((extent * density).round())
		player.world.pixel_scale = density
		player.viewport.msaa_3d = (
			Viewport.MSAA_2X if option.ends_with("aa") else Viewport.MSAA_DISABLED
		)
	simulate(player, 0.41)


func _tour(schedule: PackedStringArray) -> void:
	var labels: PackedStringArray = []
	for route: String in schedule:
		_targets = route.split("+", false)
		_expect(_targets.size() == game.players.size(), "one destination per screen")
		if _targets.size() != game.players.size():
			return
		var label: String = _preset + route.replace("/", "_").replace("+", "_")
		if label in labels:
			label += "_" + str(labels.size())
		labels.append(label)
		_goals.clear()
		_settle = 0
		_cancelled = false
		if "--trace-load" in OS.get_cmdline_user_args():
			LoadTrace.begin_route(label)
		await _measure(label, true)
		LoadTrace.dump()
		for i: int in range(game.players.size()):
			var player: PlayerScreen = game.players[i]
			player.controls.keys.clear()
			var walker: Traveller = player.world.traveller
			if _cancelled or walker.point.distance_to(_goals[i]) > 0.62:
				_expect(
					false,
					"stopped at %s on the way to %s (%s)" % [walker.point, _targets[i], _goals[i]]
				)
				return
			_expect(true, "reached " + _targets[i])


func _warmup() -> void:
	# The previous location is already visible. The next one must not
	# be drawn or prepared before the timer starts.
	await _frames(1)


func _drive(index: int) -> void:
	if LoadTrace.streaming:
		LoadTrace.frame = index
	var resting: bool = true
	for i: int in range(game.players.size()):
		var player: PlayerScreen = game.players[i]
		var walker: Traveller = player.world.traveller
		if index == 0:
			var id: String = _targets[i]
			player.command(id if id.begins_with("school/") else "to/" + id)
			_goals.append(walker.goal)
			if walker.destination.is_empty():
				_cancelled = true
		var moving: bool = not walker.destination.is_empty()
		player.controls.keys[&"guide"] = moving
		resting = resting and not moving
	game._process(_step)
	if resting:
		_settle += _step


func _finished(frame: int) -> bool:
	if frame * _step > 62.0:
		_cancelled = true
	return _cancelled or _settle >= 0.58
