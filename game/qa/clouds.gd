extends SchoolProbe

var _player: PlayerScreen
var _pilot: Pilot
var _realm: CloudRealm


func exercise() -> void:
	_player = pupil()
	_pilot = _player.world.flight
	_realm = _player.world.clouds
	var save: Progress = _player.save
	simulate(_player, 0.4)
	_player.command("journal")
	_expect(not _player.menu.has_action("cloud-letter"), "Emma has not shared the secret")
	_player.command("close")
	for mount: String in ["broom", "griffin"]:
		_player.world.traveller.home()
		_player.command(mount)
		_expect(_pilot.active, "take off on " + mount)
		if not _pilot.active:
			return
		_rise(23.0)
		_expect(absf(_pilot.at.y - 720) < 0.1, "ceiling " + mount)
		_expect(not _realm.court and not _realm.can_dock(), "invisible before reunion on " + mount)
		if mount == "griffin":
			await _capture("sky_before")
		_player.command(mount)
		simulate(_player, 17)
		_expect(not _pilot.active, "back to earth " + mount)
	_player.world.traveller.home()
	save.friendship = "dive"
	save.rescue = "pearl"
	save.reunited = true
	_player.command("journal")
	_expect(_player.menu.has_action("cloud-letter"), "old save finds the invitation")
	for hero: int in [0, 1]:
		save.hero = hero
		_player.command("cloud-letter")
		var word: String = "должен" if hero == 1 else "должна"
		_expect(word in _player.menu.description, "Emma says " + word)
	await _capture("sky_invite")
	_player.command("griffin")
	_rise(15.7)
	await _capture("sky_climb")
	_rise(5)
	_expect(_realm.can_dock() and _realm.court.visible, "castle at the ceiling")
	_expect(_player.hint() == "В Воздушный замок", "invitation in the air")
	await _capture("sky_castle")
	var above: Vector3 = _pilot.at
	var button: Rect2 = _player.ui.hits.get("use", Rect2())
	_expect(button.has_area(), "boarding control is visible")
	var touch: bool = "--touch" in OS.get_cmdline_user_args()
	_player.pointer_down(3, button.get_center(), touch)
	_player.pointer_up(3, button.get_center())
	simulate(_player, 1.5)
	await _capture("sky_arch")
	simulate(_player, 1.1)
	_expect(_realm.active and not _pilot.active, "land in the kingdom")
	if not _realm.active:
		return
	await _capture("sky_court")
	_expect(_realm.court.flock.size() == 10, "ten griffins")
	_expect(not _realm.court.paths.can_step(Vector2(27, 0)), "no walking off the edge")
	_expect(follow(_player), "walk to the throne")
	simulate(_player, 0.45)
	_player.command("use")
	simulate(_player, 0.76)
	_expect(save.met_sky_king, "audience with the king")
	await _capture("sky_king")
	_player.command("close")
	_player.command("broom")
	_expect(_realm.active and not _pilot.active, "the broom cannot launch from the court")
	_station(0)
	_player.command("cloud-answer/2")
	_expect(save.cloud_seals.is_empty(), "wrong answer leaves the seal dark")
	_player.command("cloud-repeat")
	await _capture("sky_riddle")
	_solve([1])
	_station(1)
	_solve([0, 2, 1, 0])
	_station(2)
	_solve([0])
	_reward("tailwind")
	_station(5)
	_expect(not _player.menu.has_action("cloud-answer/0"), "the crown needs four memories")
	_player.command("close")
	for i: int in range(4):
		_station(6 + i)
		_expect(i in save.sky_friends, "greet " + CloudCourt.NAMES[i])
		if not i:
			await _capture("sky_flock")
		_player.command("close")
	_station(3)
	_solve([2])
	_station(4)
	_solve([1, 2, 0])
	_station(5)
	_solve([2])
	_reward("starstep")
	var restored: Progress = Progress.decode(save.encode(), 0)
	_expect(restored.cloud_seals.size() == 6 and restored.sky_friends.size() == 4, "keep seals and memories")
	_expect(restored.knows("tailwind") and restored.knows("starstep"), "keep both spells")
	_player.command("map")
	await _capture("sky_map")
	_player.command("cloud-go/11")
	_expect(follow(_player), "reach the southern arch")
	simulate(_player, 0.32)
	_player.command("use")
	simulate(_player, 0.55)
	_expect(not _realm.active and _pilot.active, "return to flight")
	_expect(_pilot.at.distance_to(above) < 0.5, "return above the same spot")
	_circle_island()
	_player.command("griffin")
	simulate(_player, 17)
	_expect(not _pilot.active and not _realm.court.visible, "island vanishes on descent")
	_expect(_player.world.traveller.paths == _player.context.paths, "school paths restored")
	await _capture("sky_home")


func _circle_island() -> void:
	# Approach the back of the castle from just beyond the tallest tower.
	var island: CloudCourt = _realm.court
	island.position = _pilot.at + island.basis.z * 60
	_player.command("use")
	_expect(_realm.in_transit(), "begin a second approach")
	var clear: bool = true
	for step: int in range(360):
		_player.tick(1.0 / 60)
		if not _realm.in_transit():
			break
		var local: Vector3 = island.to_local(_pilot.at)
		if local.z < 0 or absf(local.x) > 3:
			clear = clear and SchoolPaths.flat(local).length() > 52
	_expect(clear and _realm.active, "circle the towers and enter from the south")
	_player.command("pause")
	_player.command("cloud-leave")
	_expect(_pilot.active and not _realm.active, "leave through the pause menu")


func _rise(seconds: float) -> void:
	_player.controls.keys[&"jump"] = true
	simulate(_player, seconds)
	_player.controls.keys.clear()


func _station(index: int) -> void:
	_player.command("map")
	_player.command("cloud-go/%d" % index)
	_expect(follow(_player, 20), "reach station %d" % index)
	simulate(_player, 0.32)
	_player.command("use")
	simulate(_player, 0.6)


func _solve(sequence: Array[int]) -> void:
	var start: int = _player.save.cloud_seals.size()
	for choice: int in sequence:
		_player.command("cloud-answer/%d" % choice)
	_expect(_player.save.cloud_seals.size() == start + 1, "light seal %d" % (start + 1))
	_player.command("close")


func _reward(id: String) -> void:
	_expect(not _player.save.knows(id), "spell still a secret " + id)
	_station(CloudRealm.KING)
	_expect(_player.save.knows(id), "learn " + id)
	_player.command("cloud-cast/" + id)
	simulate(_player, 0.55)
	_expect(_player.world.spells.active(id), "cast " + id + " in the court")
