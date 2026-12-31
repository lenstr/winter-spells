class_name CloudHomes
extends CloudOrnaments

const ROOFS: Array[Color] = [
	Color("9254bf"), Color("d94c82"), Color("304fae"), Color("1490af"),
	Color("209b73"), Color("df6343"), Color("2985c5"), Color("d98736")
]


func house(index: int) -> void:
	var hue: Color = ROOFS[index]
	var surface: Color = MILK.lerp(hue, 0.1)
	_beam(Vector3.DOWN * 0.2, Vector3(12.4, 0.4, 12.4), surface)
	_beam(Vector3(0, 3, -6), Vector3(12, 6, 0.51), surface)
	_beam(Vector3(0, 5.3, 6), Vector3(4, 1.4, 0.51), surface)
	for side: int in [-1, 1]:
		_beam(Vector3(6 * side, 3, 0), Vector3(0.5, 6, 12.48), surface)
		_beam(Vector3(4 * side, 3, 6), Vector3(4, 6, 0.51), surface)
		_beam(Vector3(4 * side, 0.41, 6), Vector3(4, 0.83, 0.67), hue)
		_beam(Vector3(6 * side, 0.41, 0), Vector3(0.67, 0.83, 12.67), hue)
		var post := Vector3(side * 2.04, 0, 6.14)
		_rod(post, post + Vector3.UP * 4.65, 0.28, 0.25, hue, 6)
		_rod(post, post + Vector3.UP * 0.64, 0.36, 0.31, GOLD, 6)
		for edge: int in [-1, 1]:
			var corner := Vector3(side * 5.98, 0, edge * 5.98)
			_rod(corner, corner + Vector3.UP * 6.2, 0.56, 0.49, LAVENDER, 8)
			_rod(corner + Vector3.UP * 5.23, corner + Vector3.UP * 5.72, 0.52, 0.74, GOLD)
		_window(Vector3(side * 3.99, 2.9, 6.28), Vector3.BACK, hue)
		_window(Vector3(side * 3.99, 2.9, 5.72), Vector3.FORWARD, hue)
		for z: int in [-3, 2]:
			_window(Vector3(side * 6.28, 2.9, z), Vector3.RIGHT * side, hue)
			_window(Vector3(side * 5.72, 2.9, z), Vector3.LEFT * side, hue)
	_beam(Vector3(0, 4.7, 6.19), Vector3(4.37, 0.2, 0.39), GOLD)
	_spark(Vector3(0, 5.2, 6.29), 0.47, hue, 4)
	_beam(Vector3.UP * 5.96, Vector3(13.45, 0.53, 13.45), hue.darkened(0.28))
	_beam(Vector3.UP * 6.27, Vector3(13.58, 0.14, 13.58), GOLD)
	_roofline(index, hue)
	_circle(Vector3.UP * 0.021, 3.4, 3.4, hue)
	_circle(Vector3.UP * 0.03, 3.2, 0.1, GOLD)
	_spark(Vector3.UP * 0.04, 2.4, SUNLIGHT, 8, false)
	_workshop(index, hue)


func _window(at: Vector3, normal: Vector3, hue: Color) -> void:
	var half: Vector3 = normal.cross(Vector3.UP) * 1.04
	var edge := at + Vector3.DOWN * 1.43
	var top := at + Vector3.UP * 1.08
	var tip := top + Vector3.UP * 0.98
	_quad(edge - half, top - half, top + half, edge + half, INDIGO)
	_face(top - half, top + half, tip, hue)
	_rod(edge - half, edge + half, 0.13, 0.13, GOLD, 4)
	_rod(edge, tip, 0.055, 0.055, GOLD, 4)
	for side: int in [-1, 1]:
		var pane: Vector3 = at + half * side * 0.49 + normal * 0.038
		var cross: Vector3 = half * 0.36
		var peak := Vector3.UP * 1.26
		_quad(pane + peak, pane + cross, pane - peak, pane - cross, SUNLIGHT)


func _roofline(index: int, hue: Color) -> void:
	var rise: float = 10.48 + index % 3
	var stretch: float = 0 if index % 2 == 0 else 4.42
	var apex := Vector3.UP * rise
	for side: int in [-1, 1]:
		var hip := apex + Vector3.RIGHT * (side * stretch)
		var left := Vector3(-6.87, 6.37, side * 6.87)
		var right := Vector3(6.87, 6.37, side * 6.87)
		var ridge := Vector3.RIGHT * stretch
		_quad(left, right, apex + ridge, apex - ridge, hue)
		var eave := Vector3(side * 6.87, 6.37, 0)
		var flank := Vector3.BACK * 6.87
		_face(eave - flank, eave + flank, hip, hue.lightened(0.19))
		_rod(eave - flank, hip, 0.12, 0.12, GOLD, 4)
		_rod(eave + flank, hip, 0.12, 0.12, GOLD, 4)
		if side > 0 or stretch:
			_rod(hip, hip + Vector3.UP * 1.84, 0.37, 0, GOLD, 6)
			_ball(hip + Vector3.UP * 1.22, Vector3.ONE * 0.36, SUNLIGHT, 6, 3)
	if stretch:
		_rod(apex + Vector3.LEFT * stretch, apex + Vector3.RIGHT * stretch, 0.16, 0.16, GOLD, 6)
	var chimney := Vector3(-3.2, rise - 0.75, -3.2)
	_beam(chimney, Vector3(1.34, 3.92, 1.34), PORCELAIN)
	_beam(chimney + Vector3.UP * 1.82, Vector3(1.69, 0.4, 1.69), hue)


func _workshop(index: int, hue: Color) -> void:
	var desk := Vector3(0, 1.04, -4.85)
	_beam(desk + Vector3.DOWN * 0.5, Vector3(7.7, 1.11, 1.4), hue.darkened(0.38))
	_beam(desk + Vector3.UP * 0.11, Vector3(8, 0.14, 1.68), GOLD)
	var top := desk + Vector3.UP * 0.18
	_beam(top + Vector3(0, 2.6, -0.83), Vector3(6.7, 3.55, 0.1), hue)
	_spark(top + Vector3(0, 3.27, -0.72), 0.84, SUNLIGHT)
	match index:
		0:
			# Brass pipes and two octaves of ivory keys.
			for i: int in range(-6, 7):
				var root := top + Vector3(i * 0.44, 0, -0.34)
				var high := root + Vector3.UP * (0.9 + absf(i) * 0.44)
				_rod(root, high, 0.16, 0.18, GOLD, 6)
				_rod(high, high + Vector3.UP * 0.18, 0.24, 0.26, SUNLIGHT, 6)
				_beam(root + Vector3.BACK * 0.68, Vector3(0.41, 0.25, 0.71), MILK)
				if i % 3:
					_beam(root + Vector3(0.2, 0.23, 0.47), Vector3(0.18, 0.22, 0.49), IRON)
		1:
			for i: int in range(6):
				var base := top + Vector3(i * 1.13 - 2.85, 0, 0)
				var high := base + Vector3.UP * (2.31 + sin(i))
				_rod(base, high, 0.47, 0.47, GEMS[i])
				_rod(high, high + Vector3.UP * 0.12, 0.51, 0.51, GOLD)
				_rod(high, high + Vector3.UP * 0.34, 0.14, 0.14, OAK)
		2:
			var axis := top + Vector3.UP * 1.3
			_rod(top, axis, 0.55, 0.19, GOLD)
			_ball(axis, Vector3.ONE, COBALT, 12, 6)
			_circle(axis, 1.14, 0.09, GOLD, true)
			_circle(axis, 1.71, 0.08, SUNLIGHT, true)
			_ball(axis + Vector3.LEFT * 1.71, Vector3.ONE * 0.34, FROST)
		3:
			for row: int in range(3):
				var shelf := top + Vector3.UP * row
				_beam(shelf, Vector3(7.32, 0.13, 1.29), BRASS)
				for i: int in range(-9, 10):
					var size := Vector3(0.34, 0.79 + 0.13 * cos(i + row), 0.88)
					_beam(shelf + Vector3(i * 0.38, size.y / 2, 0), size, GEMS[(i + 9 + row) % 6])
		4:
			for i: int in range(6):
				var pot := top + Vector3(i * 1.18 - 2.9, 0, 0)
				_rod(pot, pot + Vector3.UP * 0.67, 0.26, 0.48, BRASS)
				var flower := pot + Vector3.UP * (1.84 + sin(i) * 0.46)
				_rod(pot, flower, 0.08, 0.061, LEAF)
				_ball(flower, Vector3.ONE * 0.46, GEMS[i], 6, 3)
		5:
			for i: int in range(-2, 3):
				var plate := top + Vector3(i * 1.51, 0, 0)
				_rod(plate, plate + Vector3.UP * 0.16, 0.41, 0.73, MILK)
				var cake := plate + Vector3.UP * (0.58 if i % 2 else 1.0)
				_rod(plate + Vector3.UP * 0.16, cake, 0.52, 0.52, BRASS)
				_rod(cake, cake + Vector3.UP * 0.18, 0.56, 0.58, SHELL if i % 2 else NACRE)
				_ball(cake + Vector3.UP * 0.27, Vector3.ONE * 0.16, GEMS[i + 2], 6, 3)
		_:
			for i: int in range(-1, 2):
				var base := top + Vector3(i * 2.1, 0, 0)
				var high := base + Vector3.UP * (1.83 if i == 0 else 1.28)
				var tint: Color = [GOLD, LAVENDER, BRASS][absi(i) + (1 if i > 0 else 0)]
				_rod(base, base + Vector3.UP * 0.31, 0.67, 0.19, tint)
				_rod(base + Vector3.UP * 0.31, high, 0.17, 0.25, tint)
				_rod(high, high + Vector3.UP * 0.65, 0.31, 0.83, tint)
				_circle(high + Vector3.UP * 0.05, 0.91, 0.09, tint, true)
