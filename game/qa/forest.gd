extends SchoolProbe


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if "--vega" in OS.get_cmdline_user_args():
		await _vega(player)
		return
	if game.players.size() == 2:
		await _pair(player, pupil(1))
		return
	_expect(journey(player, "to/forest", 52), "across meadow to arch")
	simulate(player, 0.64)
	await _capture("woodland")
	var woods: ForbiddenForest = player.world.forest
	_expect(woods.residents.size() == 6, "six centaurs")
	for i: int in range(3):
		if not _meet(player, i):
			continue
		var keeper: Centaur = woods.nearest
		_expect(keeper.bones.has(&"mouth") and keeper.bones.has(&"tool"), "face and tool rig")
		await _capture("keeper%d" % i)
		var lines: Array[String] = []
		for j: int in range(3):
			if j == 0:
				player.press(&"use", true)
				simulate(player, 0.74)
				var mouth: int = keeper.bones[&"mouth"]
				var opening: Vector3 = keeper.rig.get_bone_pose_position(mouth)
				simulate(player, 0.127)
				_expect(
					opening.distance_to(keeper.rig.get_bone_pose_position(mouth)) > 0.001,
					"animated lip"
				)
				_expect(
					keeper.rig.get_bone_pose_scale(mouth).is_equal_approx(Vector3.ONE),
					"one stable jaw"
				)
				await _capture("keeper_talk%d" % i)
			else:
				player.command("glade")
			var words: String = player.menu.description
			_expect(words.length() > 0 and not words in lines, "new reply from " + keeper.name)
			lines.append(words)
			simulate(player, 0.35)
		player.command("close")
		if i == 0:
			_go(player, "hollow")
			var walker: Traveller = player.world.traveller
			walker.tilt = 0.37
			simulate(player, 0.45)
			await _capture("ancient")
		if i == 2:
			_lamp(player, keeper)
	for i: int in range(3):
		if _meet(player, 3 + i):
			await _challenge(player, i)
	_expect(player.save.duels.size() == 3, "all three duels")
	var save: Progress = Progress.decode(player.save.encode(), 0)
	_expect(save.duels == player.save.duels, "duel records")
	player.save.day = 21
	player.world.sync_season()
	_expect(journey(player, "to/forest"), "winter arch")
	simulate(player, 0.81)
	await _capture("winter_woodland")


func _go(player: PlayerScreen, id: String) -> bool:
	var place: Dictionary = game.session.paths.waypoints[id]
	player.go_to(id, id, place)
	var arrived: bool = follow(player, 45)
	_expect(arrived, "reach " + id)
	return arrived


func _meet(player: PlayerScreen, id: int) -> bool:
	if not _go(player, "glade%d" % id):
		return false
	simulate(player, 0.89)
	var nearest: Centaur = player.world.forest.nearest
	var seen: bool = nearest and nearest.index == id
	_expect(seen, "meeting %d" % id)
	return seen


func _lamp(player: PlayerScreen, keeper: Centaur) -> void:
	var piece: ForestKeeper = keeper.piece
	var lights: Lanterns = player.world.lights
	var bulb: Vector3 = piece.hand_light()
	_expect(lights.has_bulb_at(bulb), "hand lantern position")
	player.world.cast(player.world.camera.unproject_position(bulb), false)
	# A swinging arm can return near the initial pose. Check the entire
	# arc and its light, independently of the arrival phase.
	var excursion: float = 0
	var tracked: bool = true
	for i: int in range(150):
		player.tick(1.0 / 60)
		var at: Vector3 = piece.hand_light()
		excursion = maxf(excursion, at.distance_to(bulb))
		tracked = tracked and lights.has_bulb_at(at)
		if i == 46:
			_expect(not game.session.lamp_on(piece.global_position), "cast at moving lamp")
			game.session.toggle_lamp(piece.global_position)
		elif i > 52:
			tracked = tracked and lights.has_light_at(at)
	print("TIKHON travel ", excursion, " followed ", tracked)
	_expect(excursion > 0.01 and tracked, "lantern follows hand throughout the arc")
	_expect(game.session.lamp_on(piece.global_position), "relight Tikhon")


func _start(player: PlayerScreen) -> ForestDuel:
	player.press(&"use", true)
	simulate(player, 0.87)
	var activity: ForestDuel = player.menu.activity as ForestDuel
	_expect(activity and activity.duel.phase == Duel.Phase.CHOICE, "open duel")
	return activity


func _challenge(player: PlayerScreen, index: int) -> void:
	var card: ForestDuel = _start(player)
	if not card:
		return
	await _capture("rival%d" % index)
	if index == 0:
		player.press(&"right", true)
		player.press(&"use", true)
		_expect(not player.menu.visible and player.save.duels.is_empty(), "peaceful reply")
		card = _start(player)
	player.press(&"use", true)
	var duel: Duel = card.duel
	_expect(duel.phase == Duel.Phase.CHARGE, "first charge")
	if index == 0:
		simulate(player, 17)
		_expect(duel.phase == Duel.Phase.LOST, "lose all three hearts")
		await _capture("duel_retry")
		player.command("retry")
	_expect(duel.misses == 0, "fresh lives")
	for i: int in range(Duel.GOAL):
		if duel.phase != Duel.Phase.CHARGE:
			_expect(false, "fresh attack")
			player.command("close")
			return
		simulate(player, duel.windup() - duel.age - 0.18)
		player.press(&"cast", true)
		_expect(duel.phase == Duel.Phase.CHARGE, "charge cannot be returned")
		if i == 0:
			await _capture("charge%d" % index)
		simulate(player, 0.2 + duel.flight() * duel.beat())
		_expect(duel.phase == Duel.Phase.ATTACK, "spell in air")
		if i == 0:
			await _capture("flying%d" % index)
			player.pointer_down(3, Vector2(50, 85), true)
			player.pointer_up(3, Vector2(50, 85))
		else:
			player.press(&"cast", true)
		_expect(duel.phase == Duel.Phase.COUNTER and duel.hits == i + 1, "cast")
		if i + 1 == Duel.GOAL:
			_expect(index in player.save.duels, "win saved before projectile lands")
		simulate(player, 0.28)
		if i == 0:
			await _capture("shield%d" % index)
		simulate(player, 0.84)
	_expect(duel.phase == Duel.Phase.WON, "win game %d" % index)
	simulate(player, 0.845)
	await _capture("winner%d" % index)
	player.command("done")
	card = _start(player)
	if card:
		var repeat: String = duel.rival.rematch
		_expect(card._spoken == repeat, "changed challenge")
		player.press(&"pause", true)


func _place(player: PlayerScreen, index: int) -> void:
	var place: Dictionary = game.session.paths.waypoints["glade%d" % index]
	player.world.traveller.place(SchoolPaths.flat(School.point(place)), School.number(place.angle))
	simulate(player, 1.14)


## Observe the real blink and camera framing. Never override bone poses.
func _vega(player: PlayerScreen) -> void:
	_place(player, 1)
	var keeper: Centaur = player.world.forest.nearest
	_expect(keeper and keeper.index == 1, "meet Vega")
	if not keeper:
		return
	var face: MeshInstance3D = keeper.rig.get_child(0) as MeshInstance3D
	var previous: float = face.lod_bias
	var other: MeshInstance3D
	if game.players.size() == 2:
		_place(pupil(1), 1)
		var observer: Centaur = pupil(1).world.forest.nearest
		other = observer.rig.get_child(0) as MeshInstance3D
	await _capture("vega_approach")
	player.press(&"use", true)
	simulate(player, 0.75)
	_expect(player.world.in_dialogue(), "open the keeper conversation")
	var pack: ArtPack = keeper.piece.pack
	var description: Dictionary = pack.objects[keeper.rig.name]
	var stream: String = description.surfaces[0].arrays.indices
	var count: int = pack.block(stream).size() >> 2
	var surface: ArrayMesh = face.mesh as ArrayMesh
	_expect(surface.surface_get_array_index_len(0) == count, "original triangles in portrait")
	if PhoneGraphics.enabled:
		_expect(face.lod_bias > previous, "keep detail for the entire dialogue")
		if other:
			_expect(other.lod_bias == previous, "independent detail in the second camera")
			_expect(face.material_override != other.material_override, "independent portrait light")
	var eyes: int = keeper.bones[&"eyes"]
	var closed: bool = false
	var reopened: bool = false
	await _capture("vega_speaking")
	for i: int in range(480):
		player.tick(1.0 / 120.0)
		var scale_y: float = keeper.rig.get_bone_pose_scale(eyes).y
		if not closed and scale_y < 0.12:
			closed = true
			await _capture("vega_blink")
		elif closed and scale_y > 0.98:
			reopened = true
			await _capture("vega_open")
			break
	_expect(closed and reopened, "eyelids close and reopen")
	player.command("glade")
	simulate(player, 0.43)
	_expect(face.lod_bias >= previous, "reply keeps the portrait")
	player.command("close")
	_expect(face.lod_bias == previous, "restore regular detail on leaving")


func _pair(left: PlayerScreen, right: PlayerScreen) -> void:
	right.save.day = 21
	right.world.sync_season()
	_place(left, 3)
	_place(right, 4)
	var a: ForestDuel = _start(left)
	var b: ForestDuel = _start(right)
	if not a or not b:
		return
	left.command("stay")
	right.command("stay")
	simulate(left, a.duel.windup() + a.duel.flight() * a.duel.beat())
	simulate(right, 1.04)
	_expect(
		a.duel.phase == Duel.Phase.ATTACK and b.duel.phase == Duel.Phase.CHARGE, "split challenges"
	)
	await _capture("duo_forest")
	left.press(&"cast", true)
	simulate(left, 0.26)
	simulate(right, 1.14)
	_expect(a.duel.hits == 1 and b.duel.hits == 0, "independent shields")
	await _capture("duo_counter")
	right.press(&"pause", true)
	_expect(not right.is_menu() and left.is_menu() and right.ui.visible, "leave one challenge")
	simulate(left, 0.97)
	for i: int in range(1, Duel.GOAL):
		simulate(left, a.duel.windup() - a.duel.age + a.duel.flight() * a.duel.beat())
		left.press(&"cast", true)
		simulate(left, 1.15)
	_expect(left.save.duels.size() == 1 and right.save.duels.is_empty(), "separate wins")
	left.press(&"pause", true)
