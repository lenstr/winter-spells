extends RefCounted

## Each class has one printed backdrop. Only its actors and the marks
## made by the pupil move. Keep all coordinates in the same 300 × 108 book.
const SCENES: Array[String] = ["bloom", "rune", "stars", "wind"]
const SUN := Color("ffce56")
const INK := Color("392238")
const HONEY := Color("ff993e")

var _scene: Texture2D


func _init(index: int) -> void:
	_scene = load("res://game/academy/lesson_art_%s.svg" % SCENES[index]) as Texture2D


func backdrop(page: SpellPage, age: float) -> void:
	page.draw_texture_rect(_scene, Rect2(0, 0, 300, 108), false)
	page.frame(Rect2(1, 1, 298, 106), Color.TRANSPARENT, Color("f5cb888f"), 10)
	for i: int in range(14):
		var pulse: float = 1.0 + sin(1.7 * age + 2.1 * i)
		var point := Vector2(16 + i * 20.5, 14 + (i * 37) % 76)
		SchoolActivity.badge(page, point, 0.6 + pulse, Color(page.PAPER, 0.38 * pulse))


static func _oval(
	page: SpellPage, at: Vector2, width: float, height: float, tint: Color, angle: float = 0
) -> void:
	var shape: PackedVector2Array = SchoolActivity.oval(at, Vector2(width, height), angle)
	page.draw_colored_polygon(shape, tint)
	page.draw_polyline(shape, tint, 0.6, true)


static func seed(page: SpellPage, age: float) -> void:
	var origin := Vector2(150, 66)
	page.draw_circle(origin, 16 + sin(age * 3), Color("fff7a42b"))
	_oval(page, origin, 9.5, 6, Color("734237"), -0.5)
	_oval(page, origin + Vector2.UP, 9, 5, Color("ffcd76"), -0.5)
	_oval(page, origin + Vector2(-1, -2), 5, 1.5, Color("fff1b1"), -0.5)
	SchoolActivity.badge(page, origin + Vector2(9, -10), 4 + sin(age * 3), Color.WHITE)


static func leaf(page: SpellPage, root: Vector2, direction: int, growth: float) -> void:
	var toward := Vector2(1.0 * direction, -0.45) * growth
	var stem := Vector2(5 * direction, -3) * growth
	var tip: Vector2 = root + 31 * toward
	var centre: Vector2 = root + 15.5 * toward
	var angle: float = -0.45 * direction
	_oval(page, centre, 16 * growth, 7 * growth, Color("12463e"), angle)
	_oval(page, centre + Vector2.UP, 15 * growth, 6 * growth, Color("38b571"), angle)
	page.draw_line(root, tip, Color("e1f987"), 1.1, true)
	for i: int in range(3):
		var at: Vector2 = root.lerp(tip, 0.27 + i * 0.18)
		page.draw_line(at, at + stem + Vector2.UP * 4 * growth, Color("eff88b99"), 0.8, true)


static func blossom(page: SpellPage, centre: Vector2, size: float, day: int) -> void:
	var colors: Array[Color] = [Color("ff7856"), Color("a876ed"), Color("fa60a1")]
	var tint: Color = colors[day % colors.size()]
	page.draw_circle(centre, 23 * size, Color("fffcbb42"))
	for i: int in range(9):
		var angle: float = TAU * i / 9
		var petal: Vector2 = Vector2(0, -size).rotated(angle)
		_oval(page, centre + petal * 11, 6 * size, 10 * size, tint.darkened(0.52), angle)
		_oval(page, centre + petal * 11, 5.3 * size, 9.2 * size, page.PAPER, angle)
		_oval(page, centre + petal * 9, 4.7 * size, 9 * size, tint, angle)
		var vein: Vector2 = centre + petal * 15
		page.draw_line(centre, vein, Color("fff4db88"), 1.6 * size, true)
	page.draw_circle(centre, 8 * size, Color("903340"))
	page.draw_circle(centre, 6.7 * size, SUN)
	for i: int in range(7):
		var pollen: Vector2 = centre + 4 * size * Vector2.from_angle(0.8976 * i)
		page.draw_circle(pollen, size * 1.1, HONEY)
	SchoolActivity.badge(page, centre, size * 4, Color.WHITE)


static func bee(page: SpellPage, age: float) -> void:
	var at := Vector2(184 + sin(age * 2.4) * 9, 30 + cos(age * 4.8) * 6)
	var flap: float = 0.65 + 0.42 * sin(age * 31)
	_oval(page, at + Vector2(-1, -7), 3.8, 7, Color("ffffffcc"), -flap)
	_oval(page, at + Vector2(6, -6), 4, 8, Color("ffffffea"), flap)
	_oval(page, at, 10, 6.8, INK)
	_oval(page, at, 9, 6, SUN)
	for i: int in [0, 5]:
		page.draw_line(at + Vector2(i + 1, -5), at + Vector2(i, 5), INK, 2.6, true)
	page.draw_circle(at + Vector2(-7, -1), 5, INK)
	page.draw_circle(at + Vector2(-9, -2), 1.6, Color.WHITE)
	page.draw_circle(at + Vector2(-6, 1), 1, Color("ff9f91"))


static func candle(page: SpellPage, age: float) -> void:
	var flame := Vector2(28 + sin(age * 4) * 0.7, 9)
	page.draw_circle(flame, 8 + sin(age * 5), Color("ffe39136"), true, -1, true)
	_oval(page, flame, 3.5, 7, HONEY, sin(age * 4) * 0.15)
	_oval(page, flame + Vector2.DOWN, 2.3, 5, Color("fffcbb"))


static func wand(page: SpellPage, tip: Vector2, age: float) -> void:
	# Extend into the margin so the wand never covers the next stroke.
	var side: float = -1 if tip.x < 150 else 1
	var angle: float = 0.48 if tip.y < 38 else -0.48
	var axis := Vector2(side * cos(angle), sin(angle + sin(age * 2.3) * 0.05))
	var end: Vector2 = tip + axis * 46
	page.draw_line(tip, end, Color("110e30"), 5, true)
	page.draw_line(tip, end, Color("cf7752"), 3, true)
	page.draw_line(tip + Vector2.UP, end + Vector2.UP, Color("ffd092"), 1, true)
	page.draw_line(tip + axis * 28, end, Color("a66bf1"), 5.4, true)
	for length: int in [27, 31, 44]:
		page.draw_circle(tip + axis * length, 3.3, SUN, true, -1, true)
	page.draw_circle(end + axis * 3, 3.6, page.MINT, true, -1, true)
	page.draw_circle(tip, 10 + sin(age * 3), Color("ffbd3140"), true, -1, true)
	SchoolActivity.badge(page, tip, 9, SUN)
	page.draw_circle(tip, 4.1, Color("fff2ad"))


static func gem(page: SpellPage, at: Vector2, rays: int, lit: bool) -> void:
	var star: PackedVector2Array = SchoolActivity.star(rays, at, 23, 0.48)
	var light: Color = Color("fffac7") if lit else Color("cef6ff")
	var dark: Color = Color("ef8531") if lit else Color("8880db")
	if lit:
		page.draw_circle(at, 24, Color("ffd3842d"), true, -1, true)
	page.draw_colored_polygon(star, light)
	for index: int in range(rays):
		var a: Vector2 = star[index * 2]
		var b: Vector2 = star[index * 2 + 1]
		page.draw_colored_polygon(PackedVector2Array([at, a, b]), dark)
	star.append(star[0])
	page.draw_polyline(star, Color("fff9d1") if lit else Color("e8ecff"), 1, true)
	page.draw_circle(at, 9, Color("7d3920") if lit else Color("302659"), true, -1, true)


static func ring(page: SpellPage, at: Vector2, target: bool, passed: bool, age: float) -> void:
	var outline: PackedVector2Array = SchoolActivity.oval(at, Vector2(11, 15))
	var tint: Color = page.MINT if passed else Color("c6cff8")
	if target:
		tint = SUN
		var glow: float = 0.3 + sin(age * 4) * 0.1
		page.draw_polyline(outline, Color(tint, glow), 10, true)
		SchoolActivity.badge(page, at + Vector2(0, -16), 5 + sin(age * 4), Color("fff6b8"))
	page.draw_colored_polygon(outline, Color("292b5c77"))
	page.draw_polyline(outline, Color("452e55b3"), 5.0 if target else 3.5, true)
	page.draw_polyline(outline, tint, 3.8 if target else 1.6, true)
	if passed:
		var tick: PackedVector2Array = [at + Vector2(-5, 0), at + Vector2(-1, 4), at + Vector2(5, -4)]
		page.draw_polyline(tick, page.MINT, 2.3, true)
	elif target:
		SchoolActivity.badge(page, at, 5 + sin(age * 4), Color("fffacd"))


static func letter(page: SpellPage, at: Vector2, age: float) -> void:
	var flap: float = 0.6 + 0.37 * sin(age * 7.6)
	for side: int in [-1, 1]:
		for i: int in range(3):
			var angle: float = (flap - i * 0.12) * -side
			var root: Vector2 = at + Vector2(side * 9, i * 3.5 - 2)
			var centre: Vector2 = root + Vector2(side * (6 - i), 0).rotated(angle)
			_oval(page, centre, 8 - i, 3, Color("80629e"), angle)
			_oval(page, centre + Vector2.UP, 7 - i, 2.6, page.PAPER, angle)
	var body := Rect2(at - Vector2(12, 8.5), Vector2(24, 17))
	page.frame(body.grow(1), Color("fff3d4"), INK, 2, 1)
	for side: int in [-1, 1]:
		page.draw_line(body.get_center() + Vector2(side * 12, 8), at, Color("c47c4c"), 0.8, true)
	var flap_edge: PackedVector2Array = [body.position, at + Vector2.DOWN, body.position + Vector2(24, 0)]
	page.draw_polyline(flap_edge, Color("ae6954"), 1.2, true)
	page.draw_circle(at + Vector2.DOWN, 4.3, Color("992e4b"), true, -1, true)
	page.draw_circle(at, 3.7, Color("ef4962"), true, -1, true)
	SchoolActivity.badge(page, at, 3.2, Color("fff395"))
