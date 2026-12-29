class_name LakeGame
extends RefCounted

const TOTAL: int = 7
const LIMIT: float = 30.0
var active: bool = false
var count: int = 0
var elapsed: float = 0
var bugs: Array[Node3D] = []
var _centre: WorldAnchor
var _bounds: SchoolTrigger
var _stage: Stage


func _init(world: Stage) -> void:
	_stage = world
	for marker: WorldAnchor in world.valley.anchors:
		if marker.key == "lake_spirits":
			_centre = marker
	for volume: SchoolTrigger in world.valley.triggers:
		if volume.key == "lake_game":
			_bounds = volume


func _prepare() -> void:
	var pack: ArtPack = ArtPack.get_pack("lake")
	for i: int in range(TOTAL):
		var insect: Node3D = Node3D.new()
		insect.name = "Firefly%d" % (i + 1)
		insect.add_child(pack.make("spirit"))
		insect.add_child(pack.make("wing0"))
		insect.add_child(pack.make("wing1"))
		_centre.add_child(insect)
		bugs.append(insect)


func begin() -> void:
	if not _centre or not _bounds:
		return
	if bugs.is_empty():
		_prepare()
	active = true
	count = 0
	elapsed = 0.0
	_stage.traveller.cancel()
	for bug: Node3D in bugs:
		bug.show()
	advance(0)


func cancel(message: String = "") -> void:
	active = false
	for insect: Node3D in bugs:
		insect.hide()
	if message:
		_stage.notice.emit(message)


func advance(delta: float) -> void:
	if not active:
		return
	elapsed += delta
	if elapsed >= LIMIT:
		cancel("Время вышло. Попробуйте ещё раз.")
		return
	if not _bounds.contains(_stage.traveller.hero.position):
		cancel("Вы покинули озеро")
		return
	var camera: Camera3D = _stage.camera
	var t: float = _stage.time
	for i: int in range(bugs.size()):
		var bug: Node3D = bugs[i]
		if not bug.visible:
			continue
		var angle: float = i * TAU / TOTAL + t * 0.41
		bug.position = Vector3(
			_centre.radius * cos(angle),
			1.23 * sin(t * 1.94 + i * 4),
			_centre.radius * 1.246 * sin(angle)
		)
		var gap: float = camera.global_position.distance_to(bug.global_position)
		bug.global_basis = camera.global_basis.scaled(
			Vector3.ONE * maxf(0.001, smoothstep(0.51, 2.978, gap))
		)
		var left: Node3D = bug.get_child(1)
		var right: Node3D = bug.get_child(2)
		left.rotation.y = 0.25 + 0.93 * sin(16 * t + i)
		right.rotation.y = -left.rotation.y


func consider(aim: WandAim) -> void:
	for index: int in range(bugs.size()):
		var insect: Node3D = bugs[index]
		if insect.is_visible_in_tree():
			aim.offer(WandAim.Target.INSECT, index, insect.global_position, 0.51)


func cast(cursor: Vector2, assist: bool) -> void:
	var aim: WandAim = WandAim.new(_stage.camera, cursor, assist, _stage.pixel_scale)
	consider(aim)
	strike(aim)


func strike(aim: WandAim) -> void:
	var target: int = aim.index
	if target < 0 or target >= bugs.size() or not bugs[target].visible:
		var camera: Camera3D = _stage.camera
		_stage.fire(
			camera.global_position + camera.project_ray_normal(aim.cursor) * 10, Conjuring.BLUE
		)
		return
	var point: Vector3 = bugs[target].global_position
	bugs[target].hide()
	_stage.fire(point, Conjuring.BLUE)
	_stage.effects.burst(point, Color("d4ffff"), 26, 0.64, 0.52)
	count += 1
	_stage.sound.play("star", 0.73, 1 + 0.045 * count)
	if count != TOTAL:
		return
	var save: Progress = _stage.save
	save.lake_best = minf(save.lake_best, elapsed) if save.lake_best > 0 else elapsed
	_stage.context.ledger.store()
	_stage.sound.play("seal")
	_stage.effects.celebrate(_stage.traveller.hero.position)
	cancel("Все огоньки пойманы за %.1f с! Вернитесь к Тиму." % elapsed)


func paint(page: GameOverlay) -> void:
	var rect: Rect2 = Rect2(page.size.x * 0.5 - 106, 82, 212, 59)
	page.frame(rect, SpellPage.INK, SpellPage.EDGE, 16, 1, 7)
	page.icon("waves", rect.position + Vector2(29, 30), 29, SpellPage.MINT)
	page.words(
		Rect2(rect.position + Vector2(48, 4), Vector2(146, 24)),
		"Озёрные светлячки",
		17,
		SpellPage.GOLD,
		SpellPage.BOLD
	)
	var text: String = "%d из %d    ·    %.1f с" % [count, TOTAL, maxf(0, LIMIT - elapsed)]
	page.words(
		Rect2(rect.position + Vector2(47, 27), Vector2(146, 26)),
		text,
		18,
		SpellPage.PAPER,
		SpellPage.BOLD
	)
