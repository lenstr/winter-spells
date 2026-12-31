extends RefCounted

## Each illustration has its own local coordinates, so the same biscuit
## can appear on the order ticket, on the counter and inside the oven.
const CREAM := Color("fff3cc")
const CHERRY := Color("ed4165")
const ICING: Array[Color] = [Color("ffd13a"), Color("aa5425"), CHERRY]
const HOUSES: Dictionary[String, String] = {
	"wing": "wing", "forest": "grove", "stars": "star", "shell": "tide"
}
static var _cutters: Array[PackedVector2Array] = []


static func _cut_shapes() -> void:
	var moon: PackedVector2Array = []
	var heart: PackedVector2Array = []
	var edge: float = acos(0.28)
	for i: int in range(40):
		var t: float = i / 40.0
		var angle: float = lerpf(edge, TAU - edge, i / 39.0)
		moon.append(Vector2(8, 0) + Vector2.from_angle(angle) * 30)
		var a: float = t * TAU
		var x: float = 16 * pow(sin(a), 3)
		var y: float = 5 * cos(2 * a) + 2 * cos(3 * a) + cos(4 * a) - 13 * cos(a)
		heart.append(Vector2(x, y - 2) * 1.85)
	var tip: Vector2 = moon[-1]
	for i: int in range(1, 20):
		var angle: float = PI * i / 20
		moon.append(Vector2(tip.x - 24 * sin(angle), tip.y * cos(angle)))
	_cutters = [moon, SchoolActivity.star(5, Vector2.ZERO, 32, 0.59), heart]


static func _cookie(page: SpellPage, shape: int, filling: int, heat: float) -> void:
	if _cutters.is_empty():
		_cut_shapes()
	var dough: PackedVector2Array = _cutters[shape]
	var crust := Color("a24824").lerp(Color("652336"), heat)
	var top := Color("ffd989").lerp(Color("cd6d23"), heat)
	var anchor := Vector2(-13, 0) if shape == 0 else Vector2.ZERO
	var inset := Transform2D(0, Vector2.ONE * 0.78, 0, anchor * 0.22)
	var glaze: PackedVector2Array = inset * dough
	page.draw_colored_polygon(Transform2D(0, Vector2(0, 4)) * dough, crust)
	page.draw_colored_polygon(dough, top)
	dough = dough.duplicate()
	dough.append(dough[0])
	page.draw_polyline(dough, Color("fdb45b"), 2, true)
	if filling >= 0:
		page.draw_colored_polygon(glaze, ICING[filling])
	glaze.append(glaze[0])
	page.draw_polyline(glaze, CREAM, 2.4, true)
	if shape == 0:
		SchoolActivity.badge(page, Vector2(15, -7), 12, CREAM, 5)
		SchoolActivity.badge(page, Vector2(20, 7), 4, Color("ffcd69"))
	SchoolActivity.badge(page, anchor - Vector2(3, 5), 6, Color.WHITE)
	page.draw_circle(anchor + Vector2(3, 4), 2.3, CREAM, true, -1, true)


static func _honey(page: SpellPage) -> void:
	page.frame(Rect2(-23, -15, 46, 43), Color("fa9b21"), Color("fff1bf"), 15, 2)
	page.frame(Rect2(-19, -6, 38, 29), Color("bc521b"), Color("ffdc61"), 11)
	page.draw_colored_polygon(SchoolActivity.star(6, Vector2(0, 8), 11, 0.86), Color("ffcd40"))
	page.icon("honey", Vector2(0, 8), 15, Color("873c24"))
	page.frame(Rect2(-17, -28, 34, 12), Color("a66549"), Color("ffc984"), 3)
	page.frame(Rect2(-21, -22, 42, 12), Color("ffcc2e"), CREAM, 5)
	page.frame(Rect2(10, -15, 7, 16), Color("ffcc2e"), Color.TRANSPARENT, 4)
	page.draw_line(Vector2(-14, -18), Vector2(-2, -18), CREAM, 2.2, true)


static func _spice(page: SpellPage) -> void:
	for offset: Vector2 in [Vector2(12, -9), Vector2(9, 9), Vector2(0, -3)]:
		var low: Vector2 = offset + Vector2(-23, 18)
		var high: Vector2 = offset + Vector2(14, -17)
		page.draw_line(low, high, Color("6b2b25"), 16, true)
		page.draw_line(low, high, Color("ce6b39"), 13, true)
		page.draw_line(low - Vector2(2, 2), high - Vector2(2, 2), Color("fba75d"), 4, true)
		for end: Vector2 in [high, low]:
			page.draw_circle(end, 7.6, Color("ffb270"), true, -1, true)
			page.draw_circle(end, 5.3, Color("803729"), true, -1, true)
			page.draw_arc(end, 2.5, 0.7, 5.5, 12, Color("ffb270"), 1.6, true)
	page.draw_line(Vector2(-12, -13), Vector2(14, 15), Color("ea3258"), 7, true)
	page.draw_line(Vector2(-12, -13), Vector2(14, 15), Color("ff9a79"), 2, true)


static func _cherries(page: SpellPage) -> void:
	page.draw_polyline(
		[Vector2(-13, 9), Vector2(3, -11), Vector2(9, -28), Vector2(15, 12)],
		Color("d6ce6b"), 3.4, true
	)
	page.draw_colored_polygon(
		SchoolActivity.oval(Vector2(-5, -23), Vector2(14, 6), 0.08), Color("87de77")
	)
	for fruit: Vector2 in [Vector2(-13, 9), Vector2(13, 15)]:
		page.draw_circle(fruit, 15, Color("941636"), true, -1, true)
		page.draw_circle(fruit - Vector2(1, 3), 13, CHERRY, true, -1, true)
		page.draw_arc(fruit - Vector2(1, 3), 8, 3.3, 4.5, 10, Color("ffddd0"), 3.3, true)


static func treat(
	page: SpellPage, at: Vector2, width: float, item: int, filling: int = -1, heat: float = 0
) -> void:
	page.draw_set_transform(at, 0, Vector2.ONE * (width / 68))
	match item:
		3:
			_honey(page)
		4:
			_spice(page)
		5:
			_cherries(page)
		_:
			_cookie(page, item, filling, heat)
	page.draw_set_transform(Vector2.ZERO)


static func oven(
	page: SpellPage, rect: Rect2, order: Vector2i, heat: float, age: float
) -> void:
	var size: float = minf(rect.size.x * 0.42, rect.size.y)
	var centre: Vector2 = rect.get_center()
	var body := Rect2(centre - Vector2(1.13, 0.5) * size, Vector2(2.26, 1) * size)
	page.frame(body, Color("5b2b35"), Color("ffa051"), size * 0.38, 2)
	page.frame(body.grow(-size * 0.07), Color("351728"), Color("ba5c38"), size * 0.34, 2)
	for i: int in range(13):
		var phase: float = age * 4 + i * 2.36
		var foot: Vector2 = centre + Vector2((i - 6) * 0.15, 0.24) * size
		var flame: float = size * (0.18 + 0.06 * sin(phase))
		for scale: float in [1.0, 0.64]:
			var shade := Color("f34d21") if scale == 1 else Color("ffc64b")
			var mid: Vector2 = foot - Vector2(0, flame * scale)
			var tilt: float = 0.19 * cos(phase)
			var plume := SchoolActivity.oval(mid, Vector2(size * 0.1, flame) * scale, tilt)
			page.draw_colored_polygon(plume, shade)
		var y: float = fposmod(age * 0.45 + i * 1.3, 0.48)
		if i % 2:
			SchoolActivity.badge(page, foot + Vector2.UP * (size * y), size * 0.028, CREAM)
	var tray := Rect2(centre + Vector2(-0.88, 0.25) * size, Vector2(1.76, 0.09) * size)
	page.frame(tray, Color("693a44"), Color("ffbf64"), 5)
	for side: int in [-1, 0, 1]:
		var place: Vector2 = centre + Vector2(side * 0.55, -0.02) * size
		treat(page, place, size * 0.57, order.x, order.y, heat)


static func letter(page: SpellPage, rect: Rect2, motif: String, paired: bool) -> void:
	var size: float = rect.size.x
	var at: Vector2 = rect.get_center()
	var paper := Color("fff0c1") if motif else Color("e6c19a")
	var border := Color("89f2cb") if paired else Color("b16c51")
	page.frame(rect, paper, border, size * 0.08, 2, 3)
	page.frame(rect.grow(-size * 0.055), Color.TRANSPARENT, Color("af6c467c"), size * 0.05)
	if motif:
		for side: int in [-1, 1]:
			var corner: Vector2 = at + Vector2(side * size * 0.36, rect.size.y * 0.37)
			SchoolActivity.badge(page, corner, size * 0.052, Color("d98c34"))
		page.icon(HOUSES[motif], at, minf(size * 0.72, rect.size.y * 0.62), Color.WHITE, true)
		if paired:
			var seal := Vector2(rect.end.x - size * 0.11, rect.position.y + size * 0.11)
			page.draw_circle(seal, size * 0.13, Color("177863"), true, -1, true)
			page.icon("done", seal, size * 0.18, Color.WHITE)
		return
	var edge: Rect2 = rect.grow(-size * 0.05)
	var peak: Vector2 = at + Vector2.DOWN * rect.size.y * 0.07
	for side: int in [-1, 1]:
		var offset := Vector2.RIGHT * side * edge.size.x * 0.5
		page.draw_line(peak, at + offset + Vector2.DOWN * edge.size.y * 0.4, Color("ab6750"), 1.7, true)
		page.draw_line(peak, at + offset + Vector2.UP * edge.size.y * 0.36, Color("ab6750"), 2.5, true)
		page.draw_line(peak, at + offset + Vector2.UP * edge.size.y * 0.38, CREAM, 1.6, true)
		var tail: Vector2 = peak + Vector2(side * 0.1, 0.3) * size
		page.draw_line(peak, tail, Color("a52b49"), size * 0.105, true)
	page.draw_circle(peak, size * 0.18, Color("951936"), true, -1, true)
	page.draw_circle(peak, size * 0.14, CHERRY, true, -1, true)
	page.icon("spark", peak, size * 0.24, CREAM)


static func crystal(
	page: SpellPage, at: Vector2, radius: float, twigs: int, warm: bool, age: float
) -> void:
	var ink := Color("71e4ff") if not warm else Color("ffc56d")
	var rim := Color("5088b2") if not warm else Color("a47560")
	var glass := Color("183a60") if not warm else Color("472e51")
	var pulse: float = sin(age * 2.8)
	page.draw_circle(at, radius * 1.1, glass, true, -1, true)
	page.draw_arc(at, radius * 1.1, 0, TAU, 70, rim, 1.4, true)
	page.draw_arc(at, radius * 1.06, 0, TAU, 70, Color(ink, 0.4), 1, true)
	for i: int in range(6):
		var ray := Vector2.DOWN.rotated(i * PI / 3)
		var side := ray.orthogonal()
		var end: Vector2 = at + ray * radius * 0.94
		var point: Vector2 = at + ray.rotated(PI / 6) * radius
		SchoolActivity.badge(page, point, 3.6 + sin(age * 3 + i), ink)
		page.draw_line(at, end, Color(ink, 0.25), radius * 0.067, true)
		page.draw_line(at, end, ink, maxf(1.7, radius * 0.024), true)
		SchoolActivity.badge(page, end, radius * 0.085, CREAM)
		for k: int in range(5):
			var base: Vector2 = at + ray * radius * (0.25 + 0.137 * k)
			if (twigs & (1 << k)) == 0:
				page.draw_circle(base, maxf(1.8, radius * 0.022), rim, true, -1, true)
				continue
			for turn: int in [-1, 1]:
				var tip: Vector2 = base + (ray * 0.092 + side * turn * 0.144) * radius
				page.draw_line(base, tip, ink, maxf(2, radius * 0.034), true)
				page.draw_circle(tip, maxf(2, radius * 0.025), CREAM, true, -1, true)
	page.draw_colored_polygon(SchoolActivity.star(6, at, radius * 0.2, 0.64), ink)
	page.draw_circle(at, radius * 0.085, glass, true, -1, true)
	SchoolActivity.badge(page, at, radius * 0.09 + pulse, Color.WHITE)


static func glasshouse(page: SpellPage, scene: Rect2, age: float) -> void:
	var top := Color("24234f")
	var base := Color("b76c87")
	page.draw_polygon(
		[scene.position, Vector2(scene.end.x, scene.position.y), scene.end,
			Vector2(scene.position.x, scene.end.y)],
		[top, top, base, base]
	)
	for i: int in range(17):
		var step: float = (i + 1) / 18.0
		var pos: Vector2 = scene.position + scene.size * Vector2(step, 0.07 + (i * 13 % 47) * 0.01)
		SchoolActivity.badge(page, pos, 2.6 + sin(age * 2 + i), Color("ffedcb91"))
	for i: int in range(17):
		var floor: Vector2 = scene.position + Vector2(scene.size.x * (i + 0.5) / 17, scene.size.y)
		var rise: float = scene.size.y * (0.14 + 0.07 * sin(i * 5.8))
		var roof := floor - Vector2(0, rise)
		var width: float = scene.size.x / 34
		var tint := Color("392656") if i % 2 else Color("4c315f")
		page.draw_rect(Rect2(roof - Vector2(width, 0), Vector2(width * 2 + 0.5, rise)), tint)
		page.draw_colored_polygon(
			[roof - Vector2(width, 0), roof - Vector2(0, rise * 0.56), roof + Vector2(width, 0)],
			tint
		)
		for side: int in [-1, 1]:
			var window: Vector2 = roof + Vector2(width * 0.39 * side, 4)
			page.draw_line(window, window + Vector2.DOWN * 5, Color("fdb56a9e"), 2, true)
	page.draw_rect(scene, Color("e9be8e99"), false, 1)


static func mirror(page: SpellPage, at: Vector2, span: float, rise: bool, focus: bool) -> void:
	var radius: float = span * 0.42
	var brass := Color("f4ad60")
	page.draw_circle(at, radius, Color("25203d"), true, -1, true)
	page.draw_arc(at, radius, 0, TAU, 60, page.GOLD if focus else brass, 2.6, true)
	if focus:
		page.draw_arc(at, radius * 1.12, 0, TAU, 60, CREAM, 1.6, true)
	var angle: float = -PI / 4 if rise else PI / 4
	var edge := Vector2.from_angle(angle) * radius * 0.88
	page.draw_line(at - edge, at + edge, Color("588acf"), span * 0.145, true)
	page.draw_line(at - edge, at + edge, Color("9cf3ff"), span * 0.092, true)
	page.draw_line(at - edge, at + edge, Color.WHITE, span * 0.046, true)
	for side: int in [-1, 1]:
		var pin: Vector2 = at + edge * side
		page.draw_circle(pin, radius * 0.17, brass, true, -1, true)
		page.draw_circle(pin, radius * 0.09, CREAM, true, -1, true)
		var arc: float = angle + PI * 0.5 * side
		page.draw_arc(at, radius * 0.66, arc - 0.44, arc + 0.44, 14, brass, 1.6, true)
		var aim := Vector2.from_angle(arc + 0.44)
		var point: Vector2 = at + aim * radius * 0.66
		var head: Vector2 = point + aim.orthogonal() * radius * 0.16
		page.draw_colored_polygon([head, point - aim * radius * 0.12, point + aim * radius * 0.12], CREAM)


static func sun(page: SpellPage, at: Vector2, span: float, age: float) -> void:
	var radius: float = span * 0.24
	for i: int in range(12):
		var direction := Vector2.from_angle(i * PI / 6 + age * 0.17)
		page.draw_line(at + direction * radius * 0.76, at + direction * radius, CREAM, 2, true)
	page.draw_circle(at, radius * 0.67, Color("fc8d34"), true, -1, true)
	page.draw_circle(at, radius * 0.54, Color("ffde6e"), true, -1, true)
	page.draw_circle(at, radius * 0.34, CREAM, true, -1, true)


static func beam(page: SpellPage, route: PackedVector2Array, span: float, age: float) -> void:
	page.draw_polyline(route, Color("ffac404c"), span * 0.15, true)
	page.draw_polyline(route, Color("ffb735"), span * 0.063, true)
	page.draw_polyline(route, Color("fffbb7"), span * 0.033, true)
	for i: int in range(1, route.size()):
		var end: Vector2 = route[i]
		var travel: float = route[i - 1].distance_to(end) / span
		var spark: Vector2 = route[i - 1].lerp(end, fposmod(age * 1.6, travel) / travel)
		SchoolActivity.badge(page, spark, span * 0.067, Color.WHITE)
		page.draw_circle(end, span * 0.05, CREAM, true, -1, true)
