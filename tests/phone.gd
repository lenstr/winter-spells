extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	_fractional_canvas()
	_desktop_window()
	var original: bool = PhoneGraphics.enabled
	PhoneGraphics.enabled = false
	var desktop: Progress = Progress.new(0)
	_expect(not desktop.economy, "full graphics on desktop")
	var legacy: Dictionary = desktop.encode()
	legacy.erase("phoneHigh")
	PhoneGraphics.enabled = true
	var mobile: Progress = Progress.decode(legacy, 0)
	_expect(mobile.economy, "automatic mobile profile with old saves")
	_expect(Progress.new(1).economy, "automatic mobile profile for the second player")
	mobile.economy = false
	_expect(not mobile.reset().economy, "retain a manual choice after reset")
	var copy: Dictionary = mobile.encode()
	PhoneGraphics.enabled = false
	desktop = Progress.decode(copy, 0)
	_expect(not desktop.economy, "phone did not change desktop")
	desktop.economy = true
	PhoneGraphics.enabled = true
	mobile = Progress.decode(desktop.encode(), 0)
	_expect(not mobile.economy, "desktop did not change phone")
	mobile.economy = true
	PhoneGraphics.enabled = false
	_expect(Progress.decode(mobile.encode(), 0).economy, "desktop preference survives round trip")
	PhoneGraphics.enabled = original
	print("Mobile and desktop preferences and size, failures ", failures)
	quit(1 if failures else 0)


func _fractional_canvas() -> void:
	var game: WinterGame = WinterGame.new()
	var player: PlayerScreen = PlayerScreen.new()
	game.players.append(player)
	for screen: Vector2 in [Vector2(1280, 2856), Vector2(2856, 1280), Vector2(1080, 2340)]:
		for density: float in [1.75, 2.625, 3.0]:
			game.size = screen / density
			game._layout()
			var edge: Vector2 = (player.size * density).round()
			_expect(
				edge.x >= screen.x and edge.y >= screen.y,
				"full coverage %s at %s" % [screen, density]
			)
			_expect(
				maxf(player.size.x - game.size.x, player.size.y - game.size.y) < 1,
				"no hidden controls"
			)
	player.free()
	game.free()


func _desktop_window() -> void:
	var prefix: String = "display/window/size/"
	var width: int = ProjectSettings.get_setting(prefix + "viewport_width")
	var height: int = ProjectSettings.get_setting(prefix + "viewport_height")
	var initial_width: int = ProjectSettings.get_setting(prefix + "window_width_override.macos")
	var initial_height: int = ProjectSettings.get_setting(prefix + "window_height_override.macos")
	_expect(initial_width == width * 2, "Retina launch width")
	_expect(initial_height == height * 2, "Retina launch height")
	var screen: Vector2 = Vector2(3008, 1692)
	_expect(screen * DesktopDisplay.world_scale(2, false) == Vector2(6016, 3384), "native 6K")
	_expect(screen * DesktopDisplay.world_scale(2, true) == screen, "light 3D on Retina")
	_expect(DesktopDisplay.world_scale(1, false) == 1, "full resolution on a regular Mac")
