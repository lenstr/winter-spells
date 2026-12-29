class_name TrailChapter
extends FriendChapter

## Casting light on a crossing wakes the prints for half a minute.
const SHINE: float = 34.0
const PACE: float = 6.2
const NEAR: float = 7.0
var _scene: KittenTrail
var _front: float = 0
var _glow: float = 0
var _shown: int = -1
var _beacon: Glints
var _motes: Glints
var _runner: SchoolActor
var _run: float = -1


func _init(owner: FriendshipStory) -> void:
	super(owner)
	for child: Node in world.court.find_children("*", "Node3D", true, false):
		if child is KittenTrail:
			_scene = child
			break


func step() -> String:
	return "paw%d" % mini(2, progress())


func progress() -> int:
	for i: int in range(3):
		if not done("paw%d" % i):
			return i
	return 3


func crossing() -> PawCrossing:
	var index: int = progress()
	return _scene.crossings[index] if _scene and index < _scene.crossings.size() else null


func lit() -> bool:
	return _glow > 0 and _shown == progress()


func _gap() -> float:
	var place: PawCrossing = crossing()
	return place.global_position.distance_to(world.traveller.hero.position) if place else INF


func advance(delta: float) -> void:
	if _run >= 0:
		_escape(delta)
	if save.friendship != "trail" or not _scene:
		if _beacon:
			_beacon.hide()
		if _shown >= 0:
			_fade(delta)
		return
	_fade(delta)
	_twinkle()
	if not lit():
		return
	var hero: Vector3 = world.traveller.hero.position
	for trail: PawTrail in crossing().trails():
		if trail.spent or _front < trail.length():
			continue
		if SchoolPaths.flat(trail.finish()).distance_to(SchoolPaths.flat(hero)) < 1.25:
			_reach(trail)
			return


func _fade(delta: float) -> void:
	if _shown < 0:
		return
	_glow = maxf(0, _glow - delta)
	_front += delta * PACE
	for trail: PawTrail in _scene.crossings[_shown].trails():
		trail.shine(_front, smoothstep(0, 1.5, _glow))
	_dust()
	# Look at the ground once, the lens stays free afterwards.
	if _front < 5 and _glow > SHINE - 1.2:
		var walker: Traveller = world.traveller
		walker.tilt = lerpf(walker.tilt, minf(walker.tilt, -0.34), 1 - exp(-delta * 4))
	if _glow <= 0:
		_shown = -1


## Small lights above the prints keep their line visible from afar.
func _dust() -> void:
	if not _motes:
		_motes = Glints.new()
		_motes.setup(96, 1.5, 0.25, 0.3)
		world.add_child(_motes)
	_motes.visible = _glow > 0
	_motes.begin()
	var fade: float = smoothstep(0, 1.5, _glow)
	for trail: PawTrail in _scene.crossings[_shown].trails():
		if trail.spent:
			continue
		var along: float = 0.8
		while along < minf(_front, trail.length()):
			var at: Vector3 = trail.to_global(trail.curve.sample_baked(along))
			at.y = world.context.paths.height(SchoolPaths.flat(at))
			at.y += 0.3 + 0.12 * sin(world.time * 2.2 + along * 2)
			var pulse: float = 0.6 + 0.4 * sin(world.time * 3.4 - along * 1.6)
			_motes.put(at, 0.36, Color(Conjuring.BLUE, fade * pulse))
			along += 0.9
	_motes.end()


func _twinkle() -> void:
	var place: PawCrossing = crossing()
	if not _beacon:
		_beacon = Glints.new()
		_beacon.setup(10, 1.7, 0.5, 0.2)
		world.add_child(_beacon)
	_beacon.visible = place != null and not lit()
	if not _beacon.visible:
		return
	var at: Vector3 = place.global_position
	_beacon.begin()
	for i: int in range(9):
		var phase: float = fposmod(world.time * 0.29 + i / 9.0, 1.0)
		var angle: float = i * 2.4 + world.time * 0.55
		var ring: Vector3 = Vector3(cos(angle), 0, sin(angle)) * 0.62 * (1 - phase * 0.6)
		var alpha: float = sin(phase * PI)
		_beacon.put(
			at + ring + Vector3.UP * (0.12 + phase * 1.5), 0.42, Color(Conjuring.BLUE, alpha)
		)
	_beacon.put(at + Vector3.UP * 0.16, 1.5, Color(Conjuring.BLUE, 0.5))
	_beacon.end()


func _reveal() -> void:
	var place: PawCrossing = crossing()
	if not place or save.friendship != "trail":
		return
	_shown = progress()
	_front = 0
	_glow = SHINE
	world.sound.play("star", 0.6, 1.18)
	world.effects.burst(place.global_position + Vector3.UP * 0.1, Conjuring.BLUE, 44, 1.9, 1.1)
	for trail: PawTrail in place.trails():
		trail.lay(world.context.paths)


func _reach(trail: PawTrail) -> void:
	var at: Vector3 = trail.finish()
	if not trail.home:
		trail.uncover(world.context.paths)
		_glow = maxf(_glow, 16)
		world.sound.play("oops", 0.62)
		world.effects.burst(trail.treasure().global_position, Conjuring.AMBER, 24, 0.9, 0.7)
		world.notice.emit(trail.lesson)
		return
	var place: PawCrossing = crossing()
	_glow = minf(_glow, 3)
	world.sound.play("mew", 0.7, 1.05)
	world.sound.play("star", 0.7, 1.0 + 0.1 * place.index)
	world.effects.burst(at + Vector3.UP * 0.3, Conjuring.AMBER, 60, 1.5, 1.0)
	finish("paw%d" % place.index)
	world.notice.emit(place.success)
	if progress() == 3:
		_run = 0
		save.friendship = "bakery"
		story.store()
		story.directed.emit()


## The kitten itself is only seen for a moment, far up the stairs.
func _escape(delta: float) -> void:
	var path: Path3D = _scene.escape()
	if not path:
		_run = -1
		return
	if not _runner:
		_runner = SchoolActor.new()
		_runner.name = "Рыжик на лестнице"
		_runner.show_model("mounts", "cat_autumn")
		_runner.scale = Vector3.ONE * 0.91
		world.add_child(_runner)
	_run += delta * 4.1
	var span: float = path.curve.get_baked_length()
	_runner.visible = _run < span
	if _run >= span:
		_run = -1
		return
	var at: Vector3 = path.to_global(path.curve.sample_baked(_run))
	var ahead: Vector3 = path.to_global(path.curve.sample_baked(minf(span, _run + 0.3)))
	at.y = world.context.paths.height(SchoolPaths.flat(at))
	_runner.position = at
	_runner.rotation.y = atan2(at.x - ahead.x, at.z - ahead.z)
	_runner.pace = 1
	_runner.animate(delta)


func hint() -> String:
	return "Посветить на следы" if not lit() and _gap() < 4.4 else ""


func use(_player: PlayerScreen) -> bool:
	if lit() or _gap() >= 4.4:
		return false
	_light()
	return true


func _light() -> void:
	var at: Vector3 = crossing().global_position + Vector3.UP * 0.1
	world.fire(at, Conjuring.BLUE, _reveal)


func consider(aim: WandAim) -> void:
	if not lit() and _gap() < NEAR:
		aim.offer(WandAim.Target.CLUE, 0, crossing().global_position + Vector3.UP * 0.2, 0.7)


func touch(_player: PlayerScreen, aim: WandAim) -> bool:
	if lit() or _gap() >= NEAR:
		return false
	# A star or a lantern under the pointer keeps its own magic.
	if aim.kind != WandAim.Target.CLUE and not (aim.assisted and not aim.has_target()):
		return false
	_light()
	return true


func guide(player: PlayerScreen) -> bool:
	var place: PawCrossing = crossing()
	if not place:
		return false
	var data: Dictionary = {
		"x": place.global_position.x,
		"y": place.global_position.y,
		"z": place.global_position.z,
		"angle": place.global_rotation.y
	}
	player.go_to("trail", "Следы Рыжика", data)
	return true


func paint(page: GameOverlay) -> void:
	if _gap() > 22 or world.clock.room:
		return
	var rect: Rect2 = card(page, Vector2(236, 78))
	var paw: Vector2 = Vector2(rect.position.x + 41, rect.get_center().y)
	page.draw_circle(paw, 29, Color("dbeaffee"))
	if lit():
		var share: float = _glow / SHINE
		page.draw_arc(paw, 31, -PI / 2, -PI / 2 + TAU * share, 48, page.MINT, 3, true)
	PawSketch.draw(page, "cat", paw + Vector2(0, 2), 40, Color("1d4f92"))
	var tail: bool = progress() == 2
	if tail:
		PawSketch.draw(page, "ribbon", paw + Vector2(20, 0), 40, Color("2a6fd0"))
	var words: Rect2 = Rect2(rect.position + Vector2(80, 9), Vector2(rect.size.x - 88, 24))
	page.words(words, "Лапка Рыжика", 18, page.GOLD, page.DISPLAY, HORIZONTAL_ALIGNMENT_LEFT)
	page.lines(
		Rect2(words.position + Vector2(0, 25), Vector2(words.size.x, 40)),
		"И лента волочится рядом" if tail else "Четыре пальца, коготков не видно",
		13,
		page.PAPER,
		page.TEXT
	)
