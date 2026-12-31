class_name CrownArt
extends RefCounted

## Shared pieces for the two high wings. The long spires stand beyond the
## last flight lane, so they do not swallow the low rings of the race.
const INDIGO: Color = Color("27325e")
const AQUA: Color = Color("46cacb")
const LINEN: Color = Color("fae1b4")
const HONEY: Color = Color("ffe193")
const FLOOR: Color = Color("544268")


static func skyline(art: NorthArt) -> void:
	for col: int in range(CrownPlan.COLUMNS):
		var x: float = CrownPlan.centre(col).x
		var distance: float = absf(x) / 81.0
		var crest: float = 169 - 54 * distance + sin(col * 1.6) * 11
		var foot := Vector3(x, 0, -157 - absf(x) * 0.19)
		var roof: Color = SpireArt.JADE if col % 2 else INDIGO
		SpireArt.tower(art, foot, crest, 7.8, roof)
		for j: int in range(1, 10):
			var base: Vector3 = foot + Vector3.UP * j * crest / 10
			art._rod(base, base + Vector3.UP * 0.65, 8.35, 7.9, art.STONE, 12)
			for k: int in [-1, 0, 1]:
				var normal: Vector3 = Vector3.BACK.rotated(Vector3.UP, PI * k / 6)
				var sill: Vector3 = base + Vector3.UP * 2 + normal * 7.75
				art._rod(sill, sill + Vector3.UP * 6, 0.63, 0.43, HONEY, 5)
		if col == 0:
			continue
		var mid := Vector3(x - 9, 0, foot.z + (1.71 if x > 0 else -1.71))
		for y: int in [43, 79, 106]:
			if y > crest - 15:
				continue
			var bridge := Vector3(mid.x, y, mid.z)
			art._beam(bridge, Vector3(12, 3.2, 6), art.SLATE)
			art._beam(bridge + Vector3.UP * 1.8, Vector3(13.5, 0.38, 6.4), art.GOLD)
			art._arch(bridge + Vector3(0, -14, 2.8), Vector3.RIGHT, 5.2, 4, 9)


static func balcony(art: NorthArt) -> void:
	art._beam(Vector3.DOWN * 0.21, Vector3(7, 0.42, 12), art.STONE)
	art._beam(Vector3.DOWN * 0.28, Vector3(7.21, 0.12, 12.22), art.GOLD)
	for side: int in [-1, 1]:
		var post := Vector3(3.42, 0, 5.84 * side)
		art._rod(post, post + Vector3.UP * 2.1, 0.26, 0.21, art.SLATE)
		art._ball(post + Vector3.UP * 2.09, Vector3.ONE * 0.34, HONEY)
		art._beam(Vector3(0, 1.23, side * 5.84), Vector3(7, 0.16, 0.18), art.GOLD)
		for index: int in range(8):
			var foot := Vector3(-3.13 + index * 0.84, 0, side * 5.84)
			art._rod(foot, foot + Vector3.UP * 1.18, 0.16, 0.115, LINEN, 6)
	art._beam(Vector3(3.42, 1.23, 0), Vector3(0.18, 0.16, 11.84), art.GOLD)
	for index: int in range(-7, 8):
		var foot := Vector3(3.42, 0, index * 0.76)
		art._rod(foot, foot + Vector3.UP * 1.18, 0.16, 0.115, LINEN, 6)
	art._ring(Vector3.UP * 0.02, Basis(Vector3.RIGHT, PI / 2), 2.47, 0.024, INDIGO)
	art._star(Vector3.UP * 0.031, Basis(Vector3.RIGHT, PI / 2), 2.14, FLOOR)


static func bridge(art: NorthArt) -> void:
	art._beam(Vector3.DOWN * 0.21, Vector3(4, 0.42, 12), art.SLATE)
	art._beam(Vector3.UP * 0.015, Vector3(2.6, 0.03, 12), SpireArt.JADE)
	for side: int in [-1, 1]:
		art._beam(Vector3(side * 1.24, 0.04, 0), Vector3(0.04, 0.02, 12), HONEY)
		for i: int in range(13):
			var foot := Vector3(side * 1.86, 0, i - 6)
			art._rod(foot, foot + Vector3.UP * 1.26, 0.12, 0.08, LINEN, 5)
			if i in [3, 9]:
				art._ball(foot + Vector3.UP * 1.48, Vector3.ONE * 0.19, HONEY)
		art._beam(Vector3(side * 1.86, 1.22, 0), Vector3(0.17, 0.15, 12.0), art.BRASS)


static func horizon(art: NorthArt) -> void:
	for i: int in range(50):
		var angle: float = i * 2.4
		var cloud := Vector3(sin(angle) * 148, 97 + 20 * sin(i * 5.05), cos(angle) * 94)
		art._ball(cloud, Vector3(17, 3.2 + sin(angle) * 2, 12), Color("dccced"), 8, 4)
	for side: int in [-1, 1]:
		for i: int in range(7):
			var foot := Vector3(side * (122 + 19 * sin(i * 2.53)), -18, (i - 3) * 18)
			SpireArt.tower(art, foot, 52 + sin(i * 1.8) * 21, 4.7, SpireArt.JADE if i % 2 else INDIGO)
		for i: int in range(10):
			var foot := Vector3((i - 4.5) * 18, -16, side * 56)
			SpireArt.tower(art, foot, 68 + cos(i * 2.3) * 38, 5.4, INDIGO)


static func chamber(art: NorthArt, hall: NorthPlan.Room) -> void:
	art.shell(hall)
	# Opposite side doors form a clear cross, with four small raised corners.
	for side: int in [-1, 1]:
		for end: int in [-1, 1]:
			var foot := Vector3(side * 7.2, 0, end * 7.55)
			art._beam(foot + Vector3.UP * 0.14, Vector3(3.2, 0.28, 2.7), art.IRON)
			art._beam(foot + Vector3.UP * 0.33, Vector3(3.25, 0.1, 2.74), art.BRASS)
			var column := Vector3(5.94 * side, 0, 6.5 * end)
			art._rod(column, column + Vector3.UP * 6.8, 0.28, 0.18, art.STONE)
			art._rod(column + Vector3.UP * 6.8, column + Vector3.UP * 7.8, 0.18, 0.85, LINEN)
			art._rod(column + Vector3.UP, column + Vector3.UP * 1.12, 0.36, 0.36, art.GOLD)


static func orrery(art: NorthArt, index: int) -> void:
	var theme: int = CrownPlan.COLLECTION[index]
	var hue: Color = SpireArt.BANNER[index % 10]
	art.exhibit(theme, hue)
	art._ring(Vector3.ZERO, Basis(Vector3.RIGHT, 0.71), 1.34, 0.037, LINEN)
	var count: int = 2 + index % 5
	for i: int in range(count):
		var spoke: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, TAU * i / count)
		var at: Vector3 = spoke * 1.49
		art._ball(at, Vector3.ONE * 0.11, hue, 6, 4)
		art._rod(at, at + Vector3.UP * 0.43, 0.075, 0.0, HONEY, 5)


static func pennant(art: NorthArt, upward: bool) -> void:
	var tint: Color = AQUA if upward else HONEY
	art._beam(Vector3.ZERO, Vector3(1.5, 1.19, 0.13), FLOOR)
	for x: int in [-1, 1]:
		var end := Vector3(x * 0.76, 0, 0)
		art._rod(end + Vector3.DOWN * 0.63, end + Vector3.UP * 0.63, 0.05, 0.05, tint)
	var arrow: float = 1.0 if upward else -1.0
	for i: int in [-1, 1]:
		var start := Vector3(i * 0.39, -0.07 * arrow, 0.11)
		var tip := Vector3(0, 0.3 * arrow, 0.11)
		art._rod(start, tip, 0.1, 0.1, tint, 6)
	art._beam(Vector3(0, 0, 0.12), Vector3(0.14, 0.84, 0.05), tint)
