class_name WorkshopOrnaments
extends RefCounted

## Patterns for the old workshops. NorthArt supplies the same brass, painted
## wood and luminous inlays as the galleries above them.
const BRASS: Color = Color("c57939")
const HONEY: Color = Color("ffcd67")
const MILK: Color = Color("ffebc1")
const JAM: Color = Color("be3646")
const JADE: Color = Color("338777")
const INDIGO: Color = Color("343373")
const LILAC: Color = Color("d68ace")
const SEAL: Color = Color("a9352b")
const BARK: Color = Color("744332")
const SKY: Color = Color("68c6cf")
const PISTACHIO: Color = Color("9ccc62")
const FLAT: Basis = Basis(Vector3.RIGHT, PI / 2)
const FRONT: Basis = Basis.IDENTITY


static func sweet(art: NorthArt, kind: int) -> void:
	var gold: Color = Color("cd6220")
	if kind == 0:
		# Two curls of a baked pretzel cross over the lower arch.
		for side: int in [-1, 1]:
			var previous: Vector3 = Vector3(0, -0.25, 0)
			for i: int in range(1, 21):
				var t: float = float(i) / 20
				var angle: float = t * TAU * 0.79 - 1.83
				var tip: Vector3 = Vector3(
					side * (0.157 + 0.208 * cos(angle)),
					0.011 + 0.245 * sin(angle),
					0.042 * side * sin(t * PI)
				)
				tip.x -= side * 0.19 * smoothstep(0.55, 1, t)
				art._rod(previous, tip, 0.059, 0.059, gold, 8)
				if i % 2 == 0:
					art._ball(tip + Vector3.BACK * 0.057, Vector3.ONE * 0.016, MILK, 5, 3)
				previous = tip
			art._rod(previous, Vector3(-0.2 * side, -0.209, 0), 0.057, 0.046, gold)
	else:
		# Iced wheel and star cookies, with a clove or a fruit in the middle.
		art._rod(Vector3.FORWARD * 0.075, Vector3.BACK * 0.075, 0.33, 0.33, gold, 28)
		for side: int in [-1, 1]:
			var top: Vector3 = Vector3.BACK * (0.075 * side)
			art._rod(top, top * 1.16, 0.33, 0, HONEY, 28)
			art._ring(top * 1.13, FRONT, 0.274, 0.019, MILK)
			for i: int in range(9):
				var t: float = TAU * i / 9
				var at: Vector3 = top * 1.2 + Vector3(cos(t), sin(t), 0) * 0.196
				var tint: Color = JAM if i % 2 == 0 else JADE
				art._ball(at, Vector3.ONE * 0.032, tint, 6, 4)
			art._star(top * 1.29, FRONT, 0.17, MILK)
			art._ball(top * 1.37, Vector3.ONE * 0.06, JAM, 8, 4)
	art._ring(Vector3.UP * 0.345, FRONT, 0.067, 0.016, HONEY)


static func bakery_rack(art: NorthArt) -> void:
	for side: int in [-1, 1]:
		var beam: Vector3 = Vector3(1.7 * side, 4.25, 0)
		art._beam(beam, Vector3(0.14, 0.14, 5.94), BARK)
		for index: int in range(10):
			var z: float = -2.85 + index * 0.57
			var start: Vector3 = beam + Vector3.BACK * z
			var tip: Vector3 = start + Vector3(0, -0.5 - 0.11 * (index % 2), 0.284)
			var tone: Color = JAM if index % 2 == 0 else MILK
			art._face(start, start + Vector3.BACK * 0.56, tip, tone)
			art._ball(tip, Vector3.ONE * 0.038, HONEY, 6, 4)
		for z: float in [-1.6, 0, 1.6]:
			var end: Vector3 = Vector3(beam.x, 3.28 if z else 3.56, z)
			art._rod(beam + Vector3.BACK * z, end, 0.018, 0.018, BRASS)


static func canopy(art: NorthArt) -> void:
	# A striped canvas awning runs above the display case.
	for i: int in range(11):
		var x: float = (i - 5) * 0.52
		var tint: Color = JAM if i % 2 == 0 else MILK
		var a: Vector3 = Vector3(x - 0.26, 3.12, 2.92)
		var b: Vector3 = Vector3(x - 0.26, 2.63, 1.66)
		var span: Vector3 = Vector3.RIGHT * 0.52
		art._quad(a, b, b + span, a + span, tint)
		art._beam(b + span * 0.5 + Vector3.DOWN * 0.069, Vector3(0.52, 0.14, 0.06), tint)
		art._ball(b + span * 0.5 + Vector3.DOWN * 0.127, Vector3(0.26, 0.166, 0.04), tint, 12, 5)


static func cog(art: NorthArt, teeth: int) -> void:
	var tone: Color = BRASS if teeth == 16 else HONEY
	art._ring(Vector3.ZERO, FRONT, 0.84, 0.095, tone)
	art._ring(Vector3.ZERO, FRONT, 0.69, 0.024, HONEY)
	for index: int in range(teeth):
		var angle: float = TAU * index / teeth
		var radius: Vector3 = Vector3(cos(angle), sin(angle), 0)
		var to: Vector3 = radius * 1.015
		art._rod(radius * 0.84, to, 0.123, 0.112, tone, 4)
		art._rod(to, radius * 1.043, 0.112, 0, tone, 4)
		if index % 2 == 0:
			art._rod(Vector3.ZERO, radius * 0.84, 0.086, 0.042, tone, 6)
			art._ball(radius * 0.81 + Vector3.BACK * 0.084, Vector3.ONE * 0.042, MILK, 6, 3)
	art._rod(Vector3.FORWARD * 0.13, Vector3.BACK * 0.14, 0.215, 0.215, BRASS, 12)
	art._ball(Vector3.BACK * 0.14, Vector3(0.19, 0.19, 0.08), JADE, 12, 5)
	art._star(Vector3.BACK * 0.23, FRONT, 0.166, MILK)


static func weight(art: NorthArt) -> void:
	var bob: Vector3 = Vector3.DOWN * 2.12
	art._rod(Vector3.ZERO, bob, 0.022, 0.022, BRASS)
	art._ring(bob, FRONT, 0.32, 0.036, HONEY)
	art._star(bob, FRONT, 0.29, HONEY)
	art._ball(bob, Vector3.ONE * 0.084, MILK)
	art._rod(bob + Vector3.DOWN * 0.32, bob + Vector3.DOWN * 0.51, 0.082, 0, HONEY)


static func frame(art: NorthArt) -> void:
	for side: int in [-1, 1]:
		var at: Vector3 = Vector3(3.21 * side, 2.43, -4.46)
		art._beam(at, Vector3(2.35, 4.86, 0.22), BARK)
		art._beam(at + Vector3.BACK * 0.12, Vector3(2.16, 4.65, 0.065), INDIGO)
		for k: int in [-1, 1]:
			var pillar: Vector3 = at + Vector3(1.11 * k, 0, 0.217)
			art._rod(pillar + Vector3.DOWN * 2.42, pillar + Vector3.UP * 2.43, 0.055, 0.055, HONEY)
		art._ring(at + Vector3(0, 1.05, 0.18), FRONT, 0.998, 0.026, BRASS)
		art._beam(at + Vector3(0, 2.48, 0.09), Vector3(2.55, 0.18, 0.46), HONEY)
		art._beam(at + Vector3(0, -2.24, 0.09), Vector3(2.53, 0.3, 0.46), BRASS)


static func letter(art: NorthArt) -> void:
	art._beam(Vector3.ZERO, Vector3(0.63, 0.386, 0.055), MILK)
	for side: int in [-1, 1]:
		var corner: Vector3 = Vector3(0.315 * side, 0.19, 0.035)
		art._rod(corner, Vector3(0, -0.036, 0.035), 0.012, 0.012, BRASS)
		var wing: Vector3 = Vector3(0.305 * side, 0.07, 0)
		for i: int in range(3):
			var tip: Vector3 = wing + Vector3((0.39 - 0.041 * i) * side, 0.22 - 0.132 * i, 0)
			art._leaf(wing, tip, Vector3.UP * 0.1, Vector3.BACK * 0.04, SKY if i == 1 else MILK)
	art._ball(Vector3(0, -0.034, 0.049), Vector3(0.079, 0.079, 0.033), SEAL)


static func chart(art: NorthArt) -> void:
	for radius: float in [0.94, 1.21, 1.6]:
		art._ring(Vector3.ZERO, FLAT, radius, 0.015, HONEY)
	for i: int in range(8):
		var t: float = i * TAU / 8.0
		var at: Vector3 = Vector3(sin(t), 0, cos(t)) * (0.94 if i % 2 == 0 else 1.6)
		var tone: Color = [JAM, SKY, PISTACHIO, HONEY][i % 4]
		var size: float = 0.118 if i % 3 == 0 else 0.077
		art._ball(at, Vector3.ONE * size, tone)
		if i % 3 == 0:
			art._ring(at, Basis(Vector3.RIGHT, 1.13), size * 1.56, 0.014, MILK)


static func pipes(art: NorthArt) -> void:
	for side: int in [-1, 1]:
		for i: int in range(5):
			var stem: Vector3 = Vector3((2.71 + i * 0.387) * side, 6.85, -3.69)
			var low: Vector3 = stem + Vector3.DOWN * (4.72 - 0.382 * i)
			art._rod(stem, low, 0.073, 0.09, HONEY)
			art._rod(low, low + Vector3.DOWN * 0.285, 0.09, 0.208, BRASS)
			art._rod(low + Vector3.DOWN * 0.285, low + Vector3.DOWN * 0.302, 0.208, 0, INDIGO)
			art._ball(low + Vector3.DOWN * 0.364, Vector3.ONE * 0.072, MILK)
		var base: Vector3 = Vector3(3.53 * side, 0.14, -3.76)
		art._beam(base, Vector3(2.31, 0.28, 1.27), BARK)
		art._beam(base + Vector3.UP * 0.14, Vector3(2.36, 0.05, 1.3), HONEY)


static func note(art: NorthArt) -> void:
	art._ball(Vector3.ZERO, Vector3(0.126, 0.085, 0.07), MILK)
	art._rod(Vector3.RIGHT * 0.085, Vector3(0.085, 0.52, 0), 0.023, 0.024, HONEY)
	art._leaf(Vector3(0.085, 0.52, 0), Vector3(0.28, 0.287, 0), Vector3.UP * 0.069, Vector3.BACK * 0.057, HONEY)


static func teacup(art: NorthArt) -> void:
	art._rod(Vector3.DOWN * 0.134, Vector3.DOWN * 0.17, 0.385, 0.21, MILK, 20)
	art._rod(Vector3.DOWN * 0.17, Vector3.DOWN * 0.174, 0.21, 0, HONEY, 20)
	art._rod(Vector3.DOWN * 0.13, Vector3.UP * 0.153, 0.115, 0.219, JADE, 16)
	art._rod(Vector3.UP * 0.155, Vector3.UP * 0.16, 0.219, 0, BARK, 16)
	art._ring(Vector3.UP * 0.158, FLAT, 0.218, 0.017, HONEY)
	art._ring(Vector3(0.237, 0.032, 0), FRONT, 0.106, 0.022, HONEY)
	for i: int in range(6):
		var t: float = TAU * i / 6
		art._ball(Vector3(0.18 * cos(t), 0.03, 0.18 * sin(t)), Vector3.ONE * 0.037, MILK, 6, 3)


static func flowerpot(art: NorthArt) -> void:
	art._rod(Vector3.DOWN * 0.25, Vector3.ZERO, 0.15, 0.406, BRASS, 12)
	art._ring(Vector3.ZERO, FLAT, 0.39, 0.04, HONEY)
	for i: int in range(7):
		var t: float = TAU * i / 7
		var radial: Vector3 = Vector3(cos(t), 0, sin(t))
		var tangent: Vector3 = radial.cross(Vector3.UP)
		var palm: Vector3 = radial * 0.55 + Vector3.UP * 0.242
		art._leaf(Vector3.ZERO, palm, tangent * 0.2, Vector3.UP * 0.21, PISTACHIO)
		var root: Vector3 = radial * 0.355
		var flower: Vector3 = radial * 0.51 + Vector3.DOWN * (0.41 + 0.11 * (i % 3))
		art._rod(root, flower, 0.024, 0.015, JADE, 5)
		art._leaf(root, flower, tangent * 0.12, radial * 0.13, JADE)
		for petal: int in range(5):
			var a: float = TAU * petal / 5
			var tip: Vector3 = flower + 0.174 * (tangent * cos(a) + Vector3.UP * sin(a))
			art._leaf(flower, tip, (tip - flower).cross(radial) * 0.4, radial * 0.049, LILAC)
		art._ball(flower + radial * 0.065, Vector3.ONE * 0.051, HONEY, 6, 4)


static func book(art: NorthArt) -> void:
	for side: int in [-1, 1]:
		var edge: Vector3 = Vector3(0.365 * side, 0.136, 0)
		var back: Vector3 = Vector3.BACK * 0.238
		art._quad(-back, edge - back, edge + back, back, BARK)
		art._quad(-back, edge - back, edge - back + Vector3.UP * 0.062, Vector3.UP * 0.062 - back, HONEY)
		art._quad(back, edge + back, edge + back + Vector3.UP * 0.062, Vector3.UP * 0.062 + back, HONEY)
		for i: int in range(3):
			var lift: Vector3 = Vector3.UP * (0.06 + i * 0.037)
			var end: Vector3 = edge + lift + Vector3.UP * 0.039 * i
			art._quad(lift - back, end - back, end + back, lift + back, MILK)
		for i: int in range(5):
			var a: Vector3 = Vector3(0.086 * side, 0.22, -0.14 + 0.067 * i)
			var b: Vector3 = a + Vector3(0.188 * side, 0.113, 0)
			art._rod(a, b, 0.007, 0.007, JAM if i == 0 else BARK, 4)


static func arch(art: NorthArt, west: bool) -> void:
	var cloth: Color = INDIGO if west else JAM
	for side: int in [-1, 1]:
		var left: Vector3 = Vector3(1.71 * side, 4.7, 0)
		var right: Vector3 = Vector3(0.57 * side, 4.7, 0)
		var tip: Vector3 = Vector3(1.54 * side, 2.26, 0)
		var fold: Vector3 = Vector3(1.06 * side, 3.42, 0.19)
		art._face(left, right, fold, cloth)
		art._face(left, fold, tip, cloth.lightened(0.22))
		art._rod(right, fold, 0.034, 0.034, HONEY)
		art._rod(fold, tip, 0.034, 0.034, HONEY)
		art._ball(tip, Vector3(0.068, 0.145, 0.068), HONEY)
		art._star(Vector3(1.372 * side, 3.71, 0.169), FRONT, 0.238, MILK)
		art._rod(Vector3(1.71 * side, 4.7, 0), Vector3(0, 3.98, 0), 0.028, 0.028, HONEY)
	art._rod(Vector3.UP * 3.98, Vector3.UP * 3.52, 0.013, 0.013, BRASS)
	art._ring(Vector3.UP * 3.3, FRONT, 0.24, 0.022, HONEY)
	art._star(Vector3.UP * 3.3, FRONT, 0.21, MILK)


static func string(art: NorthArt) -> void:
	art._rod(Vector3.ZERO, Vector3.UP, 0.014, 0.014, HONEY, 6)


static func lantern(art: NorthArt) -> void:
	art._rod(Vector3.DOWN * 0.35, Vector3.ZERO, 0.04, 0.26, HONEY, 7)
	art._rod(Vector3.ZERO, Vector3.UP * 0.35, 0.26, 0.04, MILK, 7)
	art._ring(Vector3.ZERO, FLAT, 0.254, 0.029, BRASS)
	art._rod(Vector3.DOWN * 0.35, Vector3.DOWN * 0.61, 0.054, 0.008, JAM, 6)
	for i: int in range(7):
		var angle: float = i * TAU / 7
		var point: Vector3 = Vector3(cos(angle), 0, sin(angle)) * 0.26
		for side: int in [-1, 1]:
			art._rod(point, Vector3.UP * 0.35 * side, 0.017, 0.017, BRASS, 4)
