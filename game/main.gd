class_name WinterGame
extends Control

const SCREEN: PackedScene = preload("res://game/scenes/player.tscn")
var session: SchoolSession
var players: Array[PlayerScreen] = []
var _owners: Dictionary[int, PlayerScreen] = {}
var _key_seats: Dictionary[int, int] = {}
var _key_actions: Dictionary[int, StringName] = {}
var _rebuilding: bool = false
var _focused: bool = true
var _diagnostics: bool = false
var _interactive: bool = false
var _closing: bool = false
var initial_window: Vector2i


func _ready() -> void:
	initial_window = get_window().size
	PhoneGraphics.setup(get_window())
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if "--profile" in args and "--startup" in args:
		LoadTrace.start()
	_diagnostics = (
		("--verify" in args or "--profile" in args or "--check-edits" in args)
		and ResourceLoader.exists("res://game/diagnostics.gd")
	)
	DesktopDisplay.setup(get_window(), _diagnostics)
	var folder: String = "user://school"
	var persistent: bool = not _diagnostics
	var run: int = args.find("--campaign")
	if run < 0 and "--inputs" in args:
		run = args.find("--test-folder")
	if _diagnostics and run != -1 and args.size() > run + 1:
		var token: String = args[run + 1]
		if token.length() == 32 and token.is_valid_hex_number(false):
			folder = "user://verification/run-" + token
			persistent = true
	session = SchoolSession.new(Ledger.new(folder, persistent))
	LoadTrace.mark("paths")
	get_tree().auto_accept_quit = false
	session.audio = SchoolMix.new()
	add_child(session.audio)
	if "--duo" in args:
		session.ledger.duo = true
	if LoadTrace.enabled and not persistent and "--returning" in args:
		for save: Progress in session.ledger.players:
			save.profile = HeroProfile.fresh(save.player)
			save.house = "grove"
			save.attended = true
			save.day = 3
	if OS.has_feature("android") and not _diagnostics:
		session.updates = AndroidUpdates.new()
		add_child(session.updates)
	session.web.focus_changed.connect(_focus)
	session.mode_changed.connect(_schedule_rebuild)
	session.profile_changed.connect(_replace_player, CONNECT_DEFERRED)
	resized.connect(_layout)
	_interactive = _diagnostics and "--verify" in args and "--inputs" in args
	if not _diagnostics or _interactive:
		Input.joy_connection_changed.connect(_pad_changed)
	LoadTrace.mark("mix")
	_build()
	LoadTrace.mark("players")
	if session.updates:
		session.updates.check()
	if _diagnostics:
		var script_path: String = (
			"res://game/qa/input_feed.gd" if _interactive else "res://game/diagnostics.gd"
		)
		var probe: GDScript = load(script_path) as GDScript
		var runner: Node = probe.new()
		add_child(runner)


func _notification(what: int) -> void:
	if not session:
		return
	if what == NOTIFICATION_WM_MOUSE_EXIT:
		_forget_aim()
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_APPLICATION_PAUSED:
		_focus(false)
		session.ledger.store()
		if OS.has_feature("web"):
			JavaScriptBridge.force_fs_sync()
	elif what == NOTIFICATION_APPLICATION_FOCUS_IN or what == NOTIFICATION_APPLICATION_RESUMED:
		_focus(true)
		if session.updates:
			session.updates.check()
	elif what == NOTIFICATION_WM_CLOSE_REQUEST and not _closing:
		_closing = true
		session.ledger.store()
		set_process(false)
		set_process_input(false)
		stop_audio()
		# Let the audio thread release its streaming playback buffers.
		await get_tree().create_timer(0.19).timeout
		get_tree().quit()


func stop_audio() -> void:
	session.audio.shutdown()
	for player: PlayerScreen in players:
		player.sound.stop_all()


func _focus(active: bool) -> void:
	if (_diagnostics and not _interactive) or _focused == active:
		return
	_focused = active
	session.audio.suspend(not active)
	if not active:
		_owners.clear()
		_key_seats.clear()
		_key_actions.clear()
	for player: PlayerScreen in players:
		player.focus_changed(active)


func _schedule_rebuild() -> void:
	if _rebuilding:
		return
	_rebuilding = true
	_build.call_deferred()


func _build() -> void:
	_forget_aim()
	session.fixtures.clear()
	_owners.clear()
	_key_seats.clear()
	_key_actions.clear()
	for player: PlayerScreen in players:
		remove_child(player)
		player.queue_free()
	players.clear()
	for i: int in range(2 if session.ledger.duo else 1):
		var player: PlayerScreen = SCREEN.instantiate() as PlayerScreen
		add_child(player)
		players.append(player)
	_layout()
	for i: int in range(players.size()):
		players[i].setup(session, i)
	_assign_pads()
	_rebuilding = false


func _replace_player(slot: int) -> void:
	if slot >= players.size() or _rebuilding:
		return
	var before: PlayerScreen = players[slot]
	if before.ui:
		before.ui.reticle.forget()
	if before.world:
		before.world.cup.leave()
	for index: int in _owners.keys():
		if _owners[index] == before:
			_owners.erase(index)
	for key: int in _key_seats.keys():
		if _key_seats[key] == slot:
			_key_seats.erase(key)
			_key_actions.erase(key)
	var player: PlayerScreen = SCREEN.instantiate() as PlayerScreen
	player.controls.device = before.controls.device
	remove_child(before)
	before.queue_free()
	add_child(player)
	players[slot] = player
	_layout()
	player.setup(session, slot)
	_assign_pads()


func _layout() -> void:
	if players.is_empty():
		return
	var portrait: bool = size.x < size.y * 0.86 and players.size() == 2
	var span: Vector2 = size
	if players.size() == 1:
		# A 1280 px display at 3x density is about 426.67 points wide. Rounding
		# down leaves two uncovered pixels on every frame, even a blackout.
		span = size.ceil()
	elif portrait:
		span.y = floorf(size.y / 2)
	else:
		span.x = floorf(size.x / players.size())
	for i: int in range(players.size()):
		var player: PlayerScreen = players[i]
		var gap: int = 1 if players.size() > 1 else 0
		player.position = Vector2(0, span.y * i) if portrait else Vector2(span.x * i, 0)
		player.size = span - (Vector2(0, gap) if portrait else Vector2(gap, 0))


func _pad_changed(_device: int, _connected: bool) -> void:
	_assign_pads.call_deferred()


func _assign_pads() -> void:
	# Scripted walks assign their own devices. A controller in use by
	# another application must not steer a covered test window.
	if _diagnostics and not _interactive:
		return
	var slots: Array[Controls] = []
	var before: Array[int] = []
	for player: PlayerScreen in players:
		slots.append(player.controls)
		before.append(player.controls.device)
	Controls.assign(slots, Input.get_connected_joypads())
	for i: int in range(players.size()):
		players[i].device_changed(before[i])


func _process(delta: float) -> void:
	if _rebuilding:
		return
	var running: bool = false
	var dt: float = minf(delta, 0.08)
	session.streaming_usec = Skyway.BAND_BUDGET_USEC
	for player: PlayerScreen in players:
		if delta > dt and player.is_playing() and player.world.depths.captive:
			player.world.depths.captivity.account_for_delay(delta - dt)
		player.tick(dt)
		if player.world:
			player.world.cup.prepare(player.is_playing())
		running = running or player.is_playing()
	session.streaming_usec = -1
	if running:
		# Physics takes bounded steps. The school day counts all active
		# time once, regardless of the number of views or frame rate.
		session.tick(delta)
		session.advance_cups(dt)
	for i: int in range(players.size()):
		if players[i].world:
			var partner: Stage = players[1 - i].world if players.size() > 1 else null
			players[i].world.cup.draw_match(players[i])
			if not players[i].menu.activity is PhotoStudio:
				players[i].world.refresh_partner(partner)


func _at(point: Vector2) -> PlayerScreen:
	if players.size() == 2 and players[1].get_rect().has_point(point):
		return players[1]
	return players[0]


func _forget_aim(except: PlayerScreen = null) -> void:
	for player: PlayerScreen in players:
		if player != except and player.ui:
			player.ui.reticle.forget()


func _input(event: InputEvent) -> void:
	if not _focused or _rebuilding or players.is_empty():
		return
	if event is InputEventKey:
		if event.is_pressed():
			_forget_aim()
		_keyboard(event as InputEventKey)
	elif event is InputEventJoypadButton or event is InputEventJoypadMotion:
		_controller(event)
	elif event is InputEventScreenTouch:
		var tap: InputEventScreenTouch = event
		if tap.canceled:
			if _owners.has(tap.index):
				_owners[tap.index].cancel_pointer(tap.index)
				_owners.erase(tap.index)
		else:
			_pointer(tap.index, tap.position, tap.pressed, false)
	elif event is InputEventScreenDrag:
		var drag: InputEventScreenDrag = event
		_pointer(drag.index, drag.position, false, true)
	elif event is InputEventMouseButton:
		var click: InputEventMouseButton = event
		match click.button_index:
			MOUSE_BUTTON_LEFT:
				_pointer(-1, click.position, click.pressed, false)
			MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN:
				if click.pressed:
					_at(click.position).wheel(
						-1 if click.button_index == MOUSE_BUTTON_WHEEL_UP else 1
					)
	elif event is InputEventMouseMotion:
		var motion: InputEventMouseMotion = event
		_pointer(-1, motion.position, false, true)
	elif event is InputEventMagnifyGesture:
		var gesture: InputEventMagnifyGesture = event
		_at(gesture.position).wheel((1 - gesture.factor) * 12)


func _pointer(index: int, point: Vector2, down: bool, moved: bool) -> void:
	var player: PlayerScreen = _owners.get(index, _at(point))
	var local: Vector2 = point - player.position
	if index == -1 or down:
		_forget_aim(player if moved else null)
	if moved:
		player.pointer_move(index, local)
	elif down:
		var name_field: bool = (
			not player.transfer and player.wardrobe and player.wardrobe.over_name(local)
		)
		for side: PlayerScreen in players:
			if side == player and name_field:
				continue
			if side.wardrobe and side.wardrobe.typing():
				side.wardrobe.release_name()
		if name_field:
			if index >= 0:
				player.wardrobe.touch_name()
			return
		_owners[index] = player
		player.pointer_down(index, local, index != -1)
	elif _owners.has(index):
		_owners.erase(index)
		player.pointer_up(index, local)


func _keyboard(event: InputEventKey) -> void:
	if event.echo or event.meta_pressed or event.ctrl_pressed or event.alt_pressed:
		return
	var code: Key = event.physical_keycode if event.physical_keycode else event.keycode
	if event.pressed:
		for player: PlayerScreen in players:
			if player.wardrobe and player.wardrobe.typing():
				if code == KEY_ESCAPE:
					player.wardrobe.release_name()
					get_viewport().set_input_as_handled()
				return
	var id: int = int(code) + int(event.location) * 100000000
	var slot: int
	var key: StringName
	if event.pressed:
		slot = Controls.slot_for(code, event.location, players.size() > 1)
		key = Controls.key_action(code, slot, players.size() > 1)
		if players[slot].menu and players[slot].menu.activity is VolumeMixer:
			if code == KEY_HOME:
				key = &"minimum"
			elif code == KEY_END:
				key = &"maximum"
		if players[slot].menu and players[slot].menu.activity is PhotoStudio:
			if code == KEY_EQUAL:
				key = &"zoom_in"
			elif code == KEY_MINUS:
				key = &"zoom_out"
		if key.is_empty():
			return
		_key_seats[id] = slot
		_key_actions[id] = key
	else:
		if not _key_seats.has(id):
			return
		slot = _key_seats[id]
		key = _key_actions[id]
		_key_seats.erase(id)
		_key_actions.erase(id)
		# Distinct physical keys may share one action, e.g. W and ArrowUp.
		for other: int in _key_seats:
			if _key_seats[other] == slot and _key_actions[other] == key:
				get_viewport().set_input_as_handled()
				return
	players[slot].controls.keys[key] = event.pressed
	players[slot].press(key, event.pressed)
	get_viewport().set_input_as_handled()


func _controller(event: InputEvent) -> void:
	for player: PlayerScreen in players:
		var input: Controls = player.controls
		if event.device != input.device:
			continue
		if event is InputEventJoypadButton:
			var button: InputEventJoypadButton = event
			var action: StringName = input.pad_button(
				button.button_index, button.pressed, player.is_menu()
			)
			player.press(action, button.pressed)
		elif event is InputEventJoypadMotion:
			var motion: InputEventJoypadMotion = event
			var action: StringName = input.pad_axis(motion.axis, motion.axis_value)
			if action:
				player.press(action, input.held(action))
		get_viewport().set_input_as_handled()
		break
