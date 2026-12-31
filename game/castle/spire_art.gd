class_name SpireArt
extends RefCounted

const JADE: Color = Color("246377")
const ROOF: Color = Color("243259")
const HONEY: Color = Color("ffbf64")
const BANNER: Array[Color] = [
	Color("9770de"), Color("4eae83"), Color("5591ee"), Color("dd7295"), Color("5267ce"),
	Color("4cbcb8"), Color("c9603d"), Color("86cde1"), Color("9050c9"), Color("e19748")
]


static func tower(art: NorthArt, base: Vector3, height: float, width: float, roof: Color) -> void:
	var crown: Vector3 = base + Vector3.UP * height
	art._rod(base, crown, width * 0.96, width, art.STONE, 12)
	for i: int in range(1, 5):
		var ledge: Vector3 = base.lerp(crown, i / 4.0)
		art._rod(ledge - Vector3.UP * 0.6, ledge, width, width * 1.11, art.SLATE, 12)
		art._rod(ledge, ledge + Vector3.UP * 0.14, width * 1.11, width * 1.11, art.BRASS, 12)
		for j: int in range(8):
			var out: Vector3 = Vector3.BACK.rotated(Vector3.UP, j * TAU / 8.0)
			var window: Vector3 = ledge + out * width - Vector3.UP * 1.45
			var foot: Vector3 = window - Vector3.UP * minf(3.2, height * 0.14)
			art._rod(foot, window, width * 0.115, width * 0.095, HONEY, 5)
			art._rod(window, window + Vector3.UP * 0.57, width * 0.1, 0, art.IVORY, 5)
	var tip: Vector3 = crown + Vector3.UP * width * 3.63
	art._rod(crown, tip, width * 1.22, 0.055, roof, 12)
	for i: int in range(4):
		var mid: Vector3 = crown.lerp(tip, i * 0.22)
		var radius: float = width * (1.24 - i * 0.27)
		art._rod(mid, mid + Vector3.UP * 0.26, radius, radius * 0.98, art.BRASS, 12)
	art._rod(tip, tip + Vector3.UP * 3.3, 0.13, 0, art.GOLD)
	art._ball(tip, Vector3.ONE * 0.49, art.GOLD, 7, 4)
	art._face(tip + Vector3.UP, tip + Vector3.UP * 3, tip + Vector3(3.75, 2.45, 0), HONEY)


static func skyline(art: NorthArt) -> void:
	CrownArt.skyline(art)
	# Flying buttresses connect the high turrets above the old clock.
	for side: int in [-1, 1]:
		var inner := Vector3(9 * side, 15, -60)
		var outer := Vector3(24 * side, 8, -66)
		tower(art, inner, 35, 4.9, JADE)
		tower(art, outer, 31, 4.2, ROOF)
		tower(art, Vector3(17 * side, 19, -72), 40, 3.4, ROOF)
		art._arch(Vector3(side * 16.5, 15, -63), Vector3.RIGHT, 7.5, 8, 8)
		art._beam(Vector3(side * 16.5, 31, -63), Vector3(15, 1.1, 2.5), art.SLATE)
		art._beam(Vector3(side * 16.5, 31.7, -63), Vector3(15, 0.35, 2.6), art.BRASS)
	tower(art, Vector3(0, 22, -74), 47, 5.7, ROOF)
	for row: int in range(10):
		var at: Vector2 = SpirePlan.centre(row * 4)
		var y: float = SpirePlan.level(row * 4)
		art._beam(Vector3(0, y - 6, at.y), Vector3(72.5, 11.6, 16.2), art.SLATE)
		art._beam(Vector3(0, y + 8.5, at.y), Vector3(73, 0.42, 16.5), art.BRASS)
		for side: int in [-1, 1]:
			var foot := Vector3(40 * side, y - 10, at.y)
			tower(art, foot, 21 + row % 3 * 3, 3.8, ROOF if row % 2 else JADE)


static func passage(art: NorthArt) -> void:
	for side: int in [-1, 1]:
		var foot := Vector3(1.59 * side, 0, 0)
		art._rod(foot, foot + Vector3.UP * 3.33, 0.28, 0.16, art.SLATE)
		art._rod(foot + Vector3.UP * 3, foot + Vector3.UP * 4.5, 0.36, 0, art.GOLD)
	art._arch(Vector3.ZERO, Vector3.RIGHT, 1.46, 2.8, 1.35)
	art._ring(Vector3.UP * 2, Basis.IDENTITY, 1.2, 0.04, HONEY)
	for i: int in range(8):
		var ray: Vector3 = Vector3.UP.rotated(Vector3.BACK, i * TAU / 8.0)
		art._star(Vector3.UP * 2 + ray * 1.19, Basis.IDENTITY, 0.21, art.IVORY)
	art._star(Vector3.UP * 2, Basis.IDENTITY, 0.68, Color("98eeff"))


static func stair(art: NorthArt) -> void:
	var run: float = SpirePlan.RUN
	var rise: float = SpirePlan.RISE
	var tread: float = run / SpirePlan.STEPS
	var step: float = rise / SpirePlan.STEPS
	var bottom := Vector3(0, -rise, SpirePlan.DEPTH / 2 + run)
	for i: int in range(SpirePlan.STEPS):
		var centre: Vector3 = bottom + Vector3(0, i * step, -(i + 0.5) * tread)
		art._beam(centre, Vector3(3.69, step, tread), art.STONE)
		art._beam(centre + Vector3.UP * 0.013, Vector3(1.95, step, tread), JADE)
		art._beam(centre + Vector3(0, step / 2, tread / 2), Vector3(3.65, 0.048, 0.036), HONEY)
	for side: int in [-1, 1]:
		var start: Vector3 = bottom + Vector3(side * 1.84, 0, 0)
		var end: Vector3 = start + Vector3(0, rise, -run)
		art._beam(start + Vector3(0, rise, -run / 2), Vector3(0.13, 16, run), art.SLATE)
		for i: int in range(7):
			var foot: Vector3 = start.lerp(end, i / 6.0) - Vector3.RIGHT * side * 0.15
			art._rod(foot, foot + Vector3.UP * 5, 0.14, 0.1, art.BRASS)
			art._ball(foot + Vector3.UP * 2.7, Vector3(0.23, 0.51, 0.23), art.IVORY)
		var rail := Vector3(-side * 0.24, 1.1, 0)
		art._rod(start + rail, end + rail, 0.08, 0.08, HONEY)
		art._rod(start + Vector3.UP * 5.6, end + Vector3.UP * 5.6, 0.23, 0.23, art.BRASS)
		art._beam(end + Vector3(-side * 0.9, 6, run / 2), Vector3(1.9, 0.4, run), ROOF)


static func decor(art: NorthArt, id: int) -> void:
	var hue: Color = BANNER[SpirePlan.tier(id) - 1]
	var room: NorthPlan.Room = SpirePlan.hall(id)
	art.windows(room, hue)
	# Inlaid bookshelves and hanging banners make the turns visible from
	# both directions. Each open side faces the next landing.
	for wall: Rect2 in room.walls:
		if wall.size.y != 0.5:
			continue
		var point: Vector2 = wall.get_center()
		for side: int in [-1, 1]:
			var mid := Vector3(point.x, 0, point.y + side * 0.3)
			art._beam(mid + Vector3.UP * 3.8, Vector3(wall.size.x, 5, 0.09), hue.darkened(0.8))
			for j: int in range(5):
				var top: Vector3 = mid + Vector3(0, j + 1.4, side * 0.12)
				art._beam(top, Vector3(wall.size.x, 0.095, 0.31), art.BRASS)
				for k: int in range(21):
					var x: float = (k - 10) * wall.size.x / 22
					var h: float = 0.63 + 0.23 * sin(7 * k + id + j)
					var tint: Color = BANNER[(id + k + j * 7) % BANNER.size()]
					art._beam(top + Vector3(x, h / 2, 0), Vector3(wall.size.x / 24, h, 0.18), tint)
	for side: int in [-1, 1]:
		for end: int in [-1, 1]:
			var at := Vector3(7.5 * side, 0, 6.6 * end)
			art._rod(at, at + Vector3.UP * 6.5, 0.46, 0.29, hue.darkened(0.65))
			art._rod(at + Vector3.UP * 6, at + Vector3.UP * 7.5, 0.33, 1.12, art.GOLD)
			art._star(at + Vector3.UP * 3.5 + Vector3.FORWARD * end * 0.54, Basis.IDENTITY, 0.76, hue)


static func panorama(art: NorthArt) -> void:
	art._beam(Vector3.DOWN * 0.27, Vector3(72, 0.54, 12), art.SLATE)
	for side: int in [-1, 1]:
		art._beam(Vector3(36 * side, 0.62, 0), Vector3(0.28, 1.24, 12), art.STONE)
		art._beam(Vector3(36 * side, 1.28, 0), Vector3(0.44, 0.12, 12), art.GOLD)
	for i: int in range(49):
		var x: float = -36.0 + i * 1.5
		var point := Vector3(x, 0, -6)
		art._rod(point, point + Vector3.UP * 1.22, 0.17, 0.09, art.IVORY, 6)
		if i % 6 == 0:
			art._rod(point, point + Vector3.UP * 1.42, 0.42, 0.29, art.STONE)
			art._ball(point + Vector3.UP * 1.58, Vector3.ONE * 0.32, art.GOLD)
	art._beam(Vector3(0, 1.28, -6), Vector3(72.5, 0.17, 0.28), art.BRASS)
	for i: int in range(46):
		var a: float = i * 2.4
		var at := Vector3(sin(a) * 54, -11 - sin(3 * a) * 6, -36 - cos(a) * 21)
		art._ball(at, Vector3(15, 3.8, 8), Color("bcaacb").lightened(0.16 * sin(a * 2)), 8, 4)
	for i: int in range(5):
		var base := Vector3(16 * (i - 2), -33, -29 - 12 * sin(i * 1.83))
		tower(art, base, 20 + i % 3 * 3, 3.3, JADE if i % 2 else ROOF)


static func banners(art: NorthArt) -> void:
	for col: int in range(4):
		var foot := Vector3(SpirePlan.centre(col).x, 0, -5.68)
		var hue: Color = BANNER[col]
		for side: int in [-1, 1]:
			var point: Vector3 = foot + Vector3(side * 4.4, 0, 0)
			var left: Vector3 = point + Vector3.LEFT * 1.14
			var right: Vector3 = point + Vector3.RIGHT * 1.14
			art._rod(left + Vector3.UP * 6.72, right + Vector3.UP * 6.72, 0.13, 0.13, HONEY)
			art._beam(point + Vector3.UP * 4.32, Vector3(2.16, 4.8, 0.09), hue.darkened(0.4))
			art._face(left + Vector3.UP * 1.97, right + Vector3.UP * 1.97, point + Vector3.UP, hue)
			art._star(point + Vector3(0, 4.6, 0.15), Basis.IDENTITY, 0.81, art.GOLD)
			art._ring(point + Vector3(0, 4.6, 0.14), Basis.IDENTITY, 0.91, 0.035, art.IVORY)
		art._beam(foot + Vector3(0, 0.015, 2.8), Vector3(2.0, 0.025, 5.75), hue.darkened(0.48))
		for edge: int in [-1, 1]:
			art._beam(foot + Vector3(0.94 * edge, 0.04, 2.8), Vector3(0.045, 0.03, 5.75), HONEY)
