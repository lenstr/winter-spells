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
		_expect(not _realm.court and not _realm.near_island(), "invisible before reunion on " + mount)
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
	_expect(_realm.near_island() and _realm.court.visible, "castle at the ceiling")
	_expect(_player.hint().is_empty(), "no boarding button")
	await _capture("sky_castle")
	_expect(not _player.ui.hits.has("use"), "fly directly without using a menu")
	await _fly_in()
	var above: Vector3 = _pilot.at
	_expect(_realm.active and not _pilot.active, "land in the kingdom")
	if not _realm.active:
		return
	await _capture("sky_court")
	_expect(_realm.court.flock.size() == 10, "ten griffins")
	_expect(not _realm.court.paths.can_step(Vector2(235, 0)), "no walking off the edge")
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
	await _capture("sky_chimes")
	_solve([0, 2, 1, 0])
	_station(2)
	await _capture("sky_twins")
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
	await _capture("sky_moon")
	_solve([2])
	_station(5)
	await _capture("sky_crown")
	_solve([2])
	_reward("starstep")
	var restored: Progress = Progress.decode(save.encode(), 0)
	_expect(restored.cloud_seals.size() == 5 and restored.sky_friends.size() == 4, "keep seals and memories")
	_expect(restored.knows("tailwind") and restored.knows("starstep"), "keep both spells")
	_player.command("map")
	await _capture("sky_map")
	_expect(not _player.menu.has_action("cloud-go/4"), "the sun riddle is retired")
	if "--sky-post" in OS.get_cmdline_user_args():
		await _post()
		_player.command("map")
	_player.command("cloud-go/11")
	_expect(follow(_player), "reach the southern arch")
	simulate(_player, 0.32)
	_player.command("use")
	simulate(_player, 0.55)
	_expect(not _realm.active and _pilot.active, "return to flight")
	_expect(_pilot.at.distance_to(above) < 0.5, "return above the same spot")
	_pilot.yaw += PI
	await _fly_in(false)
	_expect(_realm.active, "second landing")
	_player.command("pause")
	_player.command("cloud-leave")
	_expect(_pilot.active and not _realm.active, "leave through the pause menu")
	_player.command("griffin")
	simulate(_player, 17)
	_expect(not _pilot.active and not _realm.court.visible, "island vanishes on descent")
	_expect(_player.world.traveller.paths == _player.context.paths, "school paths restored")
	await _capture("sky_home")


func _fly_in(capture: bool = true) -> void:
	_player.controls.keys[&"up"] = true
	for step: int in range(600):
		_player.tick(1.0 / 60)
		if _realm.in_transit() or _realm.active:
			break
	_player.controls.keys.clear()
	_expect(_realm.in_transit(), "fly into the landing lane")
	simulate(_player, 0.9)
	if capture:
		await _capture("sky_arch")
	simulate(_player, 1.1)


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
	_expect(_player.menu.image != null and _player.sound.active, "illustrated riddle with sound")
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


func _post() -> void:
	var save: Progress = _player.save
	_player.command("cloud-go/12")
	_expect(follow(_player, 25), "reach the gate guard")
	simulate(_player, 0.4)
	await _capture("sky_guard")
	_player.command("use")
	_expect(_player.menu.page == "cloud-watch", "meet a griffin of the watch")
	_player.command("cloud-post")
	await _capture("sky_mail")
	for i: int in [0, 3, 1, 2, 4, 5]:
		_player.command("cloud-go/%d" % (SkyPost.LETTER + i))
		var walker: Traveller = _player.world.traveller
		_expect(walker.destination != "", "route to letter %d" % i)
		if i == 0:
			_player.controls.keys[&"right"] = true
			simulate(_player, 0.79)
			_player.controls.keys.clear()
			_player.controls.keys[&"up"] = true
			simulate(_player, 2.72)
			_player.controls.keys.clear()
			_expect(walker.point.y < -36, "enter the labyrinth by walking")
			_player.controls.keys[&"guide"] = true
			simulate(_player, 6)
			_player.controls.keys.clear()
			await _capture("sky_corridor")
		_expect(follow(_player, 280), "walk to letter %d" % i)
		simulate(_player, 0.32)
		if i in [0, 3, 5]:
			await _capture("sky_letter%d" % i)
		_player.command("use")
		_expect(i in save.sky_letters, "take letter %d" % i)
		if i not in save.sky_letters:
			return
		_player.command("cloud-go/%d" % (SkyPost.VILLAGER + i))
		_expect(follow(_player, 280), "walk to house %d" % i)
		simulate(_player, 0.48)
		if i in [0, 4]:
			await _capture("sky_home%d" % i)
		_player.command("use")
		simulate(_player, 0.63)
		_expect(i in save.sky_delivered, "deliver letter %d" % i)
		if i in [0, 5]:
			await _capture("sky_recipient%d" % i)
		_player.command("cloud-post")
	_expect(save.sky_plume == "aurora", "mail route unlocks aurora")
	_player.command("close")
	for side: int in [0, 1]:
		await _run_course(side)
	_player.command("map")
	_player.command("cloud-colours")
	_player.command("cloud-dye/aurora")
	await _capture("sky_plumes")
	var restored: Progress = Progress.decode(save.encode(), 0)
	_expect(restored.sky_plume == "aurora" and restored.plumes().size() == 3, "save all three plumes")
	_player.command("close")


func _run_course(side: int) -> void:
	var post: SkyPost = _realm.court.post
	_player.command("map")
	_player.command("cloud-village")
	_player.command("cloud-go/%d" % (SkyPost.VILLAGER + 6 + side))
	_expect(follow(_player, 130), "reach coach %d" % side)
	simulate(_player, 0.45)
	_player.command("use")
	_player.command("cloud-start/%d" % side)
	_expect(post.race == side, "start field run %d" % side)
	_player.controls.keys[&"guide"] = true
	var seen: bool = false
	for step: int in range(60 * 65):
		_player.tick(1.0 / 60)
		if post.race < 0:
			break
		if post.gate == 2 and not seen and _player.world.traveller.remaining() < 15:
			seen = true
			await _capture("sky_run%d" % side)
	_player.controls.keys.clear()
	_expect(side in _player.save.sky_races, "finish field run %d" % side)
