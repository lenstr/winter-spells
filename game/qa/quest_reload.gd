extends SchoolProbe


## Replacing a profile must retire its whole adventure, including the
## separate navigation grids and the sea actors loaded during a dive.
func exercise() -> void:
	var player: PlayerScreen = pupil()
	var peer: PlayerScreen = pupil(1) if game.players.size() == 2 else null
	var before: Dictionary = peer.save.encode() if peer else {}
	player.save.house = "wing"
	player.save.friendship = "dive"
	player.save.deeds.assign(["song", "bun2", "shell"])
	player.save.beacons.assign([0, 1])
	player.save.errands = true
	player.save.minutes.assign([1, 4])
	player.save.passages["grove"] = 2
	player.save.village.assign(["hide", "post"])
	player.save.rescue = "prison"
	player.save.captive = true
	player.save.letter = true
	player.command("travel_day/21")
	player.world.depths.resume()
	simulate(player, 0.3)
	await _capture("before_reload")
	for cycle: int in range(3):
		_expect(player.world.depths.captive, "return inside the cell")
		var record: Dictionary = player.save.encode()
		var old: Dictionary[String, WeakRef] = _watch(player)
		game.session.ledger.players[0] = Progress.decode(record, 0)
		game.session.reload(0)
		await _frames(8)
		player = game.players[0]
		simulate(player, 0.31)
		_expect(player.save.encode() == record, "all story and discovery flags survive")
		if peer:
			_expect(peer == game.players[1] and peer.save.encode() == before, "other game intact")
		var pending: PackedStringArray = []
		for key: String in old:
			if old[key].get_ref() != null:
				pending.append(key)
		print("RELOAD ", cycle, " static ", OS.get_static_memory_usage(), " retained ", pending)
		_expect(pending.is_empty(), "old stories released on reload %d" % cycle)
	player.command("reef-postpone")
	simulate(player, 1.65)
	_expect(player.world.depths.can_enter(), "postponement still returns to the lake")
	await _capture("after_reload")


func _watch(player: PlayerScreen) -> Dictionary[String, WeakRef]:
	var stage: Stage = player.world
	var dive: LakeDive = stage.depths
	return {
		"profile": weakref(player.save),
		"stage": weakref(stage),
		"classmates": weakref(stage.pupils),
		"pupil dialogue": weakref(stage.pupils.talk),
		"cup": weakref(stage.cup),
		"stands": weakref(stage.cup.stands),
		"playroom": weakref(stage.playroom),
		"keep": weakref(stage.keep),
		"story": weakref(stage.friends),
		"bakery": weakref(stage.friends.bakery),
		"dive": weakref(dive),
		"paths": weakref(dive.paths),
		"king": weakref(dive.arrest),
		"prison": weakref(dive.captivity),
		"village": weakref(dive.village),
		"deed": weakref(dive.village.deeds[0]),
		"feast": weakref(dive.village.feast),
	}
