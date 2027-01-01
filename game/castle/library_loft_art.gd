extends RefCounted

const WOOD := Color("75412d")
const OAK := Color("461f22")
const GILT := Color("f5bd67")
const BLUE := Color("214468")
const INK := Color("18203e")
const GLOW := Color("ffd896")
const SPINES: Array[Color] = [
	Color("ac4962"), Color("375076"), Color("2c7468"), Color("a96d37"),
	Color("823552"), Color("537c90"), Color("ebac62"), Color("83558c")
]


static func _arc(radius: float, index: int) -> Vector3:
	var angle: float = LibraryLoft.ARC * (1.0 - float(index) / LibraryLoft.STEPS)
	return Vector3(-cos(angle), 0, sin(angle)) * radius


static func stair(art: NorthArt) -> void:
	var rise: float = LibraryLoft.HEIGHT / LibraryLoft.STEPS
	for i: int in range(LibraryLoft.STEPS):
		var bottom: Vector3 = Vector3.UP * ((i + 0.5) * rise)
		var a: Vector3 = _arc(LibraryLoft.INNER, i)
		var b: Vector3 = _arc(LibraryLoft.OUTER, i)
		var c: Vector3 = _arc(LibraryLoft.OUTER, i + 1)
		var d: Vector3 = _arc(LibraryLoft.INNER, i + 1)
		art._quad(a + bottom, b + bottom, c + bottom, d + bottom, WOOD)
		art._quad(a, b, b + bottom, a + bottom, OAK)
		art._quad(b, c, c + bottom, b + bottom, OAK)
		art._quad(a, d, d + bottom, a + bottom, WOOD if i % 2 == 0 else OAK)
		var rug: Vector3 = bottom + Vector3.UP * 0.01
		var left: Vector3 = a.lerp(b, 0.18)
		var right: Vector3 = a.lerp(b, 0.82)
		var trim: Color = BLUE if i % 2 == 0 else Color("28527c")
		art._quad(
			left + rug, right + rug, d.lerp(c, 0.82) + rug, d.lerp(c, 0.18) + rug, trim
		)
		var offset: Vector3 = (a - d).normalized() * 0.012
		art._quad(left + offset, right + offset, right + rug + offset, left + rug + offset, INK)
		art._rod(a + rug, b + rug, 0.019, 0.019, GILT, 5)
		for radius: float in [LibraryLoft.INNER, LibraryLoft.OUTER]:
			var start: Vector3 = _arc(radius, i) + bottom
			var end: Vector3 = _arc(radius, i + 1) + bottom + Vector3.UP * rise
			_rail(art, start, end, i % 5 == 0)
			if i % 5 == 0:
				art._rod(start, start - bottom, 0.112, 0.124, OAK)
	# Bookshelves form the inside of the balcony, rather than a hollow block.
	var centre: float = (LibraryLoft.EAST - LibraryLoft.OUTER) / 2
	var breadth: float = LibraryLoft.EAST + LibraryLoft.OUTER
	art._beam(Vector3(centre, 1.82, -2.74), Vector3(breadth, 3.64, 5.48), OAK)
	for i: int in range(3):
		_shelf(art, Vector3(LibraryLoft.EAST + 0.012, 0, -0.94 - i * 1.79), 1.74, 6, i)
	var front := Vector3((LibraryLoft.EAST - LibraryLoft.INNER) / 2, 1.94, 0.03)
	art._beam(front, Vector3(1.31, 3.31, 0.08), WOOD)
	art._beam(front + Vector3.BACK * 0.05, Vector3(1.13, 3.19, 0.07), BLUE)
	var medallion: Vector3 = front + Vector3.BACK * 0.1
	art._ring(medallion, Basis.IDENTITY, 0.42, 0.015, GILT)
	art._star(medallion, Basis.IDENTITY, 0.39, GILT)
	for direction: int in [-1, 1]:
		for i: int in range(3):
			var leaf: Vector3 = medallion + Vector3.UP * direction * (0.68 + i * 0.29)
			art._star(leaf, Basis.IDENTITY, 0.14 - 0.032 * i, GILT)


static func _rail(art: NorthArt, start: Vector3, end: Vector3, tall: bool) -> void:
	var head := Vector3.UP * 0.98
	var radius: float = 0.098 if tall else 0.034
	art._rod(start, start + head, radius, radius, OAK if tall else GILT, 6)
	art._rod(start + head, end + head, 0.064, 0.064, GILT)
	art._rod(start + head * 0.22, end + head * 0.22, 0.042, 0.042, WOOD, 6)
	if tall:
		art._ball(start + Vector3.UP * 1.08, Vector3.ONE * 0.116, GILT)
	else:
		art._ball(start + Vector3.UP * 0.57, Vector3(0.064, 0.13, 0.064), art.BRASS, 6, 3)


## Open side faces +X on the upper and lower levels.
static func _shelf(art: NorthArt, at: Vector3, width: float, rows: int, seed: int) -> void:
	var tall: float = rows * 0.52
	art._beam(at + Vector3(-0.17, tall / 2, 0), Vector3(0.34, tall, width), INK)
	for side: int in [-1, 1]:
		var post := Vector3(0.015, tall / 2, side * width * 0.5)
		art._beam(at + post, Vector3(0.34, tall, 0.093), WOOD)
	for row: int in range(rows):
		var shelf: Vector3 = at + Vector3.UP * (0.13 + row * 0.52)
		art._beam(shelf, Vector3(0.37, 0.069, width), WOOD)
		var count: int = 9 + (row + seed) % 4
		var step: float = (width - 0.14) / count
		for i: int in range(count):
			var code: int = seed * 23 + row * 17 + i * 5
			var height: float = 0.37 + sin(code * 1.48) * 0.067
			var foot := Vector3(0.061, 0.034, (i - (count - 1) / 2.0) * step)
			var edge: Vector3 = shelf + foot + Vector3.UP * height * 0.5
			art._beam(edge, Vector3(0.19, height, step * 0.87), SPINES[code % SPINES.size()])
			if (code % 3) != 0:
				var gold: Vector3 = edge + Vector3(0.099, 0.083, 0)
				art._quad(
					gold, gold + Vector3.BACK * step * 0.33, gold + Vector3.DOWN * 0.05,
					gold + Vector3.FORWARD * step * 0.33, GILT
				)
	art._beam(at + Vector3.UP * (tall + 0.115), Vector3(0.48, 0.19, width + 0.05), WOOD)
	art._beam(at + Vector3.UP * (tall + 0.19), Vector3(0.53, 0.06, width + 0.08), GILT)


static func gallery(art: NorthArt) -> void:
	var level: Vector3 = Vector3.UP * LibraryLoft.HEIGHT
	var centre: float = (LibraryLoft.EAST - LibraryLoft.OUTER) / 2
	var breadth: float = LibraryLoft.EAST + LibraryLoft.OUTER
	art._beam(level + Vector3(centre, -0.135, -2.74), Vector3(breadth, 0.27, 5.48), WOOD)
	art._beam(level + Vector3(centre, -0.15, -2.74), Vector3(breadth + 0.12, 0.09, 5.59), GILT)
	var runner: Vector3 = level + Vector3(-5.3, 0.011, -2.26)
	art._beam(runner, Vector3(2.42, 0.018, 4.5), GILT)
	art._beam(runner + Vector3.UP * 0.011, Vector3(2.34, 0.02, 4.39), BLUE)
	for i: int in range(2):
		_shelf(art, level + Vector3(-7.12, 0, -1.11 - i * 2.15), 2.09, 5, i + 4)
	for i: int in range(15):
		var edge: Vector3 = level + Vector3(LibraryLoft.EAST, 0, -0.3 * i)
		_rail(art, edge, edge + Vector3.FORWARD * 0.3, i % 5 == 0)
	for i: int in range(5):
		var edge: Vector3 = level + Vector3(LibraryLoft.EAST - i * 0.28, 0, 0)
		_rail(art, edge, edge + Vector3.LEFT * 0.28, i == 0)
	var panel: Vector3 = level + Vector3(LibraryLoft.PANEL.x, 0, LibraryLoft.PANEL.y)
	# The tapestry hangs in front of two walnut panels in a continuous wall.
	for side: int in [-1, 1]:
		var width: float = 1.83 if side < 0 else 0.84
		var x: float = side * (0.96 + width / 2)
		var field: Vector3 = panel + Vector3(x, 1.61, -0.08)
		art._beam(field, Vector3(width, 3.22, 0.16), OAK)
		art._beam(field + Vector3.BACK * 0.09, Vector3(width - 0.16, 2.84, 0.08), WOOD)
		art._star(field + Vector3.BACK * 0.15, Basis.IDENTITY, width * 0.27, GILT)
		art._rod(panel + Vector3.RIGHT * side, panel + Vector3(side, 3.12, 0), 0.06, 0.06, GILT)
	art._beam(panel + Vector3(-0.5, 3.22, 0), Vector3(4.72, 0.26, 0.38), WOOD)
	art._beam(panel + Vector3(-0.5, 3.34, 0), Vector3(4.8, 0.054, 0.45), GILT)
	_desk(art, level + Vector3(-3.34, 0, -2.04))


static func _desk(art: NorthArt, at: Vector3) -> void:
	art._beam(at + Vector3.UP * 0.96, Vector3(0.93, 0.094, 1.97), WOOD)
	art._beam(at + Vector3.UP * 0.9, Vector3(0.85, 0.078, 1.91), GILT)
	art._beam(at + Vector3(-0.57, 0.55, 0), Vector3(0.53, 0.12, 0.64), BLUE)
	art._beam(at + Vector3(-0.57, 0.25, 0), Vector3(0.35, 0.5, 0.44), WOOD)
	for side: int in [-1, 1]:
		art._beam(at + Vector3(0, 0.46, 0.85 * side), Vector3(0.72, 0.92, 0.1), OAK)
		var page: Vector3 = at + Vector3(-0.29, 1.019, 0)
		var end: Vector3 = page + Vector3(0, 0.084, side * 0.32)
		art._quad(page, end, end + Vector3.RIGHT * 0.49, page + Vector3.RIGHT * 0.49, art.NACRE)
		for i: int in range(5):
			var pen: Vector3 = page + Vector3(0.07 + 0.07 * i, 0.013, 0)
			art._rod(pen, pen + (end - page) * 0.78, 0.005, 0.005, INK, 3)
	for i: int in range(3):
		var book: Vector3 = at + Vector3(-0.05, 1.05 + i * 0.081, 0.65)
		art._beam(book, Vector3(0.37, 0.08, 0.48), SPINES[i])
	var base: Vector3 = at + Vector3(0, 1.0, -0.66)
	art._rod(base, base + Vector3.UP * 0.12, 0.15, 0.055, GILT)
	art._rod(base + Vector3.UP * 0.12, base + Vector3.UP * 0.44, 0.05, 0.044, art.NACRE)


static func embers(art: NorthArt) -> void:
	for index: int in range(0, LibraryLoft.STEPS, 5):
		var at: Vector3 = _arc(LibraryLoft.INNER, index)
		at.y = (index + 0.5) * LibraryLoft.HEIGHT / LibraryLoft.STEPS + 1.27
		art._ball(at, Vector3(0.104, 0.17, 0.104), GLOW)
		for i: int in range(3):
			var mote := Vector3(0.1 * cos(i * 2), 0.2 + 0.09 * i, 0.14 * sin(i * 2))
			art._star(at + mote, Basis.IDENTITY, 0.041, GLOW)
	var candle := Vector3(-3.34, LibraryLoft.HEIGHT + 1.52, -2.7)
	art._ball(candle, Vector3(0.057, 0.104, 0.057), GLOW)


static func curtain(art: NorthArt) -> void:
	for i: int in range(24):
		var a := Vector3(-1 + i / 12.0, 0, 0.051 * sin(i * PI / 2))
		var b := Vector3(-1 + (i + 1) / 12.0, 0, 0.051 * sin((i + 1) * PI / 2))
		art._quad(a, b, b + Vector3.UP * 3.16, a + Vector3.UP * 3.16, BLUE)
		art._rod(a + Vector3.UP * 0.16, b + Vector3.UP * 0.16, 0.021, 0.021, GILT, 5)
	var crest := Vector3(0, 1.73, 0.074)
	art._ring(crest, Basis.IDENTITY, 0.666, 0.018, GILT)
	art._ring(crest, Basis.IDENTITY, 0.59, 0.012, GILT)
	art._star(crest, Basis.IDENTITY, 0.51, GILT)
	for side: int in [-1, 1]:
		for i: int in range(7):
			art._star(Vector3(side * 0.83, 0.42 + i * 0.396, 0.076), Basis.IDENTITY, 0.077, GILT)


static func stardust(art: NorthArt) -> void:
	for i: int in range(9):
		var mote := Vector3(0.66 * sin(i * 3.47), 0.35 + i * 0.29, 0.13 + 0.056 * (i % 3))
		art._star(mote, Basis.IDENTITY, 0.03 + (i % 3) * 0.017, GLOW)
