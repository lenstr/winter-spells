extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var grove: BriarGrove = player.world.grove
	var walker: Traveller = player.world.traveller
	var paths: SchoolPaths = game.session.paths
	var tree: Vector2 = SchoolPaths.flat(grove.tree.global_position)
	var snag: Vector2 = SchoolPaths.flat(grove.snag.global_position)
	var threshold: Vector2 = tree + Vector2(2.23, 0)
	_expect(not paths.can_step(tree), "solid trunk")
	_expect(paths.can_step(snag) and paths.can_step(threshold), "accessible latch and arch")
	walker.place(snag, PI / 2)
	simulate(player, 0.9)
	_expect(grove.opened and grove.doorway == 1, "step on the hidden root")
	walker.place(threshold, PI / 2)
	player.command("use")
	_expect(player.menu.activity == null and player.save.grove_step == 0, "locked by the cobweb")
	walker.home()
	simulate(player, 0.2)
	_expect(not grove.opened, "leaving the clearing closes the trunk")
	player.command("map")
	_expect(player.menu.has_action("grove-guide"), "valley map shows the tree")
	player.command("grove-guide")
	_expect(follow(player), "courtyard lamp route")
	await _capture("grove_lamp")
	player.command("use")
	_expect(player.save.grove_step == 1, "rescue the moth")
	_expect(follow(player), "south arch to the chimes")
	await _capture("grove_bells")
	player.command("use")
	_expect(grove.notes == 0, "middle bell out of order")
	walker.change_form("mouse")
	simulate(player, 0.8)
	_expect(walker.form == "mouse", "ring the bells without a wand")
	await _capture("grove_mouse")
	for index: int in BriarGrove.SONG:
		var bell: MeshInstance3D = grove.bells[index]
		var at: Vector3 = bell.global_position + Vector3.UP * 0.43
		var point: Vector2 = player.world.camera.unproject_position(at)
		if DisplayServer.get_name() != "headless":
			_expect(player.viewport.get_visible_rect().has_point(point), "bell in view %d" % index)
		_tap(player, point)
		simulate(player, 0.21)
	_expect(player.save.grove_step == 2, "cobweb dissolves")
	walker.restore()
	_expect(follow(player), "chimes to the briar tree")
	await _capture("grove_tree")
	walker.place(tree + Vector2(3.83, 0), PI / 2)
	simulate(player, 0.65)
	await _capture("grove_warning")
	simulate(player, 0.56)
	_expect(walker.air_time > 0 and walker.velocity.x > 0, "branch hits the marked spot")
	simulate(player, 0.92)
	walker.place(tree + Vector2(3.84, 0.91), PI / 2)
	simulate(player, 0.28)
	var focus: Vector2 = player.world.camera.unproject_position(grove.snag.global_position + Vector3.UP * 0.19)
	_tap(player, focus)
	simulate(player, 0.86)
	_expect(grove.opened and grove.doorway >= 1, "doors parted")
	await _capture("grove_open")
	walker.place(threshold, PI / 2)
	player.command("use")
	var vault: BriarVault = player.menu.activity as BriarVault
	_expect(vault != null and not grove.opened, "enter the flooded vault")
	if not vault:
		return
	simulate(player, 0.91)
	await _capture("grove_vault")
	player.command("jump-to/%d" % vault.counts.find(3))
	simulate(player, 1.53)
	_expect(vault.collected == 0, "wrong stone returns the pupil safely")
	for i: int in range(1, 4):
		player.command("jump-to/%d" % vault.counts.find(i))
		simulate(player, 0.83)
		_expect(vault.collected == i, "reach island %d" % i)
	await _capture("grove_reward")
	player.command("leave")
	_expect(player.is_playing() and not grove.opened, "close the entrance after leaving")
	_expect(Progress.decode(player.save.encode(), 0).grove_step == 3, "remember the moth")
	walker.place(snag, PI / 2)
	simulate(player, 0.9)
	walker.place(threshold, PI / 2)
	player.command("use")
	_expect(player.menu.activity is BriarVault, "reopen by stepping on the root")
	player.command("back")
	_expect(not grove.opened and player.is_playing(), "leave without repeating the challenge")


func _tap(player: PlayerScreen, point: Vector2) -> void:
	var tap: Vector2 = point * player.size / Vector2(player.viewport.size)
	player.pointer_down(45, tap, PhoneGraphics.enabled)
	player.pointer_up(45, tap)
