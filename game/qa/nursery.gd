extends SchoolProbe

## Plays every toy of the firefly garden with the pupil's own controls.
var _room: Node3D


func exercise() -> void:
	var player: PlayerScreen = pupil()
	_room = player.world.garden.room
	if game.players.size() == 2:
		await _together(player, pupil(1))
		return
	_expect(journey(player, "school/4"), "reach the garden")
	simulate(player, 0.6)
	_expect(player.hint() == "Поймать светлячка", "fireflies first · " + player.hint())
	await _capture("arrival")
	await _cost(player)
	var part: String = _only()
	if part in ["", "tune"]:
		await _tune(player)
	if part in ["", "paint"]:
		await _paint(player)
	if part in ["", "dragon"]:
		await _dragon(player)
	if part in ["", "tower"]:
		await _tower(player)
	if part in ["", "moon"]:
		await _moon(player)
	if part in ["", "views"]:
		await _fireflies(player)
		_expect(journey(player, "to/hall"), "leave through the same door")
		_expect(not player.world.playroom.live(), "toys rest in an empty room")
		_expect(journey(player, "school/4"), "come back")
		simulate(player, 0.3)
		await _views(player)


## Draw calls and triangles added to the arrival view by the toys.
func _cost(player: PlayerScreen) -> void:
	var view: RID = player.viewport.get_viewport_rid()
	var totals: Array[Vector2i] = []
	for shown: bool in [true, false]:
		for corner: PlayCorner in player.world.playroom.corners:
			corner.spot.visible = shown
		await _frames(3)
		var sum: Vector2i = Vector2i.ZERO
		for pass_type: RenderingServer.ViewportRenderInfoType in [
			RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE,
			RenderingServer.VIEWPORT_RENDER_INFO_TYPE_SHADOW
		]:
			sum.x += RenderingServer.viewport_get_render_info(
				view, pass_type, RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME
			)
			sum.y += RenderingServer.viewport_get_render_info(
				view, pass_type, RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME
			)
		totals.append(sum)
	for corner: PlayCorner in player.world.playroom.corners:
		corner.spot.show()
	var added: Vector2i = totals[0] - totals[1]
	print("TOYS draws %d of %d, primitives %d of %d" % [added.x, totals[0].x, added.y, totals[0].y])
	_expect(added.x < 150, "toys stay within their drawing budget")


## `--nursery --only tower` repeats a single game while working on it.
func _only() -> String:
	var flags: PackedStringArray = OS.get_cmdline_user_args()
	var at: int = flags.find("--only")
	return flags[at + 1] if at >= 0 and flags.size() > at + 1 else ""


func _walk(player: PlayerScreen, x: float, z: float, look: Vector3) -> void:
	var walker: Traveller = player.world.traveller
	var goal: Vector2 = SchoolPaths.flat(_room.to_global(Vector3(x, 0, z)))
	var focus: Vector2 = SchoolPaths.flat(_room.to_global(look))
	var yaw: float = atan2(goal.x - focus.x, goal.y - focus.y)
	if not walker.guide("toy", "", goal, yaw):
		_expect(false, "route to %s %s" % [x, z])
		return
	_expect(follow(player, 12), "walk to %.1f %.1f" % [x, z])
	simulate(player, 1.4)


func _tap(player: PlayerScreen, at: Vector3) -> void:
	var point: Vector2 = player.world.project(at, player.size)
	var covered: String = player.ui.action_at(point)
	_expect(covered.is_empty(), "nothing covers the toy · " + covered)
	player.pointer_down(-1, point, false)
	player.pointer_up(-1, point)
	player.tick(1.0 / 60)


func _corner(player: PlayerScreen, id: String) -> PlayCorner:
	for corner: PlayCorner in player.world.playroom.corners:
		if corner.spot.name == id:
			return corner
	return null


func _tune(player: PlayerScreen) -> void:
	var tune: MushroomTune = player.world.context.playtime.tune
	var band: PlayCorner = _corner(player, "MushroomBand")
	await _walk(player, -2.5, 1.2, Vector3(-5, 0, 1.2))
	_expect(player.hint() == "Разбудить гриб", "a sleeping mushroom · " + player.hint())
	await _capture("tune_asleep")
	player.press(&"use", true)
	_expect(tune.awake() == 1 and tune.playing, "one note starts the frog")
	for index: int in [0, 0, 1, 2, 2, 2, 4, 4, 5, 6, 6, 6, 6]:
		_tap(player, band.item_at(index))
		simulate(player, 0.09)
	_expect(tune.levels[2] == 3 and tune.levels[6] == 4, "taps raise the notes %s" % tune.levels)
	var heard: Array[int] = []
	var listen: Callable = func(index: int, _level: int) -> void: heard.append(index)
	tune.rang.connect(listen)
	simulate(player, MushroomTune.BEAT * 16)
	tune.rang.disconnect(listen)
	_expect(heard.size() == tune.awake() * 2, "every note twice a round %s" % [heard])
	simulate(player, 0.17)
	await _capture("tune")
	while tune.levels[6] > 0:
		_tap(player, band.item_at(6))
	_expect(tune.levels[6] == 0, "a mushroom can sleep again")


func _paint(player: PlayerScreen) -> void:
	var spell: CaterpillarSpell = player.world.context.playtime.spell
	var corner: PlayCorner = _corner(player, "CaterpillarCorner")
	await _walk(player, 2.45, 0.95, Vector3(5, 0, 0.95))
	_expect(player.hint() == "Капнуть жёлтой краской", "nearest paint · " + player.hint())
	await _capture("paint_plain")
	player.press(&"use", true)
	_expect(spell.drops == [1], "yellow from the button")
	simulate(player, 0.62)
	_tap(player, corner.item_at(0))
	simulate(player, 0.3)
	await _capture("paint_drops")
	_tap(player, corner.item_at(2))
	_expect(spell.drops == [1, 0], "a third drop has to wait")
	simulate(player, 0.7)
	_expect(spell.parts == [3], "red and yellow make orange")
	for pair: Array in [[1, 2], [0, 2], [2, 2]]:
		for paint: int in pair:
			_tap(player, corner.item_at(paint))
			simulate(player, 0.4)
		simulate(player, 0.6)
	_expect(spell.parts == [3, 4, 5, 2], "orange, green, violet and blue")
	await _capture("painted")
	# The last part follows the caterpillar's own wish.
	var wish: int = spell.wish
	for step: int in range(2):
		_tap(player, corner.item_at(corner.suggestion()))
		simulate(player, 0.5)
	simulate(player, 0.4)
	_expect(spell.parts.size() == 5 and spell.parts[4] == wish, "the pointer mixes the wish")
	_expect(spell.granted >= 1, "the wish is granted")
	simulate(player, 3.1)
	_expect(spell.phase == CaterpillarSpell.Phase.COCOON, "asleep in a cocoon")
	_expect(player.hint() == "Постучать в кокон", "wake it · " + player.hint())
	await _capture("cocoon")
	for i: int in range(3):
		player.press(&"use", true)
		simulate(player, 0.35)
	_expect(spell.butterflies.size() == 1, "a butterfly hatches")
	_expect(spell.butterflies[0].colors[1] == CaterpillarSpell.COLORS[4], "in the chosen colours")
	simulate(player, 3.2)
	await _capture("butterfly")
	_expect(spell.phase == CaterpillarSpell.Phase.PAINT and spell.parts.is_empty(), "a new one")
	simulate(player, 10)
	await _capture("butterfly_dance")


func _dragon(player: PlayerScreen) -> void:
	var hiding: DragonHide = player.world.context.playtime.hiding
	await _walk(player, -2.75, 3.4, Vector3(-4.2, 0, 4.55))
	_expect(player.hint() == "Играть в прятки", "the dragon invites · " + player.hint())
	await _capture("dragon_nap")
	player.press(&"use", true)
	simulate(player, 0.45)
	await _capture("dragon_dash")
	simulate(player, 0.6)
	_expect(hiding.phase == DragonHide.Phase.HIDDEN, "gone")
	var corner: DragonCorner = _corner(player, "DragonCorner")
	var used: Dictionary[int, bool] = {}
	for round_now: int in range(3):
		var spot: int = hiding.spot
		used[spot] = true
		var other: int = (spot + 1) % DragonHide.SPOTS
		if round_now == 0:
			await _beside(player, corner, other)
			player.press(&"use", true)
			_expect(hiding.phase == DragonHide.Phase.HIDDEN, "not in the wrong place")
			simulate(player, 0.42)
			await _capture("dragon_empty")
			simulate(player, 9.5)
			_expect(hiding.tail_shown(), "the tail gives a hint")
		await _beside(player, corner, spot)
		if round_now == 0:
			await _capture("dragon_tail")
		_expect(player.hint().begins_with("Заглянуть"), "look inside · " + player.hint())
		player.press(&"use", true)
		_expect(hiding.phase == DragonHide.Phase.FOUND, "found in " + DragonCorner.NAMES[spot])
		simulate(player, 0.8)
		await _capture("dragon_found%d" % round_now)
		simulate(player, 2.3)
	_expect(used.size() >= 2, "different places %s" % [used.keys()])
	_expect(hiding.phase == DragonHide.Phase.PARTY and hiding.count == 3, "three stars")
	await _walk(player, -2.4, 3.1, Vector3(-4.2, 0, 4.55))
	await _capture("dragon_party")
	simulate(player, 5)
	_expect(hiding.phase == DragonHide.Phase.NAP, "tired and ready to play again")


func _beside(player: PlayerScreen, corner: DragonCorner, index: int) -> void:
	var at: Vector3 = _room.to_local(corner.item_at(index))
	var inward: Vector2 = Vector2(at.x, at.z).direction_to(Vector2(0, 1.6)) * 1.05
	await _walk(player, at.x + inward.x, at.z + inward.y, Vector3(at.x, 0, at.z))


func _tower(player: PlayerScreen) -> void:
	var tower: TurtleTower = player.world.context.playtime.tower
	await _walk(player, 2.35, 3.1, Vector3(4.1, 0, 4.5))
	_expect(player.hint() == "Отпустить черепашку", "a swinging turtle · " + player.hint())
	await _capture("tower_start")
	_expect(_wait(player, tower, 0.6, true), "far from the middle")
	player.press(&"use", true)
	simulate(player, 0.62)
	_expect(tower.phase == TurtleTower.Phase.TUMBLE and tower.offsets.is_empty(), "a funny miss")
	await _capture("tower_tumble")
	simulate(player, 1.6)
	for i: int in range(TurtleTower.GOAL):
		_expect(_wait(player, tower, 0.12, false), "above the tower")
		player.press(&"use", true)
		player.tick(0.1)
		if i == 2:
			await _capture("tower_drop")
		simulate(player, 0.75)
		_expect(tower.offsets.size() == i + 1, "turtle %d" % (i + 1))
		if i == 3:
			await _capture("tower_four")
	_expect(tower.phase == TurtleTower.Phase.PARTY, "up to the moon")
	simulate(player, 0.5)
	await _capture("tower_moon")
	simulate(player, 4.3)
	await _capture("tower_leave")
	simulate(player, 1.5)
	_expect(tower.phase == TurtleTower.Phase.SWING and tower.offsets.is_empty(), "build again")


func _wait(player: PlayerScreen, tower: TurtleTower, gap: float, far: bool) -> bool:
	for frame: int in range(900):
		var distance: float = absf(tower.swing() - tower.top())
		if tower.phase == TurtleTower.Phase.SWING and (distance > gap if far else distance < gap):
			return true
		player.tick(1.0 / 60)
	return false


func _moon(player: PlayerScreen) -> void:
	var bells: MoonStars = player.world.context.playtime.bells
	var walker: Traveller = player.world.traveller
	await _walk(player, 0, 1.5, Vector3(0, 0, -4))
	_expect(player.hint() == "Подпрыгнуть до звёзд", "on the moon · " + player.hint())
	for i: int in range(MoonStars.COUNT):
		player.press(&"jump" if i % 2 else &"use", true)
		player.controls.keys.clear()
		var highest: float = 0
		for frame: int in range(90):
			player.tick(1.0 / 60)
			highest = maxf(highest, walker.jump_height)
			if i == 1 and frame == 34:
				await _capture("moon_jump")
		_expect(highest > 2.6 and highest < 3.1, "high jump %.2f" % highest)
		_expect(bells.lit == i + 1, "star %d wakes" % (i + 1))
		simulate(player, 0.5)
		_expect(walker.air_time == 0, "soft landing")
	simulate(player, 0.4)
	await _capture("moon_shower")
	simulate(player, 7)
	_expect(bells.lit == 0, "stars sleep again")
	await _walk(player, 1.9, 3.0, Vector3(0, 0, -4))
	player.press(&"jump", true)
	player.controls.keys.clear()
	simulate(player, 0.3)
	_expect(walker.jump_height < 1, "an ordinary jump beside the moon")
	simulate(player, 0.7)
	_tap(player, _corner(player, "MoonCorner").item_at(0))
	player.controls.keys[&"guide"] = true
	var peak: float = 0
	for frame: int in range(240):
		player.tick(1.0 / 60)
		peak = maxf(peak, walker.jump_height)
	player.controls.keys.clear()
	_expect(peak > 2.6, "a tap on the moon walks there and jumps")


func _fireflies(player: PlayerScreen) -> void:
	var garden: FireflyGarden = player.world.garden
	await _walk(player, 0, 0.3, Vector3(0, 0, -4))
	for i: int in range(garden.flowers.size()):
		if i % 2:
			for flower: FireflyGarden.Flower in garden.flowers:
				if flower.caught < 0:
					_tap(player, flower.bug.global_position)
					break
		else:
			player.press(&"use", true)
		simulate(player, 0.24)
	_expect(garden.count == 5, "all five fireflies")
	simulate(player, 1.6)
	await _capture("rainbow")
	_expect(garden.rainbow.visible, "the rainbow remains")
	player.press(&"use", true)
	_expect(garden.count == 0, "fireflies again")
	# An empty piece of floor beside the button at the bottom of the screen.
	var floor_at: Vector3 = _room.to_global(Vector3(-1.1, 0, -0.9))
	if player.ui.action_at(player.world.project(floor_at, player.size)).is_empty():
		_tap(player, floor_at)
	_expect(garden.count == 0, "a tap on the floor catches nothing")


## Two pupils share the toys, but each keeps their own fireflies.
func _together(first: PlayerScreen, second: PlayerScreen) -> void:
	var play: Playtime = game.session.playtime
	for player: PlayerScreen in [first, second]:
		_expect(journey(player, "school/4"), "both reach the garden")
	await _walk(first, -2.5, 1.2, Vector3(-5, 0, 1.2))
	await _walk(second, 2.45, 0.95, Vector3(5, 0, 0.95))
	_both(0.3)
	first.press(&"use", true)
	second.press(&"use", true)
	_expect(play.tune.awake() == 1 and play.spell.drops.size() == 1, "two games at once")
	var before: float = play.time
	_both(2.0)
	_expect(absf(play.time - before - 2.0) < 0.02, "shared time runs once %.3f" % (play.time - before))
	_expect(play.ear(0) and not play.ear(1), "one of them plays the shared sounds")
	_tap(second, _corner(second, "CaterpillarCorner").item_at(0))
	_both(1.2)
	var left: ToyModel = _corner(first, "CaterpillarCorner").spot.get_node("Caterpillar/Segment1")
	var right: ToyModel = _corner(second, "CaterpillarCorner").spot.get_node("Caterpillar/Segment1")
	_expect(left.palette == right.palette, "the same colour on both screens")
	_expect(left.body.mesh == right.body.mesh, "one mesh for both screens")
	await _walk(second, -2.4, 0.2, Vector3(-5, 0, 0.6))
	_both(0.1)
	second.press(&"use", true)
	_expect(play.tune.awake() == 2, "the second pupil joins the tune")
	_both(0.7)
	first.world.refresh_partner(second.world)
	second.world.refresh_partner(first.world)
	await _capture("pair")
	before = play.time
	first.command("pause")
	for frame: int in range(60):
		second.tick(1.0 / 60)
	_expect(absf(play.time - before - 1.0) < 0.05, "a pause does not stop the other pupil")
	_expect(play.ear(1), "sound moves to the active pupil")
	first.command("close")
	before = play.time
	_both(1.0)
	_expect(absf(play.time - before - 1.0) < 0.05, "together again %.3f" % (play.time - before))
	await _walk(second, 0, 0.3, Vector3(0, 0, -4))
	second.press(&"use", true)
	_expect(
		second.world.garden.count == 1 and first.world.garden.count == 0, "own fireflies as before"
	)
	_expect(journey(second, "to/hall"), "the second leaves")
	before = play.time
	simulate(first, 1.0)
	_expect(absf(play.time - before - 1.0) < 0.05, "the first keeps playing")


func _both(seconds: float) -> void:
	for frame: int in range(ceili(seconds * 60)):
		for player: PlayerScreen in game.players:
			player.tick(1.0 / 60)


func _views(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	player.ui.hide()
	stage.weather.hide()
	var view: Camera3D = stage.camera
	for shot: Array in [
		["west", Vector3(3.6, 2.6, 1.8), Vector3(-5, 0.8, 1.2)],
		["east", Vector3(-3.6, 2.6, 1.8), Vector3(5, 0.8, 1.2)],
		["south", Vector3(0, 2.7, -1.9), Vector3(0, 0.8, 6)],
		["north", Vector3(0, 2.7, 5.7), Vector3(0, 1.2, -4)],
	]:
		var eye: Vector3 = shot[1]
		var focus: Vector3 = shot[2]
		view.fov = 72
		view.global_position = _room.to_global(eye)
		view.look_at(_room.to_global(focus))
		await _capture("view_" + str(shot[0]))
	view.near = 6.4
	view.global_position = _room.to_global(Vector3(0, 11.5, 2))
	view.global_rotation = Vector3(-PI / 2, 0, 0)
	await _capture("top")
