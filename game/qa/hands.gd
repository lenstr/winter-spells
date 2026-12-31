extends SchoolProbe

## Exercise the same physical input routing as the play window, including
## release events, disconnects, crossing the divider and right-hand Shift.
var left: PlayerScreen
var right: PlayerScreen
var _seats: Array[Controls] = []


func exercise() -> void:
	left = game.players[0]
	right = game.players[1] if game.players.size() > 1 else null
	_seats.append(left.controls)
	if right:
		_seats.append(right.controls)
	if right:
		Controls.assign(_seats, [3, 7])
	else:
		Controls.assign(_seats, [3])
	_button(3, JOY_BUTTON_A, true)
	_button(3, JOY_BUTTON_A, false)
	if right:
		_button(7, JOY_BUTTON_A, true)
		_button(7, JOY_BUTTON_A, false)
	await _wait_for_assembly()
	_expect(left.world != null and left.world.assembly != null, "controller submits wardrobe")
	if not left.world or not left.world.assembly:
		return
	if right:
		_expect(
			right.world != null and right.world.assembly != null,
			"second controller submits independently"
		)
		_button(3, JOY_BUTTON_B, true)
		_button(3, JOY_BUTTON_B, false)
		_button(7, JOY_BUTTON_B, true)
		_button(7, JOY_BUTTON_B, false)
		_simulate_game(2.4)
		_button(7, JOY_BUTTON_DPAD_RIGHT, true)
		_button(7, JOY_BUTTON_DPAD_RIGHT, false)
		_simulate_game(0.1)
		await _capture("devices_choice")
		_expect(
			right.ui.focused == "house/1" and left.ui.focused == "house/0",
			"D-pad selects right house"
		)
		for id: int in [3, 7]:
			_button(id, JOY_BUTTON_A, true)
			_button(id, JOY_BUTTON_A, false)
		_simulate_game(0.5)
		_expect(right.save.house == "grove" and left.save.house == "wing", "independent houses")
		_button(7, JOY_BUTTON_B, true)
		_button(7, JOY_BUTTON_B, false)
	_button(3, JOY_BUTTON_B, true)
	_button(3, JOY_BUTTON_B, false)
	_simulate_game(0.7)
	_expect(left.is_playing() and (not right or right.is_playing()), "controller leaves ceremony")
	if not left.is_playing():
		return
	left.command("cancel_route")
	if right:
		right.command("cancel_route")
	_simulate_game(0.1)
	_expect(
		left.controls.device == 3 and (not right or right.controls.device == 7), "assigned slots"
	)
	var start: Vector2 = left.world.traveller.point
	var next: Vector2 = right.world.traveller.point if right else Vector2.ZERO
	_axis(3, JOY_AXIS_LEFT_X, 0.12)
	_simulate_game(0.34)
	_expect(left.world.traveller.point.distance_to(start) < 0.001, "dead zone")
	_axis(3, JOY_AXIS_LEFT_X, -0.94)
	if right:
		_axis(7, JOY_AXIS_LEFT_Y, -1.0)
	_simulate_game(0.78)
	_expect(left.world.traveller.point.x < start.x - 1.6, "walk left")
	if right:
		_expect(right.world.traveller.point.y < next.y - 1.6, "walk forward on right")
		_expect(absf(right.world.traveller.point.x - next.x) < 0.04, "no horizontal leak")
		_axis(7, JOY_AXIS_LEFT_Y, 0)
	_axis(3, JOY_AXIS_LEFT_X, 0)
	_axis(3, JOY_AXIS_TRIGGER_RIGHT, 0.98)
	_simulate_game(0.1)
	_expect(left.world.traveller.hero.spell > 0, "RT casts")
	_axis(3, JOY_AXIS_TRIGGER_RIGHT, 0)
	var yaw: float = left.world.traveller.yaw
	_axis(3, JOY_AXIS_RIGHT_X, 0.79)
	_simulate_game(0.45)
	_axis(3, JOY_AXIS_RIGHT_X, 0)
	_expect(absf(left.world.traveller.yaw - yaw) > 0.28, "right stick camera")
	if right:
		_expect(absf(right.world.traveller.yaw) < 0.001, "other camera untouched")
	_button(3, JOY_BUTTON_A, true)
	_simulate_game(0.24)
	_expect(left.world.traveller.jump_height > 0.43, "jump A")
	_button(3, JOY_BUTTON_A, false)
	await _capture("devices_cast")
	_simulate_game(0.52)
	await _panels()
	await _keyboard()
	await _fingers()
	await _disconnect()


func _simulate_game(seconds: float) -> void:
	var count: int = ceili(seconds * 60)
	for i: int in range(count):
		game._process(seconds / count)


func _button(device: int, id: JoyButton, down: bool) -> void:
	var event: InputEventJoypadButton = InputEventJoypadButton.new()
	event.device = device
	event.button_index = id
	event.pressed = down
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _axis(device: int, id: JoyAxis, value: float) -> void:
	var event: InputEventJoypadMotion = InputEventJoypadMotion.new()
	event.device = device
	event.axis = id
	event.axis_value = value
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _key(code: Key, down: bool, side: KeyLocation = KEY_LOCATION_UNSPECIFIED) -> void:
	var event: InputEventKey = InputEventKey.new()
	event.physical_keycode = code
	event.keycode = code
	event.location = side
	event.pressed = down
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _tap(index: int, at: Vector2, down: bool, cancel: bool = false) -> void:
	var event: InputEventScreenTouch = InputEventScreenTouch.new()
	event.index = index
	event.position = at
	event.pressed = down
	event.canceled = cancel
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _swipe(index: int, at: Vector2) -> void:
	var event: InputEventScreenDrag = InputEventScreenDrag.new()
	event.index = index
	event.position = at
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _panels() -> void:
	_button(3, JOY_BUTTON_BACK, true)
	_button(3, JOY_BUTTON_BACK, false)
	if right:
		_button(7, JOY_BUTTON_START, true)
		_button(7, JOY_BUTTON_START, false)
	await _capture("devices_panels")
	_expect(
		left.menu.page == "map" and (not right or right.menu.page == "pause"),
		"two independent menus"
	)
	var frozen: float = game.session.clock
	_simulate_game(0.89)
	_expect(game.session.clock == frozen, "all menus pause clock")
	_button(3, JOY_BUTTON_B, true)
	_button(3, JOY_BUTTON_B, false)
	if right:
		_simulate_game(0.29)
		_expect(game.session.clock > frozen and right.menu.visible, "clock active for one")
		_button(7, JOY_BUTTON_A, true)
		_button(7, JOY_BUTTON_A, false)
	_button(3, JOY_BUTTON_START, true)
	_button(3, JOY_BUTTON_START, false)
	left.command("controls")
	await _capture("help_devices")
	_expect(left.menu.activity is SchoolHandbook and left.menu.focused == "help/1", "gamepad help")
	_button(3, JOY_BUTTON_DPAD_RIGHT, true)
	_button(3, JOY_BUTTON_DPAD_RIGHT, false)
	_expect(left.menu.focused == "help/2", "touch guide")
	await _capture("help_touch")
	_button(3, JOY_BUTTON_DPAD_RIGHT, true)
	_button(3, JOY_BUTTON_DPAD_RIGHT, false)
	await _capture("help_keys")
	_expect(left.menu.focused == "help/0", "keyboard help")
	_button(3, JOY_BUTTON_B, true)
	_button(3, JOY_BUTTON_B, false)
	_button(3, JOY_BUTTON_B, true)
	_button(3, JOY_BUTTON_B, false)
	_expect(left.is_playing() and (not right or right.is_playing()), "back to play")


func _keyboard() -> void:
	if right:
		_key(KEY_SHIFT, true, KEY_LOCATION_LEFT)
		_key(KEY_SHIFT, true, KEY_LOCATION_RIGHT)
		_simulate_game(0.17)
		_expect(
			left.controls.held(&"sprint") and not right.controls.held(&"sprint"),
			"left Shift sprints"
		)
		_expect(
			right.world.traveller.jump_height > 0.25 and left.world.traveller.jump_height == 0,
			"right Shift jumps"
		)
		_key(KEY_SHIFT, false, KEY_LOCATION_LEFT)
		_key(KEY_SHIFT, false, KEY_LOCATION_RIGHT)
		_simulate_game(0.7)
		_key(KEY_MINUS, true)
		_key(KEY_MINUS, false)
		_key(KEY_EQUAL, true)
		_key(KEY_EQUAL, false)
		_expect(
			left.menu.page == "inventory" and right.menu.page == "inventory", "two shortcut keys"
		)
		_key(KEY_H, true)
		_key(KEY_H, false)
		_expect(left.menu.visible and not right.menu.visible, "right closes independently")
		_key(KEY_ESCAPE, true)
		_key(KEY_ESCAPE, false)
		_key(KEY_KP_0, true)
		_simulate_game(0.14)
		_expect(right.world.traveller.jump_height > 0.22, "numpad jump")
		_key(KEY_KP_0, false)
		_simulate_game(0.73)
	else:
		_key(KEY_W, true)
		_key(KEY_UP, true)
		_key(KEY_UP, false)
		_expect(left.controls.held(&"up"), "release one of two forward keys")
		_key(KEY_W, false)
		_expect(not left.controls.held(&"up"), "both released")
	_key(KEY_W, true)
	left.focus_changed(false)
	_expect(left.controls.movement() == Vector2.ZERO, "stop on focus loss")
	left.focus_changed(true)
	_key(KEY_W, false)


func _fingers() -> void:
	await _frames(3)
	var joystick: Vector2 = Vector2(80, left.size.y - 93)
	var jump: Vector2 = left.ui.hits.jump.get_center()
	var wand: Vector2 = left.ui.hits.cast.get_center()
	_tap(4, joystick, true)
	_swipe(4, joystick - Vector2(0, 53))
	_simulate_game(0.06)
	_expect(left.controls.stick.length() > 0.98, "touch steering")
	_tap(5, jump, true)
	_tap(6, wand, true)
	_simulate_game(0.18)
	_expect(
		left.world.traveller.jump_height > 0 and left.world.traveller.hero.spell > 0,
		"run jump and cast together"
	)
	await _capture("devices_touch")
	_tap(6, wand, false)
	_tap(5, jump, false)
	var outside: Vector2 = Vector2(left.size.x + 22, joystick.y)
	if right and right.position.y > 0:
		outside = Vector2(joystick.x, left.size.y + 32)
	_swipe(4, outside)
	_expect(
		left.controls.stick.length() > 0.93 and (not right or right.controls.stick == Vector2.ZERO),
		"finger stays with its screen"
	)
	_tap(4, joystick, false, true)
	_expect(
		left.controls.stick == Vector2.ZERO and not left.ui.touch_active,
		"cancel touch without action"
	)
	var face: Vector2 = left.ui.hits.hero.get_center()
	var id: int = left.save.hero
	_tap(2, face, true)
	_tap(2, face, false, true)
	_expect(left.save.hero == id, "cancelled tap does not switch hero")


func _disconnect() -> void:
	_axis(3, JOY_AXIS_LEFT_X, 1)
	if right:
		Controls.assign(_seats, [7])
	else:
		Controls.assign(_seats, [])
	_expect(
		left.controls.device == -1 and left.controls.analog == Vector2.ZERO, "unplug clears motion"
	)
	if right:
		_expect(right.controls.device == 7, "remaining controller keeps assignment")
		Controls.assign(_seats, [])
		Controls.assign(_seats, [4])
		_expect(
			right.controls.device == 4 and left.controls.device == -1, "one controller on right"
		)
		_key(KEY_W, true)
		_axis(4, JOY_AXIS_LEFT_Y, 1.0)
		_expect(
			left.controls.movement().y < -0.9 and right.controls.movement().y > 0.9,
			"keyboard plus controller"
		)
		_key(KEY_W, false)
		_axis(4, JOY_AXIS_LEFT_Y, 0)
		Controls.assign(_seats, [4, 5])
		_expect(left.controls.device == 5 and right.controls.device == 4, "second connects later")
