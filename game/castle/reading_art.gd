class_name ReadingArt
extends RefCounted

## Every hanging shares the same mesh and lighting, including the one
## you can walk through. From the entrance, the arches frame the moon.
const EDGES: Array[int] = [NorthPlan.NORTH, NorthPlan.WEST, NorthPlan.SOUTH, NorthPlan.EAST]
const OAK := Color("502736")
const CHERRY := Color("904935")
const INK := Color("291d32")
const BRASS := Color("c58447")
const GOLD := Color("f5c773")
const PAPER := Color("fff0be")
const BLUE := Color("234876")
const VOLUMES: Array[Color] = [
	Color("ac4962"), Color("375076"), Color("2c7468"), Color("b76b37"),
	Color("813b52"), Color("537c90"), Color("d9965b"), Color("815382")
]
const VELVET: Array[Color] = [
	Color("22685a"), Color("255588"), Color("963e48"),
	Color("823872"), Color("39387b"), Color("207084")
]
const FLOOR := Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP)


static func build(parent: Node3D, index: int, doors: int) -> void:
	NorthArt.make(parent, "reading/wood", _wood)
	for side: int in range(4):
		var opened: bool = bool(doors & EDGES[side])
		var window: bool = index == ReadingRooms.OBSERVATORY and EDGES[side] == NorthPlan.NORTH
		var key: String = "reading/arch" if opened else "reading/banner"
		if window:
			key = "reading/transom"
		var draw := func(a: NorthArt) -> void: _wall(a, opened, window)
		var wall: MeshInstance3D = NorthArt.make(parent, key, draw, true)
		wall.rotation.y = side * PI / 2
		if window:
			var night := func(a: NorthArt) -> void: HourArt._window(a, 3, -1, 0)
			var sky: MeshInstance3D = NorthArt.make(wall, "reading/moon", night, true)
			sky.scale = Vector3.ONE * 0.78
			sky.position = Vector3(0, -0.31, 1.26)
	var decorate := func(a: NorthArt) -> void:
		_rug(a, index)
		_pendants(a, VELVET[index])
	NorthArt.make(parent, "reading/trim%d" % index, decorate, true)
	var light := OmniLight3D.new()
	light.position.y = 4.35
	light.light_color = Color("ffe4c5")
	light.light_energy = 1.55
	light.omni_range = 9.0
	parent.add_child(light)


static func _wood(a: NorthArt) -> void:
	a._beam(Vector3.DOWN * 0.1, Vector3(12, 0.2, 12), OAK)
	a._beam(Vector3.UP * 6.1, Vector3(12, 0.2, 12), INK)
	for row: int in range(24):
		var z: float = -6.0 + row * 0.5
		var start: float = -6.0
		while start < 6:
			var width: float = 1.5 if row % 2 == 0 and start == -6 else 3.0
			var end: float = minf(start + width, 6)
			var corner := Vector3(start + 0.008, 0.005, z + 0.008)
			var across: Vector3 = Vector3.RIGHT * (end - start - 0.016)
			var back: Vector3 = Vector3.BACK * 0.484
			var grain: float = 0.13 + 0.06 * sin(row * 2.4 + start)
			a._quad(
				corner, corner + across, corner + across + back, corner + back,
				CHERRY.lightened(grain)
			)
			start = end
	for edge: int in range(4):
		var turn := Basis(Vector3.UP, edge * PI / 2)
		var corner := Vector3(5.61, 5.13, 5.61)
		var join := Vector3(3.21, 5.8, 3.21)
		a._rod(turn * corner, turn * join, 0.25, 0.12, CHERRY, 6)
		a._rod(turn * join, Vector3.UP * 5.92, 0.12, 0.062, GOLD, 6)


## North wall. The two halves of the arch meet at the shared boundary.
static func _wall(a: NorthArt, opened: bool, window: bool) -> void:
	for side: int in [-1, 1]:
		var base := Vector3(side * 3.85, 3, -5.91)
		a._beam(base, Vector3(4.3, 6, 0.18), OAK)
		_bookcase(a, side)
		var post := Vector3(side * 1.91, 0, -5.62)
		a._rod(post, post + Vector3.UP * 3.65, 0.2, 0.14, CHERRY)
		for y: float in [0.1, 0.33, 3.42, 3.62]:
			var ring: Vector3 = post + Vector3.UP * y
			a._rod(ring, ring + Vector3.UP * 0.08, 0.206, 0.2, GOLD)
		var plate := Vector3(side * 3.8, 5.12, -5.59)
		a._star(plate, Basis.IDENTITY, 0.36, GOLD)
		for offset: int in [-1, 1]:
			var centre: Vector3 = plate + Vector3.RIGHT * offset * 0.86
			a._beam(centre, Vector3(0.89, 0.026, 0.05), BRASS)
	a._beam(Vector3(0, 5.68, -5.66), Vector3(11.25, 0.31, 0.3), CHERRY)
	a._beam(Vector3(0, 5.54, -5.63), Vector3(11.21, 0.048, 0.37), GOLD)
	if opened:
		_arch(a)
	else:
		a._beam(Vector3(0, 3, -5.91), Vector3(3.4, 6, 0.18), OAK)
		a._beam(Vector3(0, 2.47, -5.79), Vector3(3.09, 4.82, 0.05), CHERRY)
		if not window:
			_banner(a)


## Most spines only need one painted face. Recess each row between solid
## shelves and vary the heights, bindings and gilt titles of the books.
static func _bookcase(a: NorthArt, side: int) -> void:
	var base := Vector3(side * 3.75, 0, -5.58)
	a._beam(base + Vector3.UP * 2.36, Vector3(3.24, 4.62, 0.07), INK)
	for offset: int in [-1, 1]:
		a._beam(base + Vector3(offset * 1.59, 2.31, 0), Vector3(0.15, 4.62, 0.39), CHERRY)
		a._beam(base + Vector3(offset * 1.59, 2.31, 0.2), Vector3(0.034, 4.62, 0.02), BRASS)
	a._beam(base + Vector3.UP * 0.27, Vector3(3.15, 0.54, 0.36), CHERRY)
	for slot: int in range(-1, 2):
		var drawer: Vector3 = base + Vector3(slot * 0.99, 0.27, 0.19)
		a._beam(drawer, Vector3(0.92, 0.36, 0.04), OAK)
		a._beam(drawer + Vector3.BACK * 0.024, Vector3(0.21, 0.13, 0.02), BRASS)
		a._beam(drawer + Vector3.BACK * 0.039, Vector3(0.14, 0.052, 0.016), GOLD)
	a._beam(base + Vector3.UP * 4.63, Vector3(3.32, 0.2, 0.43), BRASS)
	for row: int in range(7):
		var shelf: Vector3 = base + Vector3.UP * (0.56 + row * 0.57)
		a._beam(shelf, Vector3(3.1, 0.073, 0.41), CHERRY)
		var count: int = 13 + posmod(row + side, 4)
		var step: float = 3.01 / count
		for i: int in range(count):
			var seed: int = row * 19 + i * 5 + side * 4
			var spine: Vector3 = shelf + Vector3((i + 0.5) * step - 1.505, 0.036, 0.11)
			var across: Vector3 = Vector3.RIGHT * step * 0.45
			var head: Vector3 = spine + Vector3.UP * (0.425 + 0.065 * sin(seed * 1.48))
			var tint: Color = VOLUMES[posmod(seed, VOLUMES.size())]
			a._quad(spine - across, spine + across, head + across, head - across, tint)
			if seed % 3 != 0:
				var label: Vector3 = head + Vector3(0, -0.084, 0.008)
				var ink: Vector3 = across * 0.71
				var line: Vector3 = Vector3.UP * (0.026 if i % 2 else 0.051)
				a._quad(label - ink, label + ink, label + ink + line, label - ink + line, GOLD)


static func _arch(a: NorthArt) -> void:
	a._beam(Vector3(0, 5.5, -5.91), Vector3(3.4, 1, 0.18), OAK)
	var depth := Vector3.FORWARD * 0.18
	for side: int in [-1, 1]:
		var corner := Vector3(side * 1.7, 5, -5.82)
		var last := Vector3(side * 1.7, 3.65, -5.82)
		for i: int in range(1, 9):
			var angle: float = i * PI / 16
			var next := Vector3(side * 1.7 * cos(angle), 3.65 + 1.35 * sin(angle), -5.82)
			a._face(last, next, corner, OAK)
			a._quad(last, next, next + depth, last + depth, INK)
			var trim := Vector3(side * 0.078, 0.08, 0.11)
			a._rod(last + trim, next + trim, 0.095, 0.095, BRASS, 6)
			a._rod(last - depth, next - depth, 0.034, 0.034, GOLD, 4)
			last = next
	a._star(Vector3(0, 5.16, -5.54), Basis.IDENTITY, 0.31, PAPER)


static func _banner(a: NorthArt) -> void:
	var rod := Vector3(1.37, 4.32, -5.57)
	a._rod(rod, Vector3(-rod.x, rod.y, rod.z), 0.049, 0.049, BRASS)
	var top := Vector3(0, rod.y, rod.z)
	var left := Vector3(-1, 0.4, rod.z)
	for i: int in range(1, 21):
		var x: float = -1.0 + i * 0.1
		var right := Vector3(x, 0.12 + 0.28 * absf(x), rod.z + 0.043 * sin(i * PI / 2))
		var tint: Color = BLUE.lightened(0.044) if i % 4 in [0, 1] else BLUE
		a._quad(left, right, top + Vector3.RIGHT * right.x, top + Vector3.RIGHT * left.x, tint)
		a._rod(left, right, 0.023, 0.023, GOLD, 4)
		left = right
	var crest := Vector3(0, 2.31, -5.51)
	a._ring(crest, Basis.IDENTITY, 0.69, 0.021, GOLD)
	a._star(crest, Basis.IDENTITY, 0.62, GOLD)
	a._star(crest + Vector3.BACK * 0.01, Basis.IDENTITY, 0.34, PAPER)
	for side: int in [-1, 1]:
		a._ball(Vector3(rod.x * side, rod.y, rod.z), Vector3.ONE * 0.1, GOLD, 6, 3)
		for i: int in range(8):
			var at := Vector3(side * 0.86, 0.61 + i * 0.49, -5.51)
			a._star(at, Basis.IDENTITY, 0.07, GOLD)
		for i: int in range(3):
			var at: Vector3 = crest + Vector3.UP * side * (0.95 + i * 0.33)
			a._star(at, Basis.IDENTITY, 0.155 - i * 0.03, GOLD)


static func _rug(a: NorthArt, index: int) -> void:
	var fabric: Color = VELVET[index]
	var centre: Vector3 = Vector3.UP * 0.016
	for i: int in range(32):
		var ray := Vector3.FORWARD.rotated(Vector3.UP, i * TAU / 32)
		var next := ray.rotated(Vector3.UP, TAU / 32)
		var tone: Color = fabric if i % 2 else fabric.darkened(0.055)
		a._face(centre, centre + ray * 3, centre + next * 3, tone)
		for radius: float in [2.41, 2.85]:
			var edge: Vector3 = centre + Vector3.UP * 0.006
			a._quad(
				edge + ray * radius, edge + next * radius,
				edge + next * (radius + 0.042), edge + ray * (radius + 0.042), GOLD
			)
		var mid: Vector3 = centre + Vector3.UP * 0.007 + ray * 2.65
		var side: Vector3 = ray.cross(Vector3.UP) * (0.17 if i % 2 else 0.08)
		a._quad(mid - side, mid + ray * 0.13, mid + side, mid - ray * 0.13, PAPER)
	var stitch: Vector3 = centre + Vector3.UP * 0.009
	var petals: int = 5 + index
	var width: float = 0.92 * tan(PI / petals)
	for i: int in range(petals):
		var ray := Vector3.FORWARD.rotated(Vector3.UP, i * TAU / petals)
		var tip: Vector3 = stitch + ray * 2.18
		var side: Vector3 = ray.cross(Vector3.UP) * width
		a._leaf(stitch, tip, side, Vector3.UP * 0.012, GOLD)
		a._leaf(stitch + Vector3.UP * 0.009, tip - ray * 0.2, side * 0.76, Vector3.UP * 0.012, fabric)
	a._star(stitch + Vector3.UP * 0.035, FLOOR, 0.96, PAPER)


static func _pendants(a: NorthArt, fabric: Color) -> void:
	var crown := Vector3.UP * 5.34
	a._ring(crown, FLOOR, 1.65, 0.036, GOLD)
	for i: int in range(8):
		var top: Vector3 = crown + Vector3.FORWARD.rotated(Vector3.UP, i * TAU / 8) * 1.65
		var lamp: Vector3 = top + Vector3.DOWN * (0.64 if i % 2 else 0.96)
		if i % 2:
			a._rod(top, Vector3.UP * 5.97, 0.023, 0.023, BRASS, 4)
		a._rod(top, lamp, 0.017, 0.017, GOLD, 4)
		a._rod(lamp, lamp + Vector3.UP * 0.19, 0.22, 0.058, fabric, 6)
		a._rod(lamp, lamp + Vector3.DOWN * 0.29, 0.21, 0.095, PAPER, 6)
		a._rod(lamp + Vector3.DOWN * 0.29, lamp + Vector3.DOWN * 0.44, 0.1, 0.009, GOLD, 6)
