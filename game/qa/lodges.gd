extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() == 2:
		await _pair(player, pupil(1))
		return
	var world: Stage = player.world
	_expect(journey(player, "to/hut"), "reach woodcutter")
	await _capture("forester")
	if not _brew(player):
		return
	simulate(player, 0.42)
	await _capture("cottage_detail")
	player.press(&"pause", true)
	_expect(
		not world.buildings.making and world.traveller.hero.visible and player.ui.visible,
		"leave with no medal"
	)
	await _capture("cottage")
	player.press(&"use", true)
	var lab: Brewing = player.menu.activity as Brewing
	if not lab:
		_expect(false, "return to cauldron")
		return
	for i: int in range(3):
		await _mix(player, lab, i)
	_expect(lab.recipe.phase == Recipe.Phase.COMPLETE, "three runes")
	simulate(player, 0.51)
	await _capture("brewed")
	player.command("to/lake")
	_expect(follow(player), "walk out to lake")
	simulate(player, 1.34)
	await _capture("aurora")
	_expect(player.save.aurora and "brew" in player.save.medals, "aurora and award")
	var saved: Progress = Progress.decode(player.save.encode(), 0)
	_expect(saved.aurora and "brew" in saved.medals, "persistent aurora")
	player.press(&"pause", true)
	_expect(player.menu.has_action("aurora"), "unlocked aurora switch")
	player.command("aurora")
	_expect(not player.save.aurora, "normal sky")
	player.command("close")
	_expect(journey(player, "to/mill"), "mill clearing")
	await _capture("mill")
	var workshop: Dictionary = game.session.paths.waypoints.grind
	world.traveller.guide("grind", "Жернова", SchoolPaths.flat(School.point(workshop)), 0)
	_expect(follow(player), "enter mill")
	var gears: Array[MillSpindle] = world.buildings.spindle
	_expect(gears.size() == 5, "five spindles")
	var initial: Dictionary[MillSpindle,float] = {}
	var sail: MillSpindle
	for part: MillSpindle in gears:
		initial[part] = part.art.rotation[part.axis]
		if part.model == "sails":
			sail = part
	simulate(player, 0.63)
	if sail:
		var shift: float = angle_difference(initial[sail], sail.art.rotation.z)
		_expect(shift > 0.1, "wind turns the sails")
		for part: MillSpindle in gears:
			var change: float = angle_difference(initial[part], part.art.rotation[part.axis])
			var expected: float = 1 if part.model in ["sails", "drive"] else -2
			_expect(absf(change - shift * expected) < 0.001, "ratio of " + str(part.name))
	else:
		_expect(false, "sails")
	await _capture("mill_inside")
	_expect(journey(player, "to/hut"), "exit mill")


func _brew(player: PlayerScreen) -> bool:
	_expect(journey(player, "to/brew"), "enter cottage")
	_expect(player.world.buildings.near(), "in cauldron volume")
	player.press(&"use", true)
	var started: bool = player.menu.activity is Brewing
	_expect(started, "first recipe")
	return started


func _mix(player: PlayerScreen, lab: Brewing, step: int) -> void:
	var recipe: Recipe = lab.recipe
	var correct: int = recipe.order[step]
	if step == 0:
		for i: int in range(2):
			player.command("vial/%d" % ((correct + 1) % 3))
		_expect(recipe.mistakes == 2, "wrong guesses with hint")
		simulate(player, 0.36)
		await _capture("ingredient_hint")
		var pos: Vector2 = player.menu.hits["vial/%d" % correct].get_center()
		player.pointer_down(1, pos, true)
		player.pointer_up(1, pos)
	elif step == 1:
		player.press(StringName(str(correct + 1)), true)
	else:
		player.menu.focus_action("vial/%d" % correct)
		player.press(&"use", true)
	_expect(recipe.phase == Recipe.Phase.TRACE, "selected vial %d" % correct)
	if recipe.phase != Recipe.Phase.TRACE:
		return
	simulate(player, 0.44)
	await _frames(3)
	_expect(recipe.trace(recipe.next() % 9 + 1) == Recipe.Result.WAIT, "ignore missed star")
	var pattern: Array = recipe.pattern()
	var last: Vector2
	for i: int in range(pattern.size()):
		var n: int = School.integer(pattern[i])
		var pos: Vector2 = player.menu.hits["rune/%d" % n].get_center()
		if step == 0:
			if i == 0:
				player.pointer_down(5, pos, false)
			else:
				player.pointer_move(5, pos)
		elif step == 1:
			player.pointer_down(1, pos, true)
			player.pointer_up(1, pos)
		else:
			player.press(StringName(str(n)), true)
		simulate(player, 0.082)
		if i == 3:
			await _capture("rune_%d" % correct)
		last = pos
	player.pointer_up(5, last)
	_expect(recipe.phase != Recipe.Phase.TRACE, "finished stroke %d" % step)
	await _frames(2)


func _pair(left: PlayerScreen, right: PlayerScreen) -> void:
	if not _brew(left) or not _brew(right):
		return
	var a: Brewing = left.menu.activity as Brewing
	var b: Brewing = right.menu.activity as Brewing
	a.recipe.order.assign([1, 0, 2])
	b.recipe.order.assign([0, 2, 1])
	left.press(&"2", true)
	right.press(&"1", true)
	simulate(left, 0.64)
	simulate(right, 0.63)
	left.press(&"3", true)
	_expect(a.recipe.progress == 1 and b.recipe.progress == 0, "independent steps")
	var first: ShaderMaterial = left.world.buildings.potion.material_override as ShaderMaterial
	var second: ShaderMaterial = right.world.buildings.potion.material_override as ShaderMaterial
	var red: Color = first.get_shader_parameter("tint")
	var blue: Color = second.get_shader_parameter("tint")
	_expect(first != second and red != blue, "independent magic")
	await _capture("brewing_pair")
	left.command("close")
	simulate(left, 0.26)
	_expect(right.world.buildings.making and not left.world.buildings.making, "independent cameras")
	await _capture("lab_pair")
	right.command("close")
