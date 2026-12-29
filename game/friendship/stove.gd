class_name StovePipes
extends CraftBench

## Turn the squares until the heat reaches the three moulds. Steam marks
## each open end, so a mistake is visible right where it was made.
const SHORT_NAMES: Array[String] = ["Луна", "Звезда", "Сердце"]
var maze: PipeMaze
var practice: bool = false
var _tip: int = -1
var _tip_time: float = 0
var _steam: Glints
var _lit: int = 0


func _init(player: PlayerScreen, again: bool = false) -> void:
	super(player, "Тёплые трубы", player.world.friends.bakery.panel, Vector2(3.35, 2.15))
	practice = again
	focus = Vector3(0, 0.1, 0.05)
	if again:
		bakery.shuffle_pipes()
	maze = bakery.maze
	won = maze.solved()
	_lit = maze.lit.count(true)
	_steam = Glints.new()
	_steam.setup(60, 1.0, 0, 0)
	board.add_child(_steam)
	_tell()
	menu.reset_focus("pipe/%d" % PipeMaze.index_of(Vector2i(0, maze.inlet)))


func finish() -> void:
	if is_instance_valid(_steam):
		_steam.queue_free()
	super.finish()


func act(_player: PlayerScreen, key: String) -> bool:
	if not key.begins_with("pipe/"):
		return false
	var index: int = key.get_slice("/", 1).to_int()
	if won or index < 0 or index >= maze.kinds.size():
		return true
	maze.rotate(index)
	bakery.turned(index)
	if index == _tip:
		_tip = maze.advice() if _tip_time > 0 and maze.advice() == index else -1
	stage.sound.play("ratchet", 0.5, randf_range(0.95, 1.08))
	var now: int = maze.lit.count(true)
	if now > _lit:
		stage.sound.play("kindle", 0.62, 0.9 + now * 0.1)
	elif not maze.leaks.is_empty():
		stage.sound.play("steam", 0.26, randf_range(0.94, 1.1))
	_lit = now
	if maze.solved():
		won = true
		stage.sound.play("seal")
		for row: int in range(3):
			var mould: Vector3 = BakeryChapter.cell_place(Vector2i(PipeMaze.COLUMNS, row))
			stage.effects.burst(
				board.to_global(mould + Vector3(0, 0, 0.3)), Conjuring.AMBER, 22, 0.6, 1.1
			)
		if not practice:
			bakery.finish("heat")
		menu.reset_focus("bench-done")
	_tell()
	return true


func _tell() -> void:
	if won:
		said = "Формочки горячие!"
	elif maze.warm.is_empty():
		said = "Жар не попал даже в первую трубу. Поверни её к огоньку!"
	elif _lit < 3:
		said = "Веди жар от огонька к формочкам. Пар выходит там, где щель."
	else:
		said = "Формочки греются, но где-то ещё идёт пар."


func advise() -> void:
	_tip = maze.advice()
	_tip_time = 5
	if _tip >= 0:
		said = "Поверни отмеченную трубу."
		menu.focus_action("pipe/%d" % _tip)
		stage.sound.play("star", 0.5, 1.2)


func leave(player: PlayerScreen) -> void:
	if not practice:
		super.leave(player)


func work(delta: float) -> void:
	_tip_time = maxf(0, _tip_time - delta)
	_steam.begin()
	for leak: Vector2i in maze.leaks:
		var at: Vector3 = BakeryChapter.cell_place(PipeMaze.cell(leak.x))
		var way: Vector2 = Vector2(PipeMaze.STEPS[leak.y]) * Vector2(1, -1)
		if leak.x < 0:
			at = BakeryChapter.cell_place(Vector2i(-1, maze.inlet))
			way = Vector2.RIGHT
		at += Vector3(way.x, way.y, 0) * 0.24
		for i: int in range(5):
			var t: float = fposmod(age * 0.86 + i * 0.2, 1.0)
			var drift: Vector2 = way * t * 0.2 + Vector2(0.05 * sin(i * 3 + age * 2), t * 0.24)
			_steam.put(
				at + Vector3(drift.x, drift.y, 0.14 + 0.1 * t),
				0.18 + t * 0.32,
				Color(0.9, 0.95, 1.0, 0.62 * sin(t * PI))
			)
	_steam.end()


func paint(page: SchoolMenu) -> void:
	for index: int in range(maze.kinds.size()):
		var at: Vector3 = BakeryChapter.cell_place(PipeMaze.cell(index))
		var cell: Rect2 = area(at, Vector2(0.48, 0.48))
		if not won:
			outline(page, cell, "pipe/%d" % index)
		if _tip_time > 0 and _tip == index:
			page.frame(cell.grow(3), Color.TRANSPARENT, page.MINT, 13, 3)
	super.paint(page)


func content(page: SchoolMenu, rect: Rect2, short: bool) -> void:
	var beside: bool = rect.size.y > rect.size.x * 0.95
	var step: Vector2 = Vector2(0, 40 if short else 52) if beside else Vector2(rect.size.x / 3, 0)
	var box: Vector2 = Vector2(rect.size.x if beside else step.x - 6, 34 if short else 44)
	for i: int in range(3):
		var plate: Rect2 = Rect2(rect.position + step * i, box)
		var warm: bool = maze.lit[i]
		var fill: Color = Color("4a2b2f") if warm else Color("273252")
		page.frame(plate, fill, page.GOLD if warm else page.EDGE, 12)
		var compact: bool = box.x < 167
		var picture: float = minf(box.y * 0.86, 27.0 if compact else 40.0)
		var icon_offset: float = 5 if compact else 8
		var image_size: Vector2 = Vector2(picture, picture * 0.86)
		var image_at: Vector2 = plate.position + Vector2(icon_offset, (box.y - image_size.y) * 0.5)
		page.draw_texture_rect(
			BunBaking.BUNS[i],
			Rect2(image_at, image_size),
			false,
			Color.WHITE if warm else Color(0.5, 0.55, 0.75, 0.8)
		)
		if box.x >= 105:
			page.words(
				plate.grow_individual(-picture - icon_offset - 4, 0, -22, 0),
				SHORT_NAMES[i] if compact else BunOven.NAMES[i],
				14 if short or compact else 16,
				page.PAPER,
				page.BOLD,
				HORIZONTAL_ALIGNMENT_LEFT
			)
		page.icon(
			"fire" if warm else "snow",
			Vector2(plate.end.x - 12, plate.get_center().y),
			17,
			page.GOLD if warm else Color("8fb3e6")
		)
	var top: float = rect.position.y + (step.y * 3 if beside else box.y) + 8
	say(page, rect, top, short)
