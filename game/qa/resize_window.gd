extends SchoolProbe


## Reproduce expanding the window *after* entering the courtyard. A large
## initial viewport alone does not test the resize signal or input mapping.
func exercise() -> void:
	var window: Window = game.get_window()
	var first: Vector2i = game.initial_window
	await _capture("opening")
	_expect(window.size == first, "first scene never resizes the window")
	_expect(
		is_equal_approx(
			window.content_scale_factor, DisplayServer.screen_get_scale(window.current_screen)
		),
		"canvas honours system scale"
	)
	for slot: int in range(game.players.size()):
		var student: PlayerScreen = pupil(slot)
		simulate(student, 0.4)
	await _inspect("initial")
	var screen: int = window.current_screen
	var available: Rect2i = DisplayServer.screen_get_usable_rect(screen)
	var modes: bool = "--window-modes" in OS.get_cmdline_user_args()
	if modes:
		window.mode = Window.MODE_MAXIMIZED
		await _settle(window, Window.MODE_MAXIMIZED)
	else:
		window.size = available.size - (window.get_size_with_decorations() - window.size)
	await _inspect("maximized")
	_expect(window.size.x >= first.x and window.size.y >= first.y, "expanded window")
	if modes:
		window.mode = Window.MODE_FULLSCREEN
		await _settle(window, Window.MODE_FULLSCREEN)
		await _inspect("fullscreen")
		window.mode = Window.MODE_WINDOWED
		await _settle(window, Window.MODE_WINDOWED)
	window.size = first
	await _inspect("restored")
	_expect(window.size == first, "back to original size")


func _settle(window: Window, mode: Window.Mode) -> void:
	var before: int = Time.get_ticks_msec()
	while window.mode != mode and Time.get_ticks_msec() - before < 3000:
		await _frames(1)
	await game.get_tree().create_timer(0.65).timeout
	_expect(window.mode == mode, "window mode %d" % mode)


func _inspect(label: String) -> void:
	await _frames(6)
	var window: Window = game.get_window()
	var scale: float = window.content_scale_factor
	for player: PlayerScreen in game.players:
		player.tick(1.0 / 60)
		var actual: Vector2i = player.viewport.size
		var pixels: Vector2i = Vector2i((player.picture.size * scale).round())
		print("DISPLAY ", label, " window ", window.size, " panel ", pixels, " scene ", actual)
		_expect(actual == pixels, "native 3D on " + label)
		_expect(player.picture.texture.get_size() == Vector2(actual), "no stretched texture")
		if game.players.size() == 1:
			_expect((window.size - pixels).length() < 3, "whole window covered")
	await _capture(label)
