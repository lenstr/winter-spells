extends SchoolProbe

var _player: PlayerScreen
var _walker: Traveller
var _den: AmberDen


func exercise() -> void:
	_player = pupil()
	_walker = _player.world.traveller
	var other: PlayerScreen = pupil(1) if game.players.size() == 2 else null
	var save: Progress = _player.save
	simulate(_player, 0.3)
	_expect(not _walker.pet.visible, "alone after sorting")
	_player.command("griffin")
	simulate(_player, 2.4)
	_player.command("griffin")
	simulate(_player, 8)
	_expect(not _player.world.flight.active and not _walker.pet.visible, "no fox on landing")
	_player.command("journal")
	_expect(_player.menu.has_action("fox-guide"), "a page for the amber paw")
	_player.command("fox-guide")
	if not await _spot("pendant"):
		return
	_player.command("use")
	_expect(_player.menu.activity is AmberDen, "a memory opens")
	simulate(_player, 0.9)
	await _capture("fox_bars")
	simulate(_player, 2.4)
	await _capture("fox_memory")
	_player.command("back")
	_expect(save.fox.is_empty() and not _walker.pet.visible, "can decline")
	_player.command("use")
	_player.command("fox-next")
	_expect(save.fox == "whistle", "follow the tracks")
	if not await _spot("whistle"):
		return
	_player.command("use")
	_expect(save.fox == "den" and _player.menu.has_action("fox-guide"), "a whistle reveals the den")
	_player.command("fox-guide")
	if not await _spot("portal"):
		return
	_player.command("use")
	_den = _player.menu.activity as AmberDen
	_expect(_den != null, "enter the den")
	if not _den:
		return
	await _capture("fox_passages")
	_step(&"up", 1)
	_expect(_den.cell == AmberDen.START, "no walking through the ice")
	_step(&"right", 1)
	_step(&"up", 2)
	_step(&"right", 2)
	_step(&"down", 2)
	_expect(save.fox_lights.size() == 1, "find the first fire")
	_player.command("back")
	var restored: Progress = Progress.decode(save.encode(), 0)
	_expect(restored.fox == "den" and restored.fox_lights == [2], "save one fire")
	_expect(not _walker.pet.visible, "a single fire cannot unlock the fox")
	_player.command("use")
	_den = _player.menu.activity as AmberDen
	if not _den:
		_expect(false, "second visit")
		return
	await _frames(3)
	_step(&"right", 1)
	_step(&"up", 2)
	_step(&"right", 2)
	_step(&"up", 2)
	_step(&"left", 3)
	_step(&"up", 1)
	_expect(_den.cell == Vector2i(4, 3), "the arch still needs two more lights")
	_step(&"right", 2)
	_step(&"up", 2)
	_step(&"right", 1)
	_expect(save.fox_lights.size() == 2, "find the second fire")
	_step(&"left", 1)
	_step(&"down", 2)
	_step(&"left", 4)
	_step(&"up", 2)
	_step(&"left", 1)
	_expect(save.fox_lights.size() == 3, "find the third fire")
	_step(&"right", 1)
	_step(&"down", 2)
	_step(&"right", 2)
	await _capture("fox_open")
	_step(&"up", 1)
	simulate(_player, 2.1)
	_expect(_den.reunited, "reach the fox")
	await _capture("fox_reunion")
	_player.command("fox-next")
	simulate(_player, 1.33)
	_expect(_walker.pet.visible and save.fox == "friend", "a companion joins the pupil")
	_expect(Progress.decode(save.encode(), 0).fox == "friend", "friend preserved")
	_expect(save.reset().fox.is_empty(), "new pupil starts alone")
	_expect(_walker.pet.position.distance_to(_walker.hero.position) < 3, "right beside us")
	await _capture("fox_friend")
	_player.command("journal")
	_player.command("fox-friend")
	_player.command("fox-call")
	_expect(_walker.pet.visible and not _player.menu.visible, "call the fox")
	_player.command("journal")
	_player.command("fox-friend")
	_player.command("fox-stars")
	_expect(_player.world.guided_star >= 0, "the fox helps find stars")
	_player.command("cancel_route")
	if other:
		_expect(other.save.fox.is_empty() and not other.world.traveller.pet.visible, "independent rescue")


func _spot(label: String) -> bool:
	var reached: bool = follow(_player, 40)
	simulate(_player, 0.7)
	print(_walker.point, " ", _player.hint())
	await _capture("fox_" + label)
	var found: bool = reached and _player.hint() == _player.world.fox.hint() and not _player.hint().is_empty()
	_expect(found, "walk to " + label)
	return found


func _step(key: StringName, count: int) -> void:
	for i: int in range(count):
		if "--touch" in OS.get_cmdline_user_args():
			var hit: Rect2 = _player.menu.hits.get("fox-turn/" + String(key), Rect2())
			_expect(hit.has_area(), "step on screen " + String(key))
			_player.pointer_down(3, hit.get_center(), true)
			_player.pointer_up(3, hit.get_center())
		else:
			_player.press(key, true)
		simulate(_player, 0.36)
