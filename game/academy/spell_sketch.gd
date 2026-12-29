class_name SpellSketch
extends RefCounted

## Small ink pictures of the exercises on a 300 by 130 stage. The rules live
## in SpellTask, everything here only reads its state.
const NIGHT: Color = Color("1b2447")
const LEAF: Color = Color("3f7f69")
const SHADE: Color = Color("5b3f9a")
const STEAMS: Array[Color] = [
	Color("6fb8ff"), Color("ffcf5c"), Color("ff7d8f"), Color("8be08c")
]
const COATS: Dictionary[String, Color] = {
	"mouse": Color("c9bfd6"),
	"cat": Color("8f86b8"),
	"dog": Color("d99c5b"),
	"fox": Color("f0803c")
}


static func draw(page: SpellPage, task: SpellTask, age: float, spark: float) -> void:
	page.frame(Rect2(0, 0, 300, 130), NIGHT, Color("cca27066"), 12)
	for i: int in range(9):
		var twinkle: float = 0.8 + 0.5 * sin(age * 1.7 + i * 2.1)
		var at: Vector2 = Vector2(18 + i * 33, 12 + (i * 37) % 23)
		page.draw_circle(at, twinkle, Color("fff3d38c"))
	match task.kind:
		SpellTask.Kind.SNEAK:
			_sneak(page, task, age)
		SpellTask.Kind.LEAP:
			_leap(page, task, age)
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
			var ray: Vector2 = Vector2.from_angle(TAU * i / 10) * (18 + 52 * (1 - spark))
			var tint: Color = Color(page.GOLD, spark)
			SchoolActivity.badge(page, Vector2(150, 62) + ray, 2 + 5 * spark, tint)


static func _oval(
	page: SpellPage, at: Vector2, extent: Vector2, tint: Color, angle: float = 0
) -> void:
	page.draw_colored_polygon(SchoolActivity.oval(at, extent, angle), tint)


static func _ground(page: SpellPage, level: float) -> void:
	page.frame(Rect2(1, level, 298, 129 - level), Color("2c3a5c"), Color.TRANSPARENT, 11)
	page.draw_line(Vector2(6, level), Vector2(294, level), Color("8fb0d866"), 1.4, true)


## A side view that looks to the right. The feet are at the given point.
static func beast(
	page: SpellPage, id: String, at: Vector2, size: float, stride: float, flip: bool = false
) -> void:
	var way: float = -1.0 if flip else 1.0
	var coat: Color = COATS[id]
	var dark: Color = coat.darkened(0.28)
	var long: bool = id != "mouse"
	var hip: Vector2 = at + Vector2(-9 * way, -9) * size
	var tail: PackedVector2Array = []
	for i: int in range(9):
		var t: float = i / 8.0
		var bend: float = sin(t * 3.0 + stride * 0.4) * 4
		tail.append(hip + Vector2(-(4 + 15 * t) * way, -9 * t - bend) * size)
	page.draw_polyline(tail, dark if long else Color("e8a9b4"), (3.4 if long else 1.6) * size, true)
	if id == "fox":
		_oval(page, tail[6], Vector2(8, 4.6) * size, coat, -0.6 * way)
		_oval(page, tail[8], Vector2(3.6, 2.8) * size, Color("fff3e2"), -0.6 * way)
	for i: int in range(4 if long else 2):
		var x: float = -8.0 + i * 5.4 if long else -5.0 + i * 9.0
		var lift: float = sin(stride + i * PI * 0.8) * 3.4
		var from: Vector2 = at + Vector2(x * way, -7) * size
		page.draw_line(from, at + Vector2((x + lift) * way, 0) * size, dark, 2.6 * size, true)
	_oval(page, at + Vector2(0, -10) * size, Vector2(12.5, 6.6 if long else 7.4) * size, coat)
	var head: Vector2 = at + Vector2(13 * way, -16 if long else -11) * size
	for side: int in [-1, 1]:
		var ear: Vector2 = head + Vector2(side * 3.6 - way, -5) * size
		if id == "mouse":
			_oval(page, ear, Vector2(4, 4) * size, dark)
		elif id == "dog":
			_oval(page, ear + Vector2(0, 3) * size, Vector2(2.2, 5) * size, dark, 0.2 * side)
		else:
			page.draw_colored_polygon(
				PackedVector2Array(
					[
						ear + Vector2(-2.7, 3) * size,
						ear + Vector2(0.4 * side, -5) * size,
						ear + Vector2(2.7, 3) * size
					]
				),
				dark
			)
	_oval(page, head, Vector2(6.6, 5.8) * size, coat)
	var muzzle: Vector2 = Vector2(6.4 if id in ["dog", "fox"] else 4.6, 1.7)
	var pale: Color = Color("fff3e2") if id == "fox" else coat.lightened(0.24)
	_oval(page, head + Vector2(muzzle.x * way, muzzle.y) * size, Vector2(3.8, 2.6) * size, pale)
	page.draw_circle(head + Vector2((muzzle.x + 3) * way, 1) * size, 1.3 * size, Color("2a1a28"))
	page.draw_circle(head + Vector2(1.8 * way, -1.2) * size, 1.2 * size, Color("20142a"))


static func _swim(page: SpellPage, task: SpellTask, age: float) -> void:
	page.frame(Rect2(1, 1, 298, 128), Color("123a59"), Color.TRANSPARENT, 11)
	var turquoise: Color = Color("55e4d7")
	for lane: int in range(3):
		var y: float = 30 + 35 * lane
		var active: bool = lane == task.pearl
		var glow: Color = Color("ffe7a76b") if active else Color("84e5ef35")
		for i: int in range(14):
			var x: float = 10 + i * 19 + fposmod(-age * 26, 19)
			page.draw_line(Vector2(x, y), Vector2(x + 8, y), glow, 1.8, true)
		if active:
			var pearl: Vector2 = Vector2(90 + task.approach * 185, y)
			_oval(page, pearl, Vector2.ONE * (16 + sin(age * 5)), Color("ffcb4245"))
			page.draw_circle(pearl, 10, page.GOLD)
			page.draw_circle(pearl, 7.8, Color("fff3dc"))
			page.draw_circle(pearl + Vector2(-2, -3), 3, Color.WHITE)
	for i: int in range(12):
		var at: Vector2 = Vector2(12 + i * 25, 117 - fposmod(age * 14 + i * 31, 108))
		page.draw_arc(at, 2.4 + (i % 3), 0, TAU, 15, Color("c3fbff63"), 1.1, true)
	var fish: Vector2 = Vector2(69, 30 + 35 * task.swim_depth)
	var fin: Vector2 = fish + Vector2(-18, 2.3 * sin(age * 9))
	for side: int in [-1, 1]:
		var tip: Vector2 = fin + Vector2(-11, 12 * side)
		page.draw_colored_polygon(
			PackedVector2Array([fin + Vector2.RIGHT * 4, tip, fin + Vector2.LEFT * 7]),
			page.GOLD
		)
	_oval(page, fish, Vector2(20, 12), turquoise)
	_oval(page, fish + Vector2(-4, 4), Vector2(9, 4), Color("237ea6"), -0.5)
	page.draw_circle(fish + Vector2(11, -2), 3.6, NIGHT)
	page.draw_circle(fish + Vector2(12, -3), 1.4, Color.WHITE)
	SchoolActivity.badge(page, fish + Vector2(2, 0), 4, page.GOLD)


static func _bush(page: SpellPage, at: Vector2, tint: Color) -> void:
	for i: int in range(4):
		var side: float = i - 1.5
		_oval(page, at + Vector2(side * 11, -9 - 5 * (1 - absf(side) / 1.5)), Vector2(13, 12), tint)


static func _sneak(page: SpellPage, task: SpellTask, age: float) -> void:
	_ground(page, 104)
	_oval(page, Vector2(276, 104), Vector2(15, 17), Color("0d1228"))
	page.draw_arc(Vector2(276, 104), 16, PI, TAU, 20, page.GOLD, 1.6, true)
	page.draw_line(Vector2(104, 50), Vector2(196, 50), Color("8a6248"), 5, true)
	var owl: Vector2 = Vector2(150, 34)
	var stirring: bool = task.owl == SpellTask.Owl.STIRS
	var awake: bool = task.owl == SpellTask.Owl.AWAKE
	if awake:
		page.draw_colored_polygon(
			PackedVector2Array([owl, Vector2(286, 104), Vector2(16, 104)]), Color("ffd66a2e")
		)
	var lift: float = 4.0 if stirring or awake else 0.0
	for side: int in [-1, 1]:
		page.draw_colored_polygon(
			PackedVector2Array(
				[
					owl + Vector2(side * 14, -5),
					owl + Vector2(side * (13 + lift), -15 - lift),
					owl + Vector2(side * 5, -11)
				]
			),
			Color("a77e5b")
		)
	_oval(page, owl, Vector2(16, 16), Color("a77e5b"))
	_oval(page, owl + Vector2(0, 5), Vector2(10, 10), Color("dcbf95"))
	for side: int in [-1, 1]:
		var eye: Vector2 = owl + Vector2(side * 6, -3)
		if awake:
			page.draw_circle(eye, 5, Color("ffdc6e"))
			page.draw_circle(eye, 2.2, Color("20142a"))
		else:
			page.draw_arc(eye, 4, 0.2, PI - 0.2, 10, Color("3b2536"), 1.5, true)
	page.draw_line(owl + Vector2(0, 1), owl + Vector2(0, 5), page.GOLD, 2.6, true)
	var signal_text: String = "z z z"
	if stirring:
		signal_text = "!"
	elif awake:
		signal_text = "Замри"
	page.words(
		Rect2(172, 14, 60, 18), signal_text, 15, page.GOLD if stirring or awake else page.PAPER
	)
	var x: float = lerpf(24, 268, task.position)
	beast(page, "mouse", Vector2(x, 112), 1.05, age * 16 if task.held else 0.0)


static func _leap(page: SpellPage, task: SpellTask, age: float) -> void:
	for i: int in range(3):
		var y: float = 104 - i * 28
		page.frame(Rect2(20 + i * 62, y, 74, 8), Color("8c93b8"), Color("d9def5"), 3)
	var hop: float = absf(sin(age * 2.2)) * 1.5
	beast(page, "cat", Vector2(58, 104 - hop), 1.25, 0)
	SchoolActivity.badge(page, Vector2(206, 34), 7 + sin(age * 3), page.GOLD)
	var bar: Rect2 = Rect2(236, 12, 18, 106)
	page.frame(bar, Color("0d1228"), page.EDGE, 8)
	var width: float = task.band_width()
	var top: float = bar.end.y - (task.band + width * 0.5) * bar.size.y
	page.frame(Rect2(bar.position.x, top, 18, width * bar.size.y), page.GOLD, page.PAPER, 6)
	var needle: Vector2 = Vector2(245, bar.end.y - task.needle * bar.size.y)
	var inside: bool = absf(task.needle - task.band) <= width * 0.5
	page.draw_circle(needle, 9, Color("ffffff44"))
	page.draw_circle(needle, 5.5, page.MINT if inside else page.PAPER)


static func _track(page: SpellPage, task: SpellTask, age: float) -> void:
	var cell: Vector2 = Vector2(44, 36)
	var origin: Vector2 = Vector2(14, 11)
	for y: int in range(SpellTask.FIELD.y):
		for x: int in range(SpellTask.FIELD.x):
			var rect: Rect2 = Rect2(origin + Vector2(x, y) * cell, cell - Vector2.ONE * 3)
			page.frame(rect, Color("2d4a55") if (x + y) % 2 == 0 else Color("284152"), LEAF, 5)
	var heat: float = task.warmth()
	var paws: Vector2 = origin + (Vector2(task.paws) + Vector2(0.45, 0.86)) * cell
	page.draw_circle(paws + Vector2(0, -12), 15 + 3 * sin(age * 5), Color(page.GOLD, 0.34 * heat))
	beast(page, "dog", paws, 0.98, 0)
	page.words(Rect2(238, 10, 54, 16), "Запах", 12, page.PAPER)
	for i: int in range(6):
		var lit: bool = heat * 6 > i
		var tint: Color = Color("6fb8ff").lerp(Color("ff7a45"), i / 5.0)
		page.frame(
			Rect2(247, 92 - i * 12, 36, 9), tint if lit else Color("0d1228"), Color(tint, 0.6), 4
		)
	page.words(Rect2(238, 106, 54, 16), "След %d" % task.patience, 12, page.GOLD)


static func _soar(page: SpellPage, task: SpellTask, age: float) -> void:
	for i: int in range(3):
		var drift: float = 28 + pingpong(i * 97 + age * (9 + i * 4), 244)
		_oval(page, Vector2(drift, 34 + i * 34), Vector2(26, 7), Color("ffffff1c"))
	var ring: Vector2 = Vector2(lerpf(72, 288, task.approach), 114 - task.ring * 98)
	var high: float = SpellTask.RING * 98
	var hoop: PackedVector2Array = SchoolActivity.oval(ring, Vector2(8, high + 3))
	page.draw_polyline(hoop, page.GOLD, 3, true)
	page.draw_dashed_line(Vector2(92, ring.y), Vector2(ring.x - 10, ring.y), Color("ffd28b55"), 1, 5)
	var at: Vector2 = Vector2(72, 114 - task.altitude * 98)
	var flap: float = sin(age * (13 if task.held else 3)) * (11 if task.held else 4)
	var tilt: float = -task.climb * 0.5
	var feather: Color = Color("a9764f")
	for side: int in [-1, 1]:
		var tip: Vector2 = at + Vector2(-8 + side * 3, side * 5 - flap - 6).rotated(tilt)
		page.draw_colored_polygon(
			PackedVector2Array(
				[
					at + Vector2(9, 0).rotated(tilt),
					tip + Vector2(-6 + side * 5, -12),
					at + Vector2(-9, 0).rotated(tilt)
				]
			),
			feather.darkened(0.12 * (1 - side))
		)
	_oval(page, at, Vector2(14, 5), feather, tilt)
	var head: Vector2 = at + Vector2(14, -2).rotated(tilt)
	page.draw_circle(head, 5, Color("fff3e2"))
	page.draw_line(head + Vector2(3, 0), head + Vector2(8, 2), Color("ffb347"), 3, true)
	page.draw_circle(head + Vector2(1.5, -1), 1, Color("20142a"))


static func _dodge(page: SpellPage, task: SpellTask, age: float) -> void:
	_ground(page, 100)
	var flash: float = 1 - task.approach
	for i: int in range(3):
		var x: float = 56 + i * 94
		var lit: bool = i != task.danger
		if lit:
			var beam: Color = Color(1, 0.84, 0.42, 0.1 + 0.42 * flash * flash)
			page.draw_colored_polygon(
				PackedVector2Array(
					[Vector2(x - 4, 14), Vector2(x + 4, 14), Vector2(x + 33, 112), Vector2(x - 33, 112)]
				),
				beam
			)
		page.draw_line(Vector2(x, 1), Vector2(x, 10), Color("8a6248"), 2)
		page.draw_circle(Vector2(x, 13), 6, page.GOLD if lit else Color("4a4d6d"))
		_bush(page, Vector2(x, 112), LEAF if lit else LEAF.darkened(0.45))
	var place: Vector2 = Vector2(56 + task.lane * 94, 111)
	beast(page, "fox", place, 1.1, sin(age * 3) * 0.4)
	page.frame(Rect2(90, 121, 120, 4), Color("0d1228"), Color.TRANSPARENT, 2)
	page.frame(Rect2(90, 121, 120 * maxf(0, task.approach), 4), page.GOLD, Color.TRANSPARENT, 2)


static func _ward(page: SpellPage, task: SpellTask, age: float) -> void:
	var hero: Vector2 = Vector2(150, 90)
	var ways: Array[Vector2] = [Vector2(-1, 0), Vector2(0, -0.62), Vector2(1, 0)]
	var reach: float = 24 + 90 * SpellTask.REACH
	page.draw_polyline(
		SchoolActivity.oval(hero, Vector2(reach, reach * 0.72)), Color("bfb2ff66"), 1.4, true
	)
	page.draw_colored_polygon(
		PackedVector2Array(
			[hero + Vector2(0, -14), hero + Vector2(12, 24), hero + Vector2(-12, 24)]
		),
		Color("6a4fb0")
	)
	page.draw_circle(hero + Vector2(0, -14), 7.5, Color("ffdcc0"))
	page.draw_colored_polygon(
		PackedVector2Array(
			[hero + Vector2(-12, -17), hero + Vector2(3, -38), hero + Vector2(12, -17)]
		),
		Color("4a3690")
	)
	if task.guard > 0:
		var angle: float = ways[task.lane].angle()
		var glow: float = task.guard / SpellTask.SHIELD
		for i: int in range(3):
			page.draw_arc(
				hero, 28 + i * 3, angle - 0.8, angle + 0.8, 18, Color(page.MINT, glow - i * 0.24), 3, true
			)
	var foe: Vector2 = hero + ways[task.danger] * (24 + 90 * task.approach)
	if task.friendly:
		page.draw_circle(foe, 12 + 2 * sin(age * 7), Color(page.GOLD, 0.25))
		SchoolActivity.badge(page, foe, 9, page.GOLD, 5)
		return
	for i: int in range(5):
		var trail: Vector2 = ways[task.danger] * (i * 5)
		var sway: Vector2 = Vector2(0, sin(age * 6 + i) * 3)
		page.draw_circle(foe + trail + sway, 11 - i * 1.7, Color(SHADE, 0.9 - i * 0.16))
	for side: int in [-1, 1]:
		page.draw_circle(foe + Vector2(side * 4, -1), 2, Color("ffe9ff"))


static func _scry(page: SpellPage, task: SpellTask, age: float) -> void:
	_ground(page, 104)
	var pair: Vector2i = Vector2i(-1, -1)
	if task.time >= SpellTask.SHOW and not task.swaps.is_empty() and task.guess < 0:
		pair = task.swaps[0]
	var move: float = School.smooth(0, 1, task.swap)
	for i: int in range(3):
		var x: float = 60 + i * 90
		var y: float = 74
		if i == pair.x or i == pair.y:
			var other: int = pair.y if i == pair.x else pair.x
			x = lerpf(x, 60 + other * 90, move)
			y += sin(PI * move) * (17 if i == pair.x else -24)
		_globe(page, task, i, Vector2(x, y), age)


static func _globe(page: SpellPage, task: SpellTask, place: int, at: Vector2, age: float) -> void:
	page.draw_colored_polygon(
		PackedVector2Array(
			[at + Vector2(-11, 18), at + Vector2(11, 18), at + Vector2(16, 30), at + Vector2(-16, 30)]
		),
		Color("8a6248")
	)
	page.draw_circle(at, 23, Color("35568a"))
	for i: int in range(3):
		var angle: float = age * 0.7 + i * 2.1
		_oval(page, at + Vector2(cos(angle), sin(angle)) * 7, Vector2(13, 7), Color("b8dcff2e"), angle)
	page.draw_arc(at, 23, 0, TAU, 40, Color("cbe9ff"), 1.6, true)
	page.draw_arc(at, 17, PI * 1.08, PI * 1.42, 10, Color("ffffffb0"), 2.4, true)
	var revealed: bool = task.guess >= 0 or task.time < SpellTask.SHOW or task.won
	if revealed and task.globes[place] == task.star:
		SchoolActivity.badge(page, at, 14 + 1.5 * sin(age * 5), page.GOLD, 5)
	elif task.answering():
		page.words(Rect2(at - Vector2(12, 12), Vector2(24, 24)), "?", 20, page.PAPER, page.DISPLAY)


static func _brew(page: SpellPage, task: SpellTask, age: float) -> void:
	_ground(page, 112)
	var tint: Color = STEAMS[task.steam]
	for i: int in range(6):
		var rise: float = fposmod(age * 0.42 + i * 0.17, 1.0)
		var sway: float = sin(age * 1.6 + i * 1.9) * 12
		var puff: Vector2 = Vector2(78 + sway, 62 - rise * 48)
		page.draw_circle(puff, 7 + rise * 9, Color(tint, 0.6 * (1 - rise)))
	_oval(page, Vector2(78, 90), Vector2(41, 26), Color("30344f"))
	_oval(page, Vector2(78, 69), Vector2(38, 9), Color("596086"))
	_oval(page, Vector2(78, 69), Vector2(33, 6.5), tint)
	for i: int in range(3):
		var flame: float = 6 + 3 * sin(age * 9 + i * 2)
		_oval(page, Vector2(58 + i * 20, 121 - flame * 0.4), Vector2(4, flame), Color("ff9b45"))
	page.frame(Rect2(38, 125, 80, 3), Color("0d1228"), Color.TRANSPARENT, 1)
	page.frame(Rect2(38, 125, 80 * task.approach, 3), page.GOLD, Color.TRANSPARENT, 1)
	page.frame(Rect2(150, 9, 140, 112), Color("f4e2bd"), Color("b98a55"), 7)
	page.words(Rect2(154, 12, 132, 18), "Рецепт", 15, page.DARK, page.DISPLAY)
	var labels: Array[String] = task.labels()
	for i: int in range(4):
		var y: float = 43 + i * 21
		page.draw_circle(Vector2(170, y), 7.5, STEAMS[i])
		page.draw_arc(Vector2(170, y), 7.5, 0, TAU, 20, page.DARK, 1, true)
		page.words(
			Rect2(188, y - 9, 98, 18),
			labels[task.recipe[i]],
			14,
			page.DARK,
			page.BOLD,
			HORIZONTAL_ALIGNMENT_LEFT
		)
