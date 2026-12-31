class_name AmberArt
extends RefCounted

## Hand-carved paw medallion and the lanterns and ice of the den.
## The two views share geometry, never the light switches.
const HONEY: Color = Color("ffbe57")
const CORE: Color = Color("fff6b8")
const FERN: Color = Color("368980")
const WOOD: Color = Color("5b3554")
const METAL: Color = Color("c87432")
const ICE: Color = Color("75e4ff")
const BLUE: Color = Color("3969ae")
const SLATE: Color = Color("222749")
const INK: Color = Color("181929")


static func paw(art: NorthArt) -> void:
	art._rod(Vector3.FORWARD * 0.06, Vector3.BACK * 0.06, 0.44, 0.44, METAL, 16)
	art._rod(Vector3.FORWARD * 0.08, Vector3.BACK * 0.08, 0.39, 0.39, Color("a34729"), 16)
	art._ring(Vector3.BACK * 0.06, Basis.IDENTITY, 0.426, 0.04, HONEY)
	art._ball(Vector3(0, -0.087, 0.09), Vector3(0.17, 0.135, 0.061), CORE, 10, 4)
	for side: int in [-1, 1]:
		art._ball(Vector3(side * 0.094, 0.171, 0.09), Vector3(0.067, 0.094, 0.05), CORE, 8, 4)
		art._ball(Vector3(side * 0.237, 0.048, 0.09), Vector3(0.066, 0.08, 0.05), CORE, 8, 4)
	art._ring(Vector3.UP * 0.51, Basis.IDENTITY, 0.075, 0.023, HONEY)


static func whistle(art: NorthArt) -> void:
	var start := Vector3(-0.49, -0.31, 0)
	var end := Vector3(0.49, 0.31, 0)
	art._rod(start, end, 0.16, 0.096, FERN, 12)
	for i: int in range(5):
		var mid: Vector3 = start.lerp(end, (i + 1) / 6.0)
		art._ball(mid + Vector3.BACK * 0.12, Vector3.ONE * 0.044, INK, 8, 4)
	for point: Vector3 in [start, end]:
		art._rod(point * 0.84, point, 0.147, 0.172, HONEY, 12)
	art._rod(end, end * 1.22, 0.11, 0.08, CORE)
	art._rod(start, start + Vector3.DOWN * 0.31, 0.04, 0.09, Color("ee5660"))


static func portal(art: NorthArt) -> void:
	var last := Vector3(1.43, 0, 0)
	for i: int in range(1, 17):
		var angle: float = PI * i / 16
		var point := Vector3(cos(angle) * 1.43, sin(angle) * 2.45, 0)
		art._rod(last, point, 0.33, 0.34, WOOD if i % 2 == 0 else SLATE)
		art._ball(point + Vector3.BACK * 0.313, Vector3.ONE * 0.096, ICE, 7, 4)
		last = point
	for side: int in [-1, 1]:
		for i: int in range(5):
			var root := Vector3(side * (1.42 + i * 0.16), -0.11, 0.47 * cos(i * 3.2))
			var tip: Vector3 = root + Vector3(side * 0.32, 1.65 - i * 0.18, 0.19)
			art._rod(root, tip, 0.23, 0, BLUE if i % 2 == 0 else ICE, 5)
	art._star(Vector3(0, 2.39, 0.38), Basis.IDENTITY, 0.39, HONEY)


static func fire(art: NorthArt) -> void:
	art._rod(Vector3.DOWN * 0.28, Vector3.UP * 0.046, 0.06, 0.32, METAL, 8)
	art._rod(Vector3.UP * 0.04, Vector3.UP * 0.59, 0.32, 0, HONEY, 8)
	art._ball(Vector3.UP * 0.05, Vector3(0.24, 0.29, 0.24), CORE, 8, 4)


static func gate(art: NorthArt) -> void:
	for i: int in range(-3, 4):
		var root := Vector3(i * 0.27, 0, 0.073 * cos(3 * i))
		var tip: Vector3 = root + Vector3(0.04 * i, 1.11 + 0.42 * cos(2 * i), 0.08)
		art._rod(root, tip, 0.183, 0, ICE if i % 2 else BLUE, 5)


static func maze(art: NorthArt) -> void:
	art._rod(Vector3.DOWN * 1.43, Vector3.DOWN * 0.24, 19, 19, INK, 32)
	var edge: int = AmberDen.MAP.size()
	for y: int in range(edge):
		for x: int in range(edge):
			var at: Vector3 = AmberDen.at(Vector2i(x, y))
			var seed: int = x * 7 + y * 3
			if AmberDen.MAP[y][x] == "#":
				var cap: float = 0.91 + 0.16 * sin(seed)
				art._beam(at + Vector3.UP * 0.23, Vector3(1.84, 1.38, 1.84), SLATE)
				art._beam(at + Vector3.UP * 0.87, Vector3(1.84, 0.21, 1.84), BLUE)
				art._beam(at + Vector3.UP * cap, Vector3(1.82, 0.46, 1.82), Color("7199b6"))
				if (x in [0, edge - 1] or y in [0, edge - 1]) and seed % 3 == 0:
					_shards(art, at + Vector3.UP * (cap + 0.22))
				elif seed % 2:
					art._star(at + Vector3.UP * (cap + 0.245), Basis(Vector3.RIGHT, -PI / 2), 0.49, ICE)
			else:
				var tint: Color = Color("734e67") if seed % 2 else Color("664560")
				art._beam(at + Vector3.DOWN * 0.17, Vector3(1.782, 0.34, 1.782), tint)
				art._ring(at + Vector3.UP * 0.01, Basis(Vector3.RIGHT, PI / 2), 0.28, 0.021, METAL)
	var nest: Vector3 = AmberDen.at(AmberDen.DEN)
	for side: int in [-1, 1]:
		for i: int in range(3):
			var start: Vector3 = nest + Vector3(side * (0.50 + i * 0.13), 0, -0.5 + 0.35 * i)
			var end: Vector3 = start + Vector3(0.07 * side, 1.1 - i * 0.23, 0.17)
			art._rod(start, end, 0.145, 0, ICE if i else BLUE, 6)
	for i: int in range(7):
		var centre: Vector3 = nest + Vector3((i - 3) * 0.25, 0.58 + 0.16 * sin(i * 3.4), -0.88)
		art._star(centre, Basis.IDENTITY, 0.092, HONEY if i % 2 else ICE)
	for i: int in range(56):
		var angle: float = TAU * i / 56
		var ridge := Vector3(12.7 + 1.5 * sin(i), -0.49, 0)
		var p: Vector3 = ridge.rotated(Vector3.UP, angle)
		art._rod(p, p + Vector3.UP * (5.0 + 2.7 * cos(i)), 1.71, 0.85, SLATE, 6)
		_shards(art, p * 0.83)


static func _shards(art: NorthArt, base: Vector3) -> void:
	for i: int in range(-1, 2):
		var root: Vector3 = base + Vector3.RIGHT * i * 0.33
		var tip: Vector3 = root + Vector3(0.27 * i, 1.6 - absf(i) * 0.71, 0.04)
		art._rod(root, tip, 0.33, 0, ICE if i else Color("b0edfd"), 6)
