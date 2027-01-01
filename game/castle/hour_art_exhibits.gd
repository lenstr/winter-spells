extends RefCounted

## Each display faces local +Z, on a corner plinth just above the mosaic.
## A hall pairs its signature piece with a related one from another room.
const COMPANIONS: Array[int] = [5, 0, 3, 1, 6, 0, 4, 9, 5, 0, 13, 16, 11, 8, 19, 17, 13, 15, 13, 14]
const ROSE := Color("ea5267")
const SILK := Color("ffe9ab")
const AQUA := Color("42c6bb")
const INK := Color("282441")
const BLUE := Color("415999")
const VIOLET := Color("9661ba")
const TEAL := Color("1d6871")
const PAINT: Array[Color] = [ROSE, VIOLET, AQUA, SILK, BLUE]
const FLAT := Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP)
const MOVING: Array[int] = [1, 2, 3, 4, 5, 9]


class Mechanism:
	var mesh: MeshInstance3D
	var piece: int
	var phase: float

	func _init(part: MeshInstance3D, id: int, angle: float) -> void:
		mesh = part
		piece = id
		phase = angle
		turn(0)

	func turn(time: float) -> void:
		var beat: float = sin(time * 1.3 + phase)
		match piece:
			1, 3, 5:
				mesh.position.y = 0.21 * beat
				mesh.rotation.y = 0.23 * cos(time + phase)
			2:
				mesh.position = Vector3(0, 2.64, 0.87)
				mesh.rotation.z = 0.22 * sin(PI * time)
			4:
				mesh.position = Vector3(0, 3.52, 1.05)
				mesh.rotation.z = time * 0.64 + phase
			6, 13:
				mesh.position.y = 0.15 + 0.13 * beat
			9:
				mesh.position = Vector3(0.89 * beat, 2.77 + 0.64 * sin(time * 2.6), 0.74)
				mesh.rotation.z = 0.21 * cos(4 * time)
			17:
				mesh.rotation.y = time * 0.47 + phase


static func moving_part(a: NorthArt, piece: int) -> void:
	match piece:
		1:
			_notes(a)
		2:
			a._rod(Vector3.ZERO, Vector3.DOWN * 1.41, 0.045, 0.045, SILK)
			a._ball(Vector3.DOWN * 1.41, Vector3(0.35, 0.35, 0.14), a.GOLD)
		3:
			_envelopes(a)
		4:
			_vanes(a)
		5:
			_cranes(a)
		9:
			_bee(a)


static func draw(a: NorthArt, piece: int) -> void:
	match piece:
		0:
			_garden(a)
		1:
			_teapot(a)
		2:
			_clock(a)
		3:
			_post(a)
		4:
			_mill(a)
		5:
			_drum(a, 0.78, TEAL)
		6:
			_balloon(a)
		7:
			_stall(a)
		8:
			_studio(a)
		9:
			_hive(a)
		10:
			_stage(a)
		11:
			_harp(a)
		12:
			_balls(a)
		13:
			_lanterns(a)
		14:
			_boat(a)
		15:
			_quartz(a)
		16:
			_books(a)
		17:
			_orrery(a)
		18:
			_fir(a)
		19:
			_beacon(a)


static func _drum(a: NorthArt, height: float, color: Color) -> void:
	a._rod(Vector3.UP * 0.23, Vector3.UP * height, 1.16, 0.93, color, 12)
	a._rod(Vector3.UP * (height - 0.1), Vector3.UP * height, 1.05, 1.12, a.GOLD, 12)
	a._rod(Vector3.UP * height, Vector3.UP * (height + 0.01), 1.12, 0, a.BRASS, 12)


static func _garden(a: NorthArt) -> void:
	_drum(a, 1.05, TEAL)
	var base := Vector3.UP * 1.04
	for i: int in range(13):
		var axis := Basis(Vector3.UP, i * 2.4)
		var stem := base + axis.z * (1.42 if i < 6 else 0.77) + Vector3.UP * (0.32 + i * 0.24)
		a._leaf(base, stem, axis.x * 0.51, Vector3.UP * 0.96, AQUA if i % 2 == 0 else a.LEAF)
		if i % 2 == 0:
			a._ball(stem + Vector3.UP * 0.11, Vector3.ONE * 0.13, a.FROST, 5, 3)
	for i: int in range(3):
		var flower := Vector3(i - 1, 4.28 - absf(i - 1) * 1.31, 0.23)
		a._rod(base, flower, 0.08, 0.04, a.MOSS)
		for j: int in range(6):
			var petal := Basis(Vector3.BACK, j * PI / 3)
			a._leaf(flower, flower + petal.x * 0.63, petal.y * 0.22, Vector3.BACK * 0.25, ROSE)
		a._ball(flower, Vector3.ONE * 0.21, SILK, 6, 4)


static func _teapot(a: NorthArt) -> void:
	_drum(a, 1.2, ROSE)
	var at := Vector3.UP * 2.1
	a._ring(at + Vector3.LEFT * 0.99, Basis.IDENTITY, 0.6, 0.12, a.GOLD)
	a._ball(at, Vector3(1.17, 0.95, 1.17), a.NACRE, 12)
	a._ring(at, FLAT, 1.18, 0.055, TEAL)
	a._rod(Vector3(0.79, 1.91, 0), Vector3(1.4, 2.31, 0), 0.38, 0.18, TEAL)
	a._rod(Vector3(1.4, 2.31, 0), Vector3(1.72, 2.91, 0), 0.18, 0.26, a.GOLD)
	a._rod(Vector3.UP * 2.83, Vector3.UP * 3.19, 0.87, 0.13, TEAL)
	a._ball(Vector3.UP * 3.19, Vector3.ONE * 0.19, a.GOLD, 8, 4)


static func _notes(a: NorthArt) -> void:
	for i: int in range(3):
		var note := Vector3(1.36 - 0.49 * i, 3.53 + 0.49 * i, 0)
		var tip := note + Vector3(0.15, 0.51, 0)
		a._ball(note, Vector3(0.16, 0.09, 0.08), SILK, 6, 4)
		a._rod(note + Vector3.RIGHT * 0.11, tip, 0.025, 0.025, SILK)
		a._face(tip, tip + Vector3(0.26, -0.19, 0), tip + Vector3.DOWN * 0.22, SILK)


static func _clock(a: NorthArt) -> void:
	a._beam(Vector3.UP * 2.21, Vector3(1.78, 4, 1.32), a.OAK)
	a._beam(Vector3(0, 1.67, 0.68), Vector3(1.22, 2.24, 0.1), INK)
	for i: int in [-1, 1]:
		var leg := Vector3(i * 0.79, 0.36, 0.75)
		a._rod(leg, leg + Vector3.UP * 3.2, 0.14, 0.12, a.BRASS)
	for height: float in [0.35, 2.67, 4.75]:
		a._beam(Vector3.UP * height, Vector3(2.07, 0.18, 1.72), a.GOLD)
	var at := Vector3(0, 3.84, 0.86)
	a._ball(at, Vector3(1.14, 1.14, 0.16), BLUE)
	a._ring(at, Basis.IDENTITY, 1.15, 0.12, a.GOLD)
	at.z += 0.18
	for i: int in range(12):
		var ray := Vector3.UP.rotated(Vector3.BACK, i * PI / 6)
		a._rod(at + ray * 0.8, at + ray, 0.042, 0.042, SILK, 5)
	a._rod(at, at + Vector3(-0.54, 0.32, 0), 0.09, 0.04, a.GOLD)
	a._rod(at, at + Vector3(0.45, 0.68, 0), 0.066, 0.024, SILK)
	a._ball(at, Vector3.ONE * 0.12, ROSE, 6, 3)
	a._star(Vector3.UP * 5.42, Basis.IDENTITY, 0.47, SILK)


static func _post(a: NorthArt) -> void:
	_drum(a, 0.56, TEAL)
	a._beam(Vector3.UP * 1.96, Vector3(1.93, 2.86, 1.66), ROSE)
	a._ball(Vector3.UP * 3.29, Vector3(1.13, 0.67, 0.99), a.GOLD)
	a._beam(Vector3(0, 2.83, 0.84), Vector3(1.48, 0.22, 0.08), INK)
	a._star(Vector3(0, 1.69, 0.87), Basis.IDENTITY, 0.63, SILK)


static func _envelopes(a: NorthArt) -> void:
	for i: int in range(3):
		var middle := Vector3((i - 1) * 1.08, 4.99 - absf(i - 1) * 0.78, 0.5)
		var tilt := Basis(Vector3.BACK, (i - 1) * 0.36)
		var x := tilt.x * 0.58
		var y := tilt.y * 0.36
		a._quad(middle - x - y, middle + x - y, middle + x + y, middle - x + y, SILK)
		var top := middle + Vector3.BACK * 0.02
		a._face(top + y - x, top + y + x, top - y * 0.27, a.NACRE)
		a._ball(top, Vector3.ONE * 0.108, ROSE, 6, 3)


static func _mill(a: NorthArt) -> void:
	a._rod(Vector3.UP * 0.21, Vector3.UP * 3.75, 1.22, 0.71, SILK, 10)
	a._rod(Vector3.UP * 3.72, Vector3.UP * 5.11, 1.15, 0.02, TEAL, 10)
	a._beam(Vector3(0, 0.88, 1.09), Vector3(0.7, 1.36, 0.25), a.OAK)


static func _vanes(a: NorthArt) -> void:
	var hub := Vector3.ZERO
	for i: int in range(4):
		var vane := Basis(Vector3.BACK, 0.55 + i * PI / 2)
		a._rod(hub, hub + vane.x * 1.83, 0.09, 0.05, a.OAK)
		var foot := hub + vane.x * 0.48
		var tip := hub + vane.x * 1.8
		a._quad(foot, tip, tip + vane.y * 0.64, foot + vane.y * 0.29, AQUA)
	a._ball(hub, Vector3.ONE * 0.19, a.GOLD)


static func _cranes(a: NorthArt) -> void:
	for i: int in range(4):
		var bird := Vector3(0.56 * sin(i * 4.0), 1.58 + i * 1.19, 0)
		var tint: Color = a.NACRE if i % 2 else a.SHELL
		for side: int in [-1, 1]:
			var wing := bird + Vector3(side * 1.26, 0.62, -0.42)
			var fold := bird + Vector3(side * 0.44, 0, -0.71)
			var tail := bird + Vector3(0, 0.41, -1.14)
			a._face(bird, wing, fold, tint)
			a._face(bird, fold, tail, tint.darkened(0.17))
			var head := bird + Vector3(0, 0.48, 0.58)
			a._face(bird + Vector3.RIGHT * 0.28 * side, head, bird + Vector3.BACK * 0.34, SILK)
			a._face(head, head + Vector3.RIGHT * 0.13 * side, bird + Vector3.BACK * 0.95, ROSE)


static func _balloon(a: NorthArt) -> void:
	var contour: Array[Vector2] = [
		Vector2(0.47, -1.71), Vector2(1.36, -0.4), Vector2(1.38, 0.56),
		Vector2(0.89, 1.28), Vector2(0, 1.52)
	]
	a._beam(Vector3.UP * 0.87, Vector3(1.37, 0.87, 1.37), a.OAK)
	a._beam(Vector3.UP * 1.34, Vector3(1.44, 0.12, 1.44), a.GOLD)
	var middle := Vector3.UP * 4.19
	for i: int in range(12):
		var turn := Basis(Vector3.UP, i * PI / 6)
		var next := turn.rotated(Vector3.UP, PI / 6)
		if i % 3 == 0:
			a._rod(Vector3.UP * 1.31 + turn.z * 0.66, middle + turn.z * 1.13, 0.032, 0.032, a.GOLD, 5)
		for j: int in range(contour.size() - 1):
			var low := middle + Vector3.UP * contour[j].y
			var high := middle + Vector3.UP * contour[j + 1].y
			var tint: Color = SILK if i % 2 else ROSE if i % 4 else TEAL
			a._quad(
				low + turn.z * contour[j].x, high + turn.z * contour[j + 1].x,
				high + next.z * contour[j + 1].x, low + next.z * contour[j].x, tint
			)
	a._ring(middle + Vector3.DOWN * 0.41, FLAT, 1.36, 0.055, a.GOLD)


static func _stall(a: NorthArt) -> void:
	var fruit_colors: Array[Color] = [a.GOLD, ROSE, a.LEAF]
	a._beam(Vector3.UP * 0.84, Vector3(3.2, 1.23, 1.48), a.OAK)
	a._beam(Vector3.UP * 1.51, Vector3(3.32, 0.16, 1.52), a.BRASS)
	for i: int in [-1, 1]:
		var base := Vector3(i * 1.48, 1.51, -0.42)
		a._rod(base, base + Vector3.UP * 2.53, 0.08, 0.08, a.OAK)
	for i: int in range(7):
		var at := Vector3((i - 3) * 0.48, 3.01, 0.75)
		var high := at + Vector3(0, 0.91, -1.54)
		var strip := Vector3.RIGHT * 0.24
		var tone: Color = SILK if i % 2 else ROSE
		a._quad(at + strip, high + strip, high - strip, at - strip, tone)
		a._face(at + strip, at - strip, at - Vector3.UP * 0.31, tone)
		for row: int in range(2):
			var fruit := Vector3(at.x, 1.79 + 0.12 * row, 0.41 - 0.55 * row)
			a._ball(fruit, Vector3.ONE * 0.24, fruit_colors[floori(i / 3.0)], 6, 4)


static func _studio(a: NorthArt) -> void:
	_drum(a, 1.32, BLUE)
	for i: int in range(5):
		var base := Vector3((i - 2) * 0.47, 1.37, 0.2 * (i % 2))
		var brush := Vector3((i - 2) * 0.22, 2.77 - 0.45 * (i % 2), 0)
		a._rod(base, base + brush, 0.08, 0.16, PAINT[i])
		a._rod(base + brush, base + brush * 1.13, 0.18, 0.24, a.GOLD)
		a._rod(base + brush * 1.13, base + brush * 1.39, 0.24, 0.012, PAINT[i])
	a._ball(Vector3(0, 1.57, 0.87), Vector3(1.34, 0.87, 0.13), SILK)
	for i: int in range(5):
		var point := Vector3((i - 2) * 0.46, 1.85 - 0.15 * absf(i - 2), 1.03)
		a._ball(point, Vector3(0.19, 0.22, 0.055), PAINT[i], 6, 4)


static func _hive(a: NorthArt) -> void:
	_drum(a, 0.85, TEAL)
	for i: int in range(7):
		var centre := Vector3.UP * 2.63
		if i != 0:
			centre += Vector3.UP.rotated(Vector3.BACK, i * PI / 3) * 1.18
		for edge: int in range(6):
			var left := Vector3.RIGHT.rotated(Vector3.BACK, edge * PI / 3)
			var right := left.rotated(Vector3.BACK, PI / 3)
			a._face(centre, centre + left * 0.67, centre + right * 0.67, a.BRASS if i % 2 else a.GOLD)
			a._rod(centre + left * 0.67, centre + right * 0.67, 0.054, 0.054, SILK, 5)


static func _bee(a: NorthArt) -> void:
	var at := Vector3.ZERO
	a._ball(at, Vector3(0.57, 0.36, 0.36), a.GOLD)
	for side: int in [-1, 1]:
		a._ball(at + Vector3(0.21 * side, 0, 0), Vector3(0.146, 0.37, 0.37), INK, 8, 4)
		a._ball(at + Vector3(0.26 * side, 0.44, -0.03), Vector3(0.25, 0.42, 0.09), a.FROST, 8, 4)


static func _stage(a: NorthArt) -> void:
	a._beam(Vector3.UP * 0.63, Vector3(3.42, 0.82, 1.55), a.BRASS)
	a._beam(Vector3.UP * 2.67, Vector3(3.21, 3.38, 0.18), SILK)
	for side: int in [-1, 1]:
		var drape := Vector3(side * 1.42, 2.36, 0.23)
		a._rod(drape, drape + Vector3.UP * 2.11, 0.19, 0.61, ROSE)
		a._rod(drape, drape + Vector3.DOWN * 1.38, 0.22, 0.41, ROSE)
		a._rod(drape, drape + Vector3.UP * 0.14, 0.25, 0.25, a.GOLD)
	a._beam(Vector3(0, 4.33, 0.22), Vector3(3.65, 0.32, 0.44), a.GOLD)
	a._star(Vector3(0, 4.55, 0.46), Basis.IDENTITY, 0.55, a.NACRE)
	# A shadow cat on the lit screen.
	a._ball(Vector3(0, 1.82, 0.14), Vector3(0.54, 0.89, 0.14), INK)
	a._ball(Vector3(0, 2.85, 0.16), Vector3(0.62, 0.54, 0.14), INK)
	for side: int in [-1, 1]:
		var ear := Vector3(0.32 * side, 3.14, 0.16)
		a._face(ear - Vector3.RIGHT * 0.26, ear + Vector3.RIGHT * 0.26, ear + Vector3(0.24 * side, 0.59, 0), INK)
		a._ball(Vector3(side * 0.21, 2.91, 0.33), Vector3(0.051, 0.1, 0.03), SILK, 6, 4)
	a._rod(Vector3(0.15, 1.18, 0.21), Vector3(0.85, 1.45, 0.24), 0.13, 0.1, INK)
	a._rod(Vector3(0.85, 1.45, 0.24), Vector3(0.98, 1.96, 0.22), 0.1, 0.071, INK)


static func _harp(a: NorthArt) -> void:
	_drum(a, 0.69, VIOLET)
	var foot := Vector3(-0.88, 0.7, 0)
	var crown := Vector3(-1.26, 4.58, 0)
	a._rod(foot, crown, 0.29, 0.12, a.GOLD)
	a._ball(crown, Vector3.ONE * 0.27, SILK)
	var last: Vector3 = crown
	for i: int in range(1, 13):
		var ratio: float = i / 12.0
		var point := Vector3(-1.26 + 2.49 * ratio, 4.58 - 0.56 * ratio - 0.46 * sin(ratio * PI), 0)
		var lower := foot.lerp(Vector3(1.23, 4.02, 0), ratio)
		a._rod(last, point, 0.13, 0.13, a.GOLD)
		if i < 12:
			a._rod(lower, point, 0.024, 0.024, AQUA if i % 3 == 0 else SILK, 4)
		last = point
	a._rod(foot, last, 0.42, 0.19, a.BRASS)
	a._ball(last, Vector3.ONE * 0.18, SILK)


static func _balls(a: NorthArt) -> void:
	_drum(a, 0.84, TEAL)
	a._rod(Vector3.UP * 0.82, Vector3.UP * 3.54, 0.17, 0.1, a.GOLD)
	a._ball(Vector3.UP * 4.11, Vector3.ONE * 0.66, a.NACRE)
	a._ring(Vector3.UP * 4.16, FLAT, 0.7, 0.08, a.GOLD)
	for i: int in range(8):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * PI / 4)
		var base := Vector3.UP * (2.12 if i % 2 else 1.84)
		var point := base + ray * 1.32 + Vector3.UP * (1.55 if i % 2 else 0.84)
		a._rod(base, point, 0.09, 0.06, a.GOLD, 6)
		a._rod(point, point + Vector3.UP * 0.37, 0.06, 0.22, a.BRASS)
		a._rod(point + Vector3.UP * 0.37, point + Vector3.UP * 0.93, 0.12, 0.09, SILK)
		a._rod(point + Vector3.UP * 0.93, point + Vector3.UP * 1.28, 0.11, 0, a.GOLD)


static func _lanterns(a: NorthArt) -> void:
	for i: int in range(3):
		var at := Vector3((i - 1) * 1.04, 4.47 - i * 0.85, 0)
		var top := at + Vector3.UP * 0.68
		var low := at + Vector3.DOWN * 0.68
		a._rod(top, Vector3(at.x, 7.16, 0), 0.027, 0.027, a.GOLD, 4)
		a._rod(low, at, 0.31, 0.57, ROSE if i % 2 else a.GOLD)
		a._rod(at, top, 0.57, 0.31, a.SHELL if i % 2 else SILK)
		for point: Vector3 in [top, low]:
			a._rod(point - Vector3.UP * 0.09, point + Vector3.UP * 0.09, 0.37, 0.37, TEAL)
		for k: int in range(6):
			var spoke := Vector3.BACK.rotated(Vector3.UP, k * PI / 3)
			a._rod(low + spoke * 0.31, at + spoke * 0.59, 0.023, 0.023, SILK, 4)
			a._rod(at + spoke * 0.59, top + spoke * 0.31, 0.023, 0.023, SILK, 4)
		a._rod(low, low - Vector3.UP * 0.68, 0.044, 0.13, ROSE, 6)


static func _boat(a: NorthArt) -> void:
	_drum(a, 0.81, TEAL)
	a._ball(Vector3.UP * 1.17, Vector3(1.76, 0.55, 0.79), a.OAK)
	a._beam(Vector3.UP * 1.51, Vector3(3.48, 0.17, 1.05), a.GOLD)
	a._rod(Vector3.UP * 1.54, Vector3.UP * 4.96, 0.071, 0.045, a.BRASS)
	a._face(Vector3.UP * 4.95, Vector3.UP * 4.39, Vector3(0.98, 4.59, 0), ROSE)
	for side: int in [-1, 1]:
		var corner := Vector3(0.1 * side, 1.88, 0)
		var top := Vector3(0.1 * side, 4.39 - (1 - side) * 0.32, 0)
		var end := Vector3(1.73 * side, 1.88, 0)
		var middle := (corner + top + end) / 3 + Vector3.BACK * 0.37
		var color: Color = SILK if side < 0 else a.FROST
		a._face(top, end, middle, color)
		a._face(top, middle, corner, color.darkened(0.07))
		a._face(middle, end, corner, color.darkened(0.16))
	for i: int in range(-2, 3):
		a._ball(Vector3(i * 0.51, 1.21, 0.79), Vector3.ONE * 0.093, SILK, 6, 4)


static func _quartz(a: NorthArt) -> void:
	_drum(a, 0.61, BLUE)
	for i: int in range(9):
		var axis := Basis(Vector3.UP, i * 2.4)
		var foot := Vector3.UP * 0.61 + axis.z * (0.32 if i > 5 else 0.78)
		var ray := Vector3.UP * (1.42 + i * 0.31) + axis.z * (0.53 if i < 6 else 0.31)
		a._rod(foot, foot + ray, 0.19, 0.32, PAINT[(i % 2) + 1], 5)
		a._rod(foot + ray, foot + ray * 1.18, 0.32, 0, a.FROST, 5)
		a._star(foot + ray + axis.z * 0.38, axis, 0.17, SILK)


static func _books(a: NorthArt) -> void:
	a._beam(Vector3.UP * 2.55, Vector3(3.01, 4.59, 0.41), INK)
	for row: int in range(4):
		var board := Vector3(0, 0.35 + row * 1.11, 0.18)
		a._beam(board, Vector3(3.33, 0.12, 1.08), a.BRASS)
		for i: int in range(8):
			var height: float = 0.64 + 0.26 * absf(sin(i * 1.7 + row))
			var spine := board + Vector3((i - 3.5) * 0.36, height / 2 + 0.064, 0.24)
			a._beam(spine, Vector3(0.32, height, 0.59), PAINT[(i + 2 * row) % PAINT.size()])
			a._beam(spine + Vector3.UP * 0.22, Vector3(0.33, 0.051, 0.62), a.GOLD)
	var hinge := Vector3(0, 4.91, 0.34)
	for side: int in [-1, 1]:
		var tip := hinge + Vector3(side * 1.2, 0.36, 0)
		var rise := Vector3(0, 0.86, -0.21)
		a._quad(hinge, tip, tip + rise, hinge + rise, SILK)
		for row: int in range(4):
			var line := hinge + rise * (0.21 + row * 0.17) + Vector3.BACK * 0.03
			a._rod(line + (tip - hinge) * 0.12, line + (tip - hinge) * 0.86, 0.02, 0.02, a.BRASS, 4)


static func _orrery(a: NorthArt) -> void:
	_drum(a, 0.92, BLUE)
	var heart := Vector3.UP * 2.82
	a._rod(Vector3.UP * 0.91, heart, 0.16, 0.08, a.GOLD)
	a._ball(heart, Vector3.ONE * 0.69, AQUA)
	a._star(heart + Vector3.BACK * 0.71, Basis.IDENTITY, 0.45, SILK)
	for i: int in range(3):
		var orbit := Basis(Vector3.UP, i * PI / 3) * Basis(Vector3.BACK, 0.43)
		a._ring(heart, orbit, 1.62, 0.047, a.GOLD)
		a._ball(heart + orbit.x * 1.62, Vector3.ONE * 0.26, PAINT[i], 6, 4)
		a._star(heart - orbit.x * 1.62, orbit, 0.31, SILK)


static func _fir(a: NorthArt) -> void:
	a._rod(Vector3.UP * 0.21, Vector3.UP * 1.36, 0.38, 0.25, a.OAK)
	for layer: int in range(4):
		var centre := Vector3.UP * (0.96 + layer * 1.01)
		var wide: float = 1.66 - layer * 0.24
		var peak := centre + Vector3.UP * 1.68
		a._rod(centre, peak, wide, 0, TEAL)
		a._rod(centre + Vector3.UP * 0.31, peak + Vector3.UP * 0.11, wide * 0.94, 0, a.FROST)
		for i: int in range(8):
			var point := centre + Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 8) * wide * 0.94
			a._ball(point, Vector3.ONE * 0.12, ROSE if i % 2 else a.GOLD, 5, 3)
	a._star(Vector3.UP * 5.94, Basis.IDENTITY, 0.52, SILK)


static func _beacon(a: NorthArt) -> void:
	for i: int in range(5):
		var at := Vector3.UP * (0.23 + i * 0.71)
		a._rod(at, at + Vector3.UP * 0.71, 1.11 - i * 0.111, 1.11 - (i + 1) * 0.111, a.NACRE if i % 2 else ROSE)
	var base := Vector3.UP * 3.76
	a._rod(base, base + Vector3.UP * 0.17, 0.72, 0.95, TEAL)
	a._rod(base + Vector3.UP * 0.17, base + Vector3.UP * 1.43, 0.61, 0.6, SILK)
	for i: int in range(6):
		var foot := base + Vector3.RIGHT.rotated(Vector3.UP, i * PI / 3) * 0.68
		a._rod(foot, foot + Vector3.UP * 1.42, 0.058, 0.058, a.GOLD, 5)
	a._rod(base + Vector3.UP * 1.41, base + Vector3.UP * 2.36, 0.99, 0, TEAL, 8)
	a._ball(base + Vector3.UP * 2.39, Vector3.ONE * 0.16, a.GOLD, 6, 4)
