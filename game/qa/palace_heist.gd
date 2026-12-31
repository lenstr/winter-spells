extends "res://game/qa/river.gd"

const INPUT: Dictionary[String, StringName] = {
	"U": &"up", "R": &"right", "D": &"down", "L": &"left", "W": &"use"
}


func exercise() -> void:
	_player = pupil()
	if "--portrait" in OS.get_cmdline_user_args():
		_player.ui.touch_mode = true
	_hero = _player.world.traveller
	_dive = _player.world.depths
	_river = _dive.river
	var save: Progress = _player.save
	_player.command("travel_day/22")
	save.friendship = "dive"
	save.rescue = "prison"
	save.river_step = "surfaced"
	save.river_letter = "arrived"
	_player.world.friends.refresh()
	_player.world.skyway.come_ashore()
	_player.command("reef-track")
	_expect(save.river_letter == "read", "the stag delivers the invitation")
	_player.command("reef-track")
	_expect(follow(_player, 30) and _dive.can_enter(), "reach the river by compass")
	_player.press(&"use", true)
	simulate(_player, 1.8)
	_expect(_dive.rafting, "swim through the river opening")
	if not _dive.rafting:
		return
	_expect(follow(_player, 65), "reach the cottage")
	_expect(_dive.nearest and _dive.calls(_dive.nearest), "Nymphadora is expecting us")
	for hero: int in [1, 0]:
		save.hero = hero
		_press_use()
		var greeting: String = "пришёл" if hero == 1 else "пришла"
		_expect(greeting in _player.menu.description, greeting)
		_player.command("reef-w/aunt/1")
		var duty: String = "должен " if hero == 1 else "должна "
		_expect(duty in _player.menu.description, duty)
		if hero == 1:
			_player.command("close")
			simulate(_player, 0.62)
	_player.command("reef-w/aunt/2")
	await _capture("palace_request")
	_player.command("reef-w/aunt/3")
	_player.command("reef-w/bracelet")
	_checkpoint("bracelet")
	_player.command("reef-heist")
	simulate(_player, 0.54)
	_expect(_player.menu.activity is PalaceHeist, "take the hidden passage")
	if not _player.menu.activity is PalaceHeist:
		return
	await _capture("palace_cloister")
	_touch("tile/right")
	_touch("right")
	_route("UURRUURRUUUUUURRRRRR")
	_checkpoint("gallery")
	await _capture("palace_gallery")
	_player.press(&"pause", true)
	simulate(_player, 0.65)
	_expect(not _player.menu.visible and _player.ui.visible, "return to river")
	_press_use()
	_player.command("reef-heist")
	var heist: PalaceHeist = _player.menu.activity as PalaceHeist
	if not heist or not heist.maze:
		_expect(false, "resume from gallery")
		return
	_expect(heist.maze.inner, "resume from gallery")
	_route("UU")
	_expect(heist.maze.turn == 0, "red light sends the intruder back to this entrance")
	await _capture("palace_caught")
	simulate(_player, 1.8)
	_touch("wait")
	_route("WUUUWWWUUULLLLL")
	await _capture("palace_watch")
	_route("WLLLLLUWURRUULLUULLLL")
	_checkpoint("chamber")
	await _capture("palace_bells")
	_player.press(&"use", true)
	_expect(heist.taken and save.heist == "chamber", "the exchange is not complete yet")
	_player.command("interact")
	_checkpoint("return")
	simulate(_player, 3.9)
	await _capture("palace_witness")
	_player.command("interact")
	simulate(_player, 2.2)
	_expect(not _dive.active and not _hero.highroad, "sluice leads straight to the jetty")
	_player.command("reef-track")
	_expect(follow(_player, 14), "back to Emma")
	simulate(_player, 0.5)
	_press_use()
	_expect(_player.menu.has_action("friend-give"), "Emma recognizes her bracelet")
	_player.command("friend-give")
	simulate(_player, 0.76)
	_checkpoint("done")
	_expect(save.reunited and _player.world.friends.task() == "friends", "friendship restored")
	await _capture("palace_emma")
	_expect(_player.menu.has_action("friend-sky"), "Emma has a secret")
	_player.command("friend-sky")
	_expect("720" in _player.menu.description, "Emma reveals the castle altitude")
	await _capture("emma_sky")


func _route(keys: String) -> void:
	for key: String in keys:
		_player.press(INPUT[key], true)
		simulate(_player, 0.39)


func _touch(key: String) -> void:
	_expect(_player.menu.hits.has(key), "touch target " + key)
	if _player.menu.hits.has(key):
		var at: Vector2 = _player.menu.hits[key].get_center()
		_player.pointer_down(7, at, false)
		_player.pointer_up(7, at)
		simulate(_player, 0.39)


func _checkpoint(step: String) -> void:
	var record: Progress = Progress.decode(_player.save.encode(), 0)
	_expect(record.heist == step and not record.captive, "save " + step)
