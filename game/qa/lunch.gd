extends SchoolProbe

## The break of the guards and the escape of the mouse, in the real cell.


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if "--portrait" in OS.get_cmdline_user_args() or PhoneGraphics.enabled:
		player.ui.touch_mode = true
	_enter(player)
	await _announcement(player)
	await _untaught(player)
	await _other_forms(player)
	await _return(player)
	await _saved(player)
	await _postponed(player)
	await _escape(player)
	if game.players.size() > 1:
		_expect(pupil(1).save.cell_seconds == 0, "the other player has a separate clock")


func _enter(player: PlayerScreen) -> void:
	player.command("travel_day/21")
	player.save.friendship = "dive"
	player.save.rescue = "prison"
	player.save.captive = true
	player.world.friends.refresh()
	player.world.depths.resume()
	simulate(player, 0.5)
	_expect(player.world.depths.captive and player.is_playing(), "in the cell")
	_expect("Отложить историю" in player.ui.message, "way to the lesson " + player.ui.message)


func _cell(player: PlayerScreen) -> Captivity:
	return player.world.depths.captivity


## The hero keeps walking while the microphone speaks.
func _announcement(player: PlayerScreen) -> void:
	simulate(player, 2)
	await _capture("lunch_watch")
	var cell: Captivity = _cell(player)
	var start: float = cell.clock
	simulate(player, 60)
	_expect(absf(cell.clock - start - 60) < 0.05, "a minute in the cell %.2f" % cell.clock)
	player.command("pause")
	simulate(player, 5)
	_expect(absf(cell.clock - start - 60) < 0.05, "pause stops the clock")
	player.command("close")
	player.save.cell_seconds = LunchBreak.WATCH - 2
	simulate(player, 1)
	_expect(player.ui.message != Captivity.LINE, "not before fifteen minutes")
	simulate(player, 1.6)
	_expect(player.ui.message == Captivity.LINE, "announcement " + player.ui.message)
	_expect(player.sound.mix.speaker == player.sound, "voice on the bus of effects")
	var walker: Traveller = player.world.traveller
	var before: Vector2 = walker.point
	await _capture("lunch_call")
	player.controls.analog = Vector2.LEFT
	simulate(player, 0.7)
	player.controls.analog = Vector2.ZERO
	_expect(walker.point.distance_to(before) > 1 and player.is_playing(), "free to walk")
	for i: int in range(3):
		simulate(player, 3.4)
		await _capture("lunch_leave_%d" % i)
	while LunchBreak.phase(cell.clock) != LunchBreak.Phase.AWAY:
		player.tick(1.0 / 60)
	simulate(player, 2)
	for guard: PrisonGuard in cell.scene.guards:
		_expect(not guard.figure.model.visible, "guard at lunch")
	await _capture("lunch_empty")


func _face_hole(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	var at: Vector3 = _cell(player).scene.hole.to_global(Vector3(-0.5, 0, -2.3))
	walker.place(SchoolPaths.flat(at), PI + 0.2)
	_cell(player).release_camera()
	simulate(player, 0.4)


## Push forward and sideways. The camera of the test looks at the wall.
func _push(player: PlayerScreen, seconds: float) -> void:
	var hole: Vector2 = SchoolPaths.flat(_cell(player).scene.hole.global_position)
	var walker: Traveller = player.world.traveller
	for i: int in range(roundi(seconds * 60)):
		var way: Vector2 = Vector2(hole.x - walker.point.x, 1).normalized()
		player.controls.analog = way.rotated(walker.yaw)
		player.tick(1.0 / 60)
		if not player.world.depths.captive:
			break
	player.controls.analog = Vector2.ZERO


func _untaught(player: PlayerScreen) -> void:
	player.world.traveller.place(
		SchoolPaths.flat(_cell(player).scene.spawn.global_position), PI + 0.35
	)
	_cell(player).release_camera()
	simulate(player, 0.4)
	# Step aside, so the hat does not cover the corner.
	player.controls.analog = Vector2.RIGHT
	simulate(player, 0.45)
	player.controls.analog = Vector2.ZERO
	simulate(player, 0.5)
	await _capture("lunch_corner")
	_face_hole(player)
	await _capture("lunch_crack")
	_push(player, 2)
	_expect(player.world.depths.captive, "a person does not fit")
	_expect("Отложить историю" in player.ui.message, "hint at the crack " + player.ui.message)
	_expect(player.hint() == "Осмотреть щель", "choice of forms " + player.hint())
	await _capture("lunch_person")
	player.press(&"use", true)
	simulate(player, 0.2)
	if player.menu.visible:
		await _capture("lunch_forms")
		player.command("close")
	player.command("pause")
	_expect(player.menu.has_action("reef-postpone"), "the pause leads out")
	player.command("close")


func _other_forms(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	for id: String in ["cat", "dog", "eagle", "fox"]:
		walker.change_form(id)
		_face_hole(player)
		_push(player, 2)
		_expect(player.world.depths.captive, id + " does not fit")
	player.save.learn("mouse")
	walker.change_form("mouse")
	_face_hole(player)
	simulate(player, 1)
	await _capture("lunch_mouse")
	# The form may end inside the wall, the hero must not stay there.
	while walker.paths.zone(walker.point) == "cell" and player.world.depths.captive:
		_push(player, 1.0 / 60)
	_expect(player.world.depths.captive, "inside the wall")
	walker.change_form("")
	simulate(player, 0.1)
	_expect(walker.paths.zone(walker.point) == "cell", "back in the cell as a person")
	_expect(absf(walker.floor_y + 14) < 0.01, "on the floor")


func _return(player: PlayerScreen) -> void:
	var cell: Captivity = _cell(player)
	player.save.cell_seconds = LunchBreak.COMEBACK - 1
	simulate(player, 4)
	await _capture("lunch_return")
	simulate(player, LunchBreak.WALK - 2.5)
	_expect(cell.clock < 2 and cell.scene.hole.opened == 0, "the routine starts again")
	for guard: PrisonGuard in cell.scene.guards:
		_expect(guard.figure.model.visible, "guard is back")
	player.world.traveller.change_form("mouse")
	_face_hole(player)
	_push(player, 2)
	_expect(player.world.depths.captive, "a mouse waits for lunch")
	_expect("решёткой" in player.ui.message, "why it is closed " + player.ui.message)
	await _capture("lunch_shut")
	player.world.traveller.change_form("")


func _saved(player: PlayerScreen) -> void:
	player.save.cell_seconds = LunchBreak.EMPTY + 100
	simulate(player, 0.2)
	var copy: Progress = Progress.decode(player.save.encode(), 0)
	var lost: float = _cell(player).clock - copy.cell_seconds
	_expect(lost >= 0 and lost < 1, "less than a second is lost %.2f" % lost)


func _postponed(player: PlayerScreen) -> void:
	var before: float = _cell(player).clock
	player.command("reef-postpone")
	simulate(player, 1.65)
	_expect(not player.world.depths.active, "at the lake")
	_expect(player.hint() == "Нырнуть", "the hole in the ice " + player.hint())
	player.press(&"use", true)
	_expect(player.menu.has_action("reef-story"), "the story is offered " + player.menu.page)
	player.command("reef-story")
	simulate(player, 1.6)
	_expect(player.world.depths.captive, "in the cell again")
	var gap: float = _cell(player).clock - before
	_expect(gap > 0 and gap < 4, "the break waits for the hero %.2f" % gap)
	_expect(not _cell(player).scene.guards[0].figure.model.visible, "still at lunch")


func _escape(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	_face_hole(player)
	var hole: MouseHole = _cell(player).scene.hole
	var centre: Vector3 = hole.to_global(Vector3.UP * hole.height * 0.5)
	var cursor: Vector2 = player.world.camera.unproject_position(centre)
	var spot: Vector2 = cursor * player.size / Vector2(player.viewport.size)
	player.pointer_down(3, spot, player.ui.touch_mode)
	player.pointer_up(3, spot)
	simulate(player, 0.1)
	await _capture("lunch_choose")
	var button: Rect2 = player.panel().hits.get("form/mouse", Rect2())
	_expect(button.has_area(), "choose the mouse at the crack")
	player.pointer_down(3, button.get_center(), player.ui.touch_mode)
	player.pointer_up(3, button.get_center())
	simulate(player, 0.8)
	_expect(walker.form == "mouse", "selected the mouse")
	_push(player, 5)
	_expect(player.world.depths.rafting, "the mouse reaches the river")
	_expect(walker.form.is_empty(), "a person again")
	_expect(player.save.cell_seconds == 0, "a new stay starts from the beginning")
	simulate(player, 1)
	await _capture("lunch_free")
