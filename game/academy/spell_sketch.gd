class_name SpellSketch
extends RefCounted

## Each book has a 300 × 130 stage. The backgrounds are painted at 2× and
## the smaller articulated figures at 3×. Share both sheets between players,
## but keep an independent animation clock and path for each pupil.
const STAGE := Vector2(300, 130)
const CAST_SCALE: int = 3
const MOUSE := Rect2(0, 0, 64, 44)
const CAT := Rect2(64, 0, 64, 44)
const DOG := Rect2(128, 0, 64, 44)
const FOX := Rect2(192, 0, 64, 44)
const OWL := Rect2(256, 0, 44, 44)
const EAGLE := Rect2(0, 44, 64, 52)
const WING := Rect2(64, 44, 48, 52)
const FISH := Rect2(112, 44, 64, 52)
const LAMP := Rect2(176, 44, 32, 52)
const BUSH := Rect2(208, 44, 92, 52)
const MAGE := Rect2(0, 96, 64, 64)
const SHADE := Rect2(64, 96, 48, 64)
const GLOBE := Rect2(112, 96, 64, 64)
const CAULDRON := Rect2(176, 96, 104, 64)
const FIREFLY := Rect2(192, 160, 48, 48)
const LEDGE := Rect2(240, 160, 60, 48)
const STEAMS: Array[Color] = [
	Color("6fb8ff"), Color("ffcf5c"), Color("ff7d8f"), Color("8be08c")
]
const INK := Color("110f32")
const HONEY := Color("ffe793")
const JADE := Color("91ffdf")
static var _sets: Texture2D
static var _cast: Texture2D

var _at: Vector2
var _left: bool = false
var _running: bool = false
var _trail: Array[Vector2i] = []
var _paws: Vector2i
var _scent: Vector2i


func _init(task: SpellTask) -> void:
	if not _sets:
		_sets = load("res://game/academy/practice_stages.svg") as Texture2D
		_cast = load("res://game/academy/practice_cast.svg") as Texture2D
	_at = _feet(task)
	_paws = task.paws
	_scent = task.scent


static func _feet(task: SpellTask) -> Vector2:
	if task.kind == SpellTask.Kind.TRACK:
		return Vector2(30, 39) + Vector2(task.paws) * Vector2(43, 36)
	return Vector2(56 + task.lane * 94, 113)


func advance(task: SpellTask, delta: float) -> void:
	if task.kind not in [SpellTask.Kind.TRACK, SpellTask.Kind.DODGE]:
		return
	if task.kind == SpellTask.Kind.TRACK and _paws != task.paws:
		if _scent != task.scent:
			_trail.clear()
			_scent = task.scent
		else:
			_trail.append(_paws)
			if _trail.size() > 5:
				_trail.pop_front()
		_paws = task.paws
	var target: Vector2 = _feet(task)
	if target.x != _at.x:
		_left = target.x < _at.x
	var speed: float = 345 if task.kind == SpellTask.Kind.TRACK else 720
	_at = _at.move_toward(target, speed * delta)
	_running = _at != target


func draw(page: SpellPage, task: SpellTask, age: float, spark: float) -> void:
	var cell := Vector2(task.kind % 3, floori(task.kind / 3.0))
	var bounds := Rect2(Vector2.ZERO, STAGE)
	page.draw_texture_rect_region(_sets, bounds, Rect2(cell * STAGE * 2, STAGE * 2))
	match task.kind:
		SpellTask.Kind.SNEAK:
			_sneak(page, task, age)
		SpellTask.Kind.LEAP:
			_leap(page, task, age, spark)
		SpellTask.Kind.TRACK:
			_track(page, task, age)
		SpellTask.Kind.SOAR:
			_soar(page, task, age)
		SpellTask.Kind.DODGE:
			_dodge(page, task, age)
		SpellTask.Kind.SWIM:
			_swim(page, task, age)
		SpellTask.Kind.WARD:
			_ward(page, task, age)
		SpellTask.Kind.SCRY:
			_scry(page, task, age)
		SpellTask.Kind.BREW:
			_brew(page, task, age)
	if spark > 0:
		for i: int in range(10):
			var ray: Vector2 = Vector2.from_angle(TAU * i / 10) * (18 + 43 * (1 - spark))
			SchoolActivity.badge(page, STAGE / 2 + ray, 2 + 5 * spark, Color(HONEY, spark))
	page.frame(bounds, Color.TRANSPARENT, Color("f6c18aaf"), 12)


static func _stamp(
	page: SpellPage,
	source: Rect2,
	at: Vector2,
	scale: float = 1,
	tint: Color = Color.WHITE,
	flip: bool = false
) -> void:
	var size: Vector2 = source.size * scale
	var box := Rect2(at - size / 2, size)
	if flip:
		box.size.x = -size.x
	var cut := Rect2(source.position * CAST_SCALE, source.size * CAST_SCALE)
	page.draw_texture_rect_region(_cast, box, cut, tint)


static func _oval(page: SpellPage, at: Vector2, extent: Vector2, tint: Color) -> void:
	page.draw_colored_polygon(SchoolActivity.oval(at, extent), tint)


static func _shine(page: SpellPage, at: Vector2, radius: float, tint: Color) -> void:
	page.draw_circle(at, radius, Color(tint, 0.14))
	page.draw_circle(at, radius * 0.72, Color(tint, 0.28))
	SchoolActivity.badge(page, at, radius * 0.6, tint)


static func _animal(
	page: SpellPage, source: Rect2, feet: Vector2, size: float, age: float, running: bool, flip: bool = false
) -> void:
	var bounce: float = absf(sin(age * 20)) * 4 if running else sin(age * 3.8) * 0.7
	_oval(page, feet, Vector2(23, 3) * size, Color("110f3277"))
	_stamp(page, source, feet - Vector2(0, 18 + bounce) * size, size, Color.WHITE, flip)


static func _sneak(page: SpellPage, task: SpellTask, age: float) -> void:
	var owl := Vector2(150, 31)
	var awake: bool = task.owl == SpellTask.Owl.AWAKE
	var sleeping: bool = task.owl == SpellTask.Owl.ASLEEP
	if awake:
		var light: PackedVector2Array = [owl, Vector2(284, 108), Vector2(12, 108)]
		page.draw_colored_polygon(light, Color("ffe39946"))
	for side: int in [-1, 1]:
		var ear := owl + Vector2(side * 12, -9)
		var spike := Vector2(side * 5, -4 if sleeping else -16)
		page.draw_colored_polygon(
			PackedVector2Array([ear + Vector2(-5, 0), ear + spike, ear + Vector2(5, 0)]),
			Color("bc7550")
		)
	_stamp(page, OWL, owl)
	for side: int in [-1, 1]:
		var eye := owl + Vector2(7 * side, -4)
		if awake:
			page.draw_circle(eye, 5, Color("ffca4e"))
			page.draw_circle(eye, 3, INK)
			page.draw_circle(eye + Vector2(1, -1), 1.2, Color.WHITE)
		else:
			page.draw_arc(eye, 4, 0.2, PI - 0.2, 10, INK, 1.5, true)
	var label: String = "Беги!" if sleeping else "Замри!"
	if not task.won:
		page.words(
			Rect2(175, 9, 62, 22), label, 14, JADE if sleeping else HONEY,
			page.BOLD, HORIZONTAL_ALIGNMENT_CENTER, true
		)
	_shine(page, Vector2(272, 94), 11 + sin(age * 3), HONEY)
	var x: float = lerpf(31, 267, minf(task.position, 1))
	_animal(page, MOUSE, Vector2(x, 109), 0.88, age, task.held)


static func _leap(page: SpellPage, task: SpellTask, age: float, spark: float) -> void:
	var origin := Vector2(29, 107)
	var rise := Vector2(45, -17)
	var current: int = mini(4, task.stage) if task.goal else task.stage % 5
	for i: int in range(5):
		var place: Vector2 = origin + rise * i
		var tint: Color = Color.WHITE if i <= current else Color("c5c1e3")
		_stamp(page, LEDGE, place + Vector2.DOWN * 12, 0.68, tint)
		if i == current + 1:
			_shine(page, place - Vector2.DOWN * 14, 11 + sin(age * 4), HONEY)
	var hop: float = School.smooth(0, 1, 1 - spark)
	var feet: Vector2 = origin + rise * current
	if current > 0:
		feet -= rise * (1 - hop)
		feet.y -= sin(hop * PI) * 13
	_animal(page, CAT, feet, 0.78, age, false)
	var bar := Rect2(248, 11, 24, 108)
	page.frame(bar, Color("151337ea"), page.EDGE, 12)
	var width: float = task.band_width()
	var top: float = bar.end.y - (task.band + width * 0.5) * bar.size.y
	var zone := Rect2(bar.position.x - 6, top, 36, width * bar.size.y)
	page.frame(zone, Color("f5ac42"), Color("ffeaab"), 6)
	var needle := Vector2(260, bar.end.y - task.needle * bar.size.y)
	var inside: bool = absf(task.needle - task.band) <= width * 0.5
	if inside:
		page.frame(zone.grow(2), Color.TRANSPARENT, Color.WHITE, 8, 2)
	_shine(page, needle, 12, JADE if inside else HONEY)
	_stamp(page, FIREFLY, needle, 0.47)


func _track(page: SpellPage, task: SpellTask, age: float) -> void:
	var cell := Vector2(43, 36)
	var origin := Vector2(10, 12)
	for y: int in range(SpellTask.FIELD.y):
		for x: int in range(SpellTask.FIELD.x):
			var tile := Vector2i(x, y)
			var floor := Rect2(origin + Vector2(tile) * cell, cell - Vector2.ONE)
			var grass: Color = Color("378774") if (x + y) % 2 == 0 else Color("28685d")
			var edge: Color = HONEY if tile == task.paws else Color("9bc78a44")
			page.frame(floor, grass, edge, 6)
			var corner := Vector2(7 if (x + y) % 2 else 32, 8 if x % 2 else 28)
			var flower: Vector2 = floor.position + corner
			SchoolActivity.badge(page, flower, 3.1, Color("ffe6bd93"), 5)
			page.draw_circle(flower + Vector2(4, -2), 1.1, Color("f1949293"))
	for i: int in range(_trail.size()):
		if _trail[i] != task.paws:
			var at: Vector2 = origin + (Vector2(_trail[i]) + Vector2.ONE * 0.5) * cell
			page.icon("paw", at, 16, Color(HONEY, 0.26 + 0.12 * i))
	var heat: float = task.warmth()
	_animal(page, DOG, _at, 0.65, age, _running, _left)
	var nose := _at + Vector2(-18 if _left else 18, -11)
	page.draw_circle(nose, 2 + 7 * heat, Color(HONEY, 0.5 * heat))
	page.draw_circle(nose, 1 + 1.4 * heat, Color("99ccff").lerp(HONEY, heat))
	var hint: String = "Горячо" if heat > 0.74 else "Тепло" if heat >= 0.5 else "Холодно"
	page.words(Rect2(237, 10, 56, 16), hint, 11, page.PAPER, page.BOLD)
	for i: int in range(6):
		var lit: bool = heat * 6 > i
		var tint: Color = Color("6fb8ff").lerp(Color("ff7a45"), i / 5.0)
		page.frame(Rect2(247, 91 - i * 12, 36, 9), tint if lit else INK, Color(tint, 0.6), 4)
	page.words(Rect2(236, 104, 58, 16), "Ходы · %d" % task.patience, 11, HONEY, page.BOLD)


## Rotate the foreground and distant flight feathers around the shoulder;
## the body stays centred on the altitude checked by the flight rules.
static func _wing(page: SpellPage, at: Vector2, angle: float, tint: Color) -> void:
	var points: PackedVector2Array = []
	var uvs: PackedVector2Array = []
	for corner: Vector2 in [Vector2.ZERO, Vector2.RIGHT, Vector2.ONE, Vector2.DOWN]:
		var local: Vector2 = corner * WING.size - Vector2(40, 40)
		points.append(at + local.rotated(angle) * 0.56)
		uvs.append((WING.position + corner * WING.size) * CAST_SCALE / _cast.get_size())
	page.draw_polygon(points, PackedColorArray([tint]), uvs, _cast)


static func _soar(page: SpellPage, task: SpellTask, age: float) -> void:
	var ring := Vector2(lerpf(72, 278, task.approach), 110 - task.ring * 79)
	var high: float = SpellTask.RING * 79 + 2
	var at := Vector2(72, 110 - task.altitude * 79)
	var ready: bool = absf(task.altitude - task.ring) <= SpellTask.RING
	var tint: Color = JADE if ready else HONEY
	if ring.x > at.x + 33:
		page.draw_dashed_line(Vector2(96, ring.y), ring - Vector2(10, 0), Color(INK, 0.64), 1.6, 4)
	var hoop: PackedVector2Array = SchoolActivity.oval(ring, Vector2(8, high))
	page.draw_polyline(hoop, Color("7a465c"), 6.5, true)
	page.draw_polyline(hoop, tint, 3.3, true)
	SchoolActivity.badge(page, ring - Vector2(0, high), 5, Color.WHITE)
	var flap: float = sin(age * (13 if task.held else 5)) * (0.83 if task.held else 0.36)
	var tilt: float = task.climb * 0.5
	_wing(page, at + Vector2(2, 1), flap + 0.6 + tilt, Color("907093"))
	_stamp(page, EAGLE, at, 0.85)
	_wing(page, at, flap - 0.1 + tilt, Color.WHITE)
	for i: int in range(4):
		var trail := at + Vector2(-28 - 9 * i, sin(age * 5 + i) * 2 + i * task.climb * 4)
		SchoolActivity.badge(page, trail, 3.2 - i * 0.55, Color.WHITE)


func _dodge(page: SpellPage, task: SpellTask, age: float) -> void:
	for i: int in range(3):
		var x: float = 56 + i * 94
		var lit: bool = i != task.danger
		var lamp := Vector2(x, 27)
		var shrub := Vector2(x, 94)
		_stamp(page, BUSH, shrub, 0.94, Color.WHITE if lit else Color("626b97"))
		if lit:
			var flash: float = 1 - task.approach
			var beam: PackedVector2Array = [
				lamp + Vector2(-6, 0), lamp + Vector2(6, 0), Vector2(x + 36, 113), Vector2(x - 36, 113)
			]
			page.draw_colored_polygon(beam, Color(1, 0.84, 0.42, 0.23 + 0.41 * flash * flash))
			_oval(page, Vector2(x, 112), Vector2(36, 5), Color("fff38885"))
			_shine(page, lamp, 19, HONEY)
		else:
			page.icon("sleep", Vector2(x, 56), 17, JADE)
		_stamp(page, LAMP, lamp, 0.9, Color.WHITE if lit else Color("32385c"))
	_animal(page, FOX, _at, 0.95, age, _running, _left)
	page.frame(Rect2(90, 121, 120, 4), INK, Color.TRANSPARENT, 2)
	var remaining: float = maxf(0, task.approach)
	page.frame(Rect2(90, 121, 120 * remaining, 4), HONEY, Color.TRANSPARENT, 2)


static func _swim(page: SpellPage, task: SpellTask, age: float) -> void:
	for lane: int in range(3):
		var line: float = 30 + 35 * lane
		var tint: Color = Color("fff0bcaa") if task.pearl == lane else Color("def8ff44")
		page.draw_dashed_line(Vector2(30, line), Vector2(286, line), tint, 1, 5)
	for i: int in range(10):
		var bubble := Vector2(27 + i * 26, 113 - fposmod(age * 20 + i * 36, 101))
		page.draw_arc(bubble, 1.8 + (i % 3), 0, TAU, 15, Color("c3fbff8a"), 1.1, true)
	var pearl := Vector2(88 + task.approach * 184, 30 + task.pearl * 35)
	_shine(page, pearl, 17 + sin(age * 4), HONEY)
	page.draw_circle(pearl, 10, Color("ffbe70"))
	page.draw_circle(pearl, 8, Color("ffefdd"))
	page.draw_circle(pearl - Vector2(2, 3), 3, Color.WHITE)
	var fish := Vector2(62, 30 + task.swim_depth * 35 + sin(age * 6) * 1.2)
	_stamp(page, FISH, fish, 0.91)


static func _ward(page: SpellPage, task: SpellTask, age: float) -> void:
	var hero := Vector2(150, 84)
	var ways: Array[Vector2] = [Vector2.LEFT, Vector2.UP * 0.56, Vector2.RIGHT]
	var reach: float = 32 + 87 * SpellTask.REACH
	var ready: bool = task.approach <= SpellTask.REACH and not task.friendly
	var aura: Color = JADE if ready else Color("ccc0ffe6")
	var edge: PackedVector2Array = SchoolActivity.oval(hero, Vector2(reach, reach * 0.56))
	page.draw_polyline(edge, Color(aura, 0.28), 5, true)
	page.draw_polyline(edge, aura, 1.5, true)
	_stamp(page, MAGE, hero + Vector2.DOWN * sin(age * 3), 0.9)
	_shine(page, hero + Vector2(20, -12), 7 + sin(age * 6), JADE)
	if task.won:
		return
	var foe: Vector2 = hero + ways[task.danger] * (32 + 87 * task.approach)
	if task.friendly:
		_shine(page, foe, 16, HONEY)
		SchoolActivity.badge(page, foe, 11, Color.WHITE, 5)
	else:
		var sway := Vector2(sin(age * 8), cos(age * 7)) * 2.2
		_stamp(page, SHADE, foe + sway, 0.58)
	if task.guard > 0:
		var angle: float = ways[task.lane].angle()
		var glow: float = task.guard / SpellTask.SHIELD
		for i: int in range(3):
			var tint := Color(JADE, maxf(0, glow - i * 0.24))
			page.draw_arc(hero, 30 + i * 3, angle - 0.8, angle + 0.8, 18, tint, 3, true)
	var cue: String = "Пропусти" if task.friendly else "Подожди"
	if ready:
		cue = task.labels()[task.danger] + "!"
	var x: float = 209 if task.danger == 0 else 8
	page.words(
		Rect2(x, 10, 83, 24), cue, 13, HONEY if task.friendly else JADE,
		page.BOLD, HORIZONTAL_ALIGNMENT_CENTER, true
	)


static func _scry(page: SpellPage, task: SpellTask, age: float) -> void:
	var pair := Vector2i(-1, -1)
	if task.time >= SpellTask.SHOW and not task.swaps.is_empty() and task.guess < 0:
		pair = task.swaps[0]
	var move: float = School.smooth(0, 1, task.swap)
	# Paint the nearer globe last so it always passes in front.
	for i: int in range(3):
		if i != pair.x and i != pair.y:
			_globe(page, task, i, Vector2(60 + i * 90, 68), age)
	if pair.x >= 0:
		for i: int in [pair.y, pair.x]:
			var other: int = pair.y if i == pair.x else pair.x
			var x: float = lerpf(60 + i * 90, 60 + other * 90, move)
			var y: float = 68 + sin(PI * move) * (21 if i == pair.x else -29)
			_globe(page, task, i, Vector2(x, y), age)


static func _globe(page: SpellPage, task: SpellTask, place: int, at: Vector2, age: float) -> void:
	_oval(page, at + Vector2.DOWN * 31, Vector2(28, 4), Color("200d3388"))
	_stamp(page, GLOBE, at, 1.12)
	var centre: Vector2 = at - Vector2.DOWN * 5
	for i: int in range(3):
		var angle: float = age * 0.7 + i * 2.1
		var mist: Vector2 = centre + Vector2.from_angle(angle) * 8
		_oval(page, mist, Vector2(13, 7), Color("e6f4ff24"))
	var revealed: bool = task.guess >= 0 or task.time < SpellTask.SHOW or task.won
	if revealed and task.globes[place] == task.star:
		_shine(page, centre, 19, HONEY)
		SchoolActivity.badge(page, centre, 16 + 1.5 * sin(age * 5), HONEY, 5)
	elif task.answering():
		page.words(Rect2(centre - Vector2(12, 12), Vector2(24, 24)), "?", 20, page.PAPER, page.DISPLAY)


static func ingredient(page: SpellPage, index: int, at: Vector2, width: float) -> void:
	_stamp(page, Rect2(index * 48, 160, 48, 48), at, width / 48)


static func _brew(page: SpellPage, task: SpellTask, age: float) -> void:
	var tint: Color = STEAMS[task.steam]
	var cauldron := Vector2(75, 86)
	for i: int in range(6):
		var flame: float = 8 + 4 * sin(age * 9 + i * 2)
		var fire := Vector2(44 + i * 12, 116 - flame * 0.4)
		_oval(page, fire, Vector2(6, flame), Color("ff8c43"))
		_oval(page, fire, Vector2(3, flame * 0.78), HONEY)
	_stamp(page, CAULDRON, cauldron)
	_oval(page, Vector2(75, 65), Vector2(35, 6), tint)
	for i: int in range(7):
		var rise: float = fposmod(age * 0.42 + i / 7.0, 1.0)
		var sway: float = sin(age * 2.5 - rise * 7) * 12
		var puff := Vector2(75 + sway, 58 - rise * 44)
		page.draw_circle(puff, 8 + rise * 10, Color(tint, 0.94 * (1 - rise)))
		if i % 2:
			SchoolActivity.badge(page, puff + Vector2(12, 0), 3 + rise * 1.5, Color.WHITE)
	page.frame(Rect2(33, 121, 84, 4), INK, Color.TRANSPARENT, 2)
	page.frame(Rect2(33, 121, 84 * maxf(0, task.approach), 4), HONEY, Color.TRANSPARENT, 2)
	page.frame(Rect2(143, 7, 147, 116), Color("f7dfb0"), Color("a87048"), 7, 2)
	page.words(Rect2(154, 11, 132, 18), "Рецепт", 15, page.DARK, page.DISPLAY)
	var labels: Array[String] = task.labels()
	for i: int in range(4):
		var y: float = 42 + i * 22
		var index: int = task.recipe[i]
		var swatch := Vector2(160, y)
		page.draw_circle(swatch, 7.5, STEAMS[i])
		page.draw_arc(swatch, 7.5, 0, TAU, 20, page.DARK, 1, true)
		page.draw_circle(swatch - Vector2(2, 2), 2, Color("ffffffa8"))
		ingredient(page, index, Vector2(182, y), 22)
		page.words(
			Rect2(197, y - 9, 88, 18),
			labels[index],
			14,
			page.DARK,
			page.BOLD,
			HORIZONTAL_ALIGNMENT_LEFT
		)
