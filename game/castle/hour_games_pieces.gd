extends RefCounted

## One cached, double-sided mesh per prop. A moving piece and its mark
## on the floor have separate transforms so the mark stays under it.
const SUN := Color("ffcb51")
const CREAM := Color("fff3bc")
const MINT := Color("7dfbe3")
const TEAL := Color("208888")
const BERRY := Color("c2476c")
const ROSE := Color("ff9fbb")
const SKY := Color("78c9ff")
const INK := Color("342341")
const FLAT := Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP)


static func circle(art: NorthArt) -> void:
	art._ring(Vector3.ZERO, FLAT, 0.9, 0.045, SUN)
	art._ring(Vector3.ZERO, FLAT, 0.75, 0.018, CREAM)
	for i: int in range(12):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 12)
		if i % 3 == 0:
			art._star(ray * 0.91, FLAT, 0.21, CREAM)
		else:
			art._rod(ray * 0.81, ray * 0.92, 0.026, 0.045, SUN, 4)


static func star(art: NorthArt) -> void:
	# Bevel both faces so the shard is visible from every side as it spins.
	for i: int in range(10):
		var ray := Vector3.UP.rotated(Vector3.BACK, i * TAU / 10)
		var next := ray.rotated(Vector3.BACK, TAU / 10)
		var a: Vector3 = ray * (0.54 if i % 2 == 0 else 0.25)
		var b: Vector3 = next * (0.25 if i % 2 == 0 else 0.54)
		for side: int in [-1, 1]:
			var middle := Vector3.BACK * 0.21 * side
			art._face(middle, a, b, CREAM if i % 2 == 0 else SUN)
	art._ring(Vector3.ZERO, Basis(Vector3.UP, 0.65), 0.61, 0.024, MINT)
	art._star(Vector3(0.54, 0.4, 0), Basis.IDENTITY, 0.14, CREAM)
	art._star(Vector3(-0.49, -0.46, 0), Basis.IDENTITY, 0.11, CREAM)


static func crane(art: NorthArt) -> void:
	var neck := Vector3(0, 0.05, -0.34)
	var head := Vector3(0, 0.44, -0.49)
	var tail := Vector3(0, 0.31, 0.71)
	for side: int in [-1, 1]:
		var fold := Vector3(side * 0.17, 0, 0.06)
		var beak := Vector3(side * 0.045, 0.33, -0.45)
		art._face(neck, fold, Vector3.DOWN * 0.22, SKY)
		art._face(Vector3.DOWN * 0.22, fold, tail, MINT)
		art._face(fold, tail, neck, art.FROST)
		art._face(neck, head, beak, art.FROST)
		art._face(neck, fold, beak, art.NACRE)
		art._face(head, beak, Vector3(0, 0.26, -0.72), SUN)
		art._ball(Vector3(0.032 * side, 0.353, -0.457), Vector3.ONE * 0.023, INK, 5, 3)
		var tip := Vector3(0.89 * side, 0.33, 0.38)
		var ridge := Vector3(0.33 * side, 0.16, -0.13)
		art._face(neck, tip, ridge, MINT)
		art._face(neck, fold, tip, art.NACRE)
		art._face(fold, tip, Vector3(0, 0.19, 0.41), SKY)
		art._rod(ridge, tip, 0.023, 0.008, SUN, 4)


static func flower(art: NorthArt) -> void:
	art._rod(Vector3.ZERO, Vector3.UP, 0.043, 0.035, TEAL)
	for side: int in [-1, 1]:
		var stem := Vector3.UP * (0.42 + side * 0.14)
		art._leaf(stem, stem + Vector3(side * 0.6, 0.27, 0), Vector3.BACK * 0.2, Vector3.UP * 0.13, MINT)
	for i: int in range(8):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 8)
		var tip: Vector3 = ray * (0.65 if i % 2 == 0 else 0.48)
		var tint: Color = ROSE if i % 2 == 0 else BERRY
		var point := Vector3.UP + tip + Vector3.UP * (0.14 if i % 2 == 0 else 0.32)
		art._leaf(Vector3.UP, point, Vector3.UP.cross(ray) * 0.21, Vector3.DOWN * 0.15, tint)
	art._ball(Vector3.UP * 1.06, Vector3(0.23, 0.19, 0.23), SUN)
	art._star(Vector3.UP * 1.52, Basis.IDENTITY, 0.18, CREAM)


static func bell(art: NorthArt) -> void:
	art._ring(Vector3.UP * 0.46, Basis.IDENTITY, 0.135, 0.037, SUN)
	art._ball(Vector3.UP * 0.18, Vector3.ONE * 0.305, SUN)
	art._rod(Vector3.UP * 0.19, Vector3.DOWN * 0.22, 0.3, 0.38, SUN, 14)
	art._rod(Vector3.DOWN * 0.22, Vector3.DOWN * 0.3, 0.38, 0.48, CREAM, 14)
	art._rod(Vector3.DOWN * 0.3, Vector3.DOWN * 0.33, 0.48, 0.47, art.BRASS, 14)
	art._ring(Vector3.DOWN * 0.115, FLAT, 0.37, 0.04, TEAL)
	art._ball(Vector3.DOWN * 0.34, Vector3.ONE * 0.13, SUN)
	for side: int in [-1, 1]:
		art._leaf(Vector3.UP * 0.35, Vector3(side * 0.52, 0.55, 0), Vector3.UP * 0.16, Vector3.BACK * 0.05, BERRY)


static func lantern(art: NorthArt) -> void:
	art._rod(Vector3.ZERO, Vector3.UP * 0.17, 0.41, 0.29, art.BRASS)
	art._rod(Vector3.UP * 0.17, Vector3.UP * 0.49, 0.24, 0.42, INK)
	art._ring(Vector3.UP * 0.49, FLAT, 0.43, 0.058, SUN)
	for i: int in range(4):
		var side := Vector3.RIGHT.rotated(Vector3.UP, i * PI / 2) * 0.4
		art._rod(side + Vector3.UP * 0.5, side + Vector3.UP * 1.46, 0.042, 0.029, art.BRASS)
	art._rod(Vector3.UP * 1.46, Vector3.UP * 1.79, 0.55, 0.06, TEAL)
	art._ring(Vector3.UP * 1.46, FLAT, 0.52, 0.047, SUN)
	art._ball(Vector3.UP * 1.81, Vector3.ONE * 0.092, CREAM)


static func fire(art: NorthArt) -> void:
	art._ball(Vector3.ZERO, Vector3(0.24, 0.35, 0.24), SUN)
	art._rod(Vector3.UP * 0.13, Vector3(0.13, 0.52, 0), 0.23, 0, SUN)
	art._ball(Vector3.DOWN * 0.045, Vector3(0.26, 0.22, 0.26), CREAM)
	for i: int in range(4):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * PI / 2)
		art._star(ray * 0.33 + Vector3.UP * (0.42 - 0.19 * i), Basis.IDENTITY, 0.08, SUN)
