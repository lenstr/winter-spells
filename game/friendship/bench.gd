class_name CraftBench
extends SchoolActivity

## A close view of one working place. The camera looks straight at the
## board and keeps it inside the free part of the page, next to the notes.
## Pieces are pressed where they are seen, with any kind of input.
var stage: Stage
var menu: SchoolMenu
var bakery: BakeryChapter
var board: Node3D
var extent: Vector2
var focus: Vector3 = Vector3.ZERO
var distance: float = 4.2
var tilt: float = 0
var won: bool = false
var said: String = ""
var scene: Rect2
var notes: Rect2
var _unit: float = 100
var _hud: GameOverlay
var _hidden: Array[Node3D] = []


func _init(player: PlayerScreen, title: String, place: Node3D, span: Vector2) -> void:
	player.controls.clear()
	stage = player.world
	menu = player.menu
	bakery = stage.friends.bakery
	board = place
	extent = span
	_hud = player.ui
	stage.traveller.cancel()
	stage.traveller.velocity = Vector2.ZERO
	_hud.hide()
	menu.open("friend-bench", title, FriendshipStory.TITLE)
	menu.activity = self
	stage.sound.play("pages", 0.6)
	for node: Node3D in [stage.traveller.hero, stage.traveller.pet, stage.partner]:
		if node and node.visible:
			_hidden.append(node)
			node.hide()


func finish() -> void:
	for node: Node3D in _hidden:
		if is_instance_valid(node):
			node.show()
	_hud.show()
	stage.traveller.follow(0)


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	stage.time += delta
	work(delta)
	bakery.advance(delta)
	stage.locals.update(delta)
	stage.effects.advance(delta, stage.traveller.hero)
	stage.lights.around(board.global_position, stage.time, stage.save.economy)
	stage.contact.update(stage)
	_layout(page.size)
	_look(page.size)


## Moving parts of this particular bench.
func work(_delta: float) -> void:
	pass


func _layout(size: Vector2) -> void:
	var margin: float = 8 if size.y < 500 or size.x < 530 else 16
	var top: float = 52 if size.y < 500 else 78
	if size.x > size.y * 1.18:
		var width: float = clampf(size.x * 0.31, 210, 372)
		var high: float = minf(size.y - top - margin, 440)
		notes = Rect2(size.x - width - margin, top, width, high)
		notes.position.y += (size.y - top - margin - high) * 0.5
		scene = Rect2(margin, top, size.x - width - margin * 3, size.y - top - margin)
	else:
		var height: float = clampf(size.y * 0.37, 212, 312)
		notes = Rect2(margin, size.y - height - margin, size.x - margin * 2, height)
		scene = Rect2(margin, top, size.x - margin * 2, size.y - top - height - margin * 2)


func _look(size: Vector2) -> void:
	_unit = minf(scene.size.x / extent.x, scene.size.y / extent.y)
	var shift: Vector2 = (scene.get_center() - size * 0.5) / _unit
	# A tall page keeps the board above its middle and the eye below it.
	# Lean further, so that a tray is still seen from above.
	var lean: float = tilt - atan2(shift.y, distance) if tilt > 0 else 0.0
	var facing: Basis = board.global_basis.orthonormalized() * Basis(Vector3.RIGHT, -lean)
	var eye: Vector3 = board.global_transform.orthonormalized() * focus
	eye += facing.z * distance - facing.x * shift.x + facing.y * shift.y
	var lens: Camera3D = stage.camera
	lens.projection = Camera3D.PROJECTION_PERSPECTIVE
	lens.global_transform = Transform3D(facing, eye)
	lens.fov = clampf(rad_to_deg(2 * atan(size.y * 0.5 / _unit / distance)), 8, 120)


## Where a point of the board appears on the page.
func spot(local: Vector3) -> Vector2:
	return stage.project(board.global_transform.orthonormalized() * local, menu.size)


func area(local: Vector3, size: Vector2) -> Rect2:
	var pixels: Vector2 = (size * _unit).max(Vector2(34, 34))
	return Rect2(spot(local) - pixels * 0.5, pixels)


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if down and action == &"cast":
		return choose(player, "bench-hint")
	return false


func choose(player: PlayerScreen, key: String) -> bool:
	if key == "bench-hint":
		if not won:
			advise()
		return true
	if key == "bench-done":
		player.command("close")
		leave(player)
		return true
	return act(player, key)


func act(_player: PlayerScreen, _key: String) -> bool:
	return false


func advise() -> void:
	pass


func leave(player: PlayerScreen) -> void:
	bakery.next(player)


func outline(page: SchoolMenu, rect: Rect2, key: String, color: Color = Color("ffe7a9")) -> void:
	page.hit(key, rect)
	if page.highlighted(key):
		page.frame(rect.grow(3), Color("ffdc8a24"), color, 14, 2)


func paint(page: SchoolMenu) -> void:
	_layout(page.size)
	var low: bool = page.size.y < 500
	var short: bool = low or notes.size.y < 260
	var width: float = minf(420, minf(scene.size.x, page.size.x - (92 if low else 120)))
	var header: Rect2 = Rect2(
		scene.get_center().x - width * 0.5, 8 if low else 14, width, 37 if low else 54
	)
	if page.size.x <= page.size.y * 1.18:
		header.position.x = notes.position.x
	page.frame(header, page.INK, page.EDGE, 17, 1, 7)
	page.words(
		header.grow_individual(-14, -4, -14, 0),
		page.title,
		22 if low or page.size.x < 420 else 30,
		page.PAPER,
		page.DISPLAY
	)
	page.button(
		"back", Rect2(page.size.x - 47, 10, 37, 37), "", false, "cross"
	)
	page.frame(notes, page.INK, Color("cca270"), 19, 1, 10, true)
	page.frame(notes.grow(-5), Color.TRANSPARENT, Color("ffcc7055"), 15, 1, 0, true)
	var inner: Rect2 = notes.grow(-13 if short else -18)
	var row: float = 38 if short else 46
	var bottom: Rect2 = Rect2(inner.position.x, inner.end.y - row, inner.size.x, row)
	inner.size.y -= row + (6 if short else 12)
	content(page, inner, short)
	if won:
		page.button("bench-done", bottom, "Готово", true, "done", 18)
	else:
		controls(page, bottom)


## The remark under the notes, unless a tiny screen has no room for it.
func say(page: SchoolMenu, rect: Rect2, top: float, short: bool) -> void:
	var point: int = 13 if short else 16
	var tall: float = (
		page
		. TEXT
		. get_multiline_string_size(said, HORIZONTAL_ALIGNMENT_CENTER, rect.size.x, point)
		. y
	)
	if top + tall > rect.end.y + 3:
		return
	page.lines(
		Rect2(rect.position.x, top, rect.size.x, tall),
		said,
		point,
		page.MINT if won else page.GOLD,
		page.TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)


func controls(page: SchoolMenu, rect: Rect2) -> void:
	page.button("bench-hint", rect, "Подсказка", false, "bulb", 16)


func content(_page: SchoolMenu, _rect: Rect2, _short: bool) -> void:
	pass
