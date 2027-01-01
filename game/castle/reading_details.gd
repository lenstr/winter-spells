class_name ReadingDetails
extends RefCounted

## Both corners face the centre. The desk, stool and everything on the
## desktop share a single mesh, including each room's different stationery.
const Exhibits = preload("res://game/castle/hour_art_exhibits.gd")
const WALNUT := Color("572936")
const VELVET := Color("b63050")
const INDIGO := Color("273260")
const HONEY := Color("ffd783")
const JADE := Color("31aa95")
const PAPER := Color("ffedc9")


static func build(parent: Node3D, index: int) -> void:
	var feature: Array[Callable] = [_flowers, _globe, _press, _castle, _telescope, _piano]
	var main: MeshInstance3D = NorthArt.make(parent, "reading/display%d" % index, feature[index])
	main.position = Vector3(-3.9, 0, -3.9)
	main.rotation.y = PI / 4
	var other: MeshInstance3D
	if index < 3:
		var draw := func(art: NorthArt) -> void: _desk(art, index)
		other = NorthArt.make(parent, "reading/desk%d" % index, draw)
	elif index == 3:
		other = NorthArt.make(parent, "reading/armchair", _armchair)
	else:
		# Tabletop editions of the orrery and harp from the clock galleries.
		var piece: int = 17 if index == 4 else 11
		var draw := func(art: NorthArt) -> void: Exhibits.draw(art, piece)
		other = NorthArt.make(parent, "hourpiece%d" % piece, draw)
		other.scale = Vector3.ONE * 0.53
	other.position = Vector3(3.9, 0, 3.9)
	other.rotation.y = PI * 1.25
	if index == 4 and other.is_inside_tree():
		var orbit: Tween = other.create_tween().set_loops()
		orbit.tween_property(other, "rotation:y", TAU, 26.0).as_relative()


static func _stool(a: NorthArt, at: Vector3) -> void:
	a._rod(at, at + Vector3.UP * 0.09, 0.34, 0.24, WALNUT)
	a._rod(at, at + Vector3.UP * 0.5, 0.09, 0.16, a.BRASS)
	a._rod(at + Vector3.UP * 0.47, at + Vector3.UP * 0.52, 0.32, 0.37, a.GOLD)
	a._ball(at + Vector3.UP * 0.55, Vector3(0.39, 0.12, 0.39), VELVET, 10, 4)


static func _desk(a: NorthArt, index: int) -> void:
	for side: int in [-1, 1]:
		var leg := Vector3(side * 0.76, 0.44, -0.29)
		a._beam(leg, Vector3(0.13, 0.88, 0.83), WALNUT)
		a._beam(leg + Vector3.DOWN * 0.3, Vector3(0.14, 0.06, 0.86), a.GOLD)
	a._beam(Vector3(0, 0.9, -0.29), Vector3(1.86, 0.16, 0.93), a.OAK)
	a._beam(Vector3(0, 0.89, -0.29), Vector3(1.87, 0.03, 0.94), a.GOLD)
	_stool(a, Vector3.BACK * 0.73)
	var surface := Vector3(0, 0.98, -0.29)
	if index == 1:
		_map(a, surface)
		return
	var folio: Vector3 = surface + Vector3.LEFT * 0.25
	_book(a, folio, 0.49)
	if index == 0:
		var stem: Vector3 = folio + Vector3(0.12, 0.11, 0.23)
		var tip := stem + Vector3(0.26, 0.1, -0.42)
		a._leaf(stem, tip, Vector3(0.1, 0.02, 0.08), Vector3.UP * 0.06, a.LEAF)
		var pot := surface + Vector3.RIGHT * 0.58
		a._rod(pot, pot + Vector3.UP * 0.26, 0.14, 0.21, VELVET)
		a._rod(pot + Vector3.UP * 0.26, pot + Vector3.UP * 0.31, 0.22, 0.22, HONEY)
		a._rod(pot + Vector3.UP * 0.31, pot + Vector3.UP * 0.32, 0.22, 0, WALNUT)
		_flower(a, pot + Vector3.UP * 0.29, 0.76, HONEY)
	else:
		_quill(a, surface + Vector3.RIGHT * 0.58)


static func _book(a: NorthArt, at: Vector3, width: float) -> void:
	a._beam(at + Vector3.UP * 0.04, Vector3(width * 2.1, 0.08, width * 1.33), VELVET)
	var fold: Vector3 = at + Vector3.UP * 0.09
	var end: Vector3 = Vector3.BACK * width * 0.63
	for side: int in [-1, 1]:
		var edge := Vector3(side * width, width * 0.23, 0)
		a._quad(fold - end, fold + end, fold + edge + end, fold + edge - end, PAPER)
		a._face(fold + end, fold + edge + end, fold + end + Vector3.RIGHT * side * width, HONEY)
		for i: int in range(-2, 3):
			var start: Vector3 = fold + end * i * 0.33 + Vector3.UP * 0.008
			a._rod(start + edge * 0.18, start + edge * 0.83, 0.009, 0.009, a.OAK, 3)


static func _flower(a: NorthArt, at: Vector3, height: float, color: Color) -> void:
	var bud := at + Vector3.UP * height
	a._rod(at, bud, 0.034, 0.018, a.MOSS, 5)
	for side: int in [-1, 1]:
		var base: Vector3 = at.lerp(bud, 0.27 if side < 0 else 0.47)
		var tip: Vector3 = base + Vector3(side * 0.34, 0.18, 0.12)
		a._leaf(base, tip, Vector3.BACK * 0.16, Vector3.UP * 0.21, JADE)
	for i: int in range(7):
		var turn := Basis(Vector3.BACK, TAU * i / 7)
		a._leaf(bud, bud + turn.y * 0.29, turn.x * 0.084, Vector3.BACK * 0.1, color)
	a._ball(bud + Vector3.BACK * 0.06, Vector3.ONE * 0.098, a.GOLD, 7, 4)


static func _flowers(a: NorthArt) -> void:
	for i: int in [-1, 0, 1]:
		var base := Vector3(i * 0.68, 0, 0.26 if i else -0.28)
		var rim: Vector3 = base + Vector3.UP * (0.72 if i else 1.18)
		a._rod(base, rim, 0.22, 0.42, a.MOSS, 10)
		a._rod(rim - Vector3.UP * 0.09, rim, 0.45, 0.45, a.GOLD, 10)
		a._rod(rim, rim + Vector3.UP * 0.01, 0.45, 0, WALNUT, 10)
		_flower(a, rim, 0.84 + i * 0.13, VELVET if i else HONEY)
		for leaf: int in range(6):
			var turn := Basis(Vector3.UP, leaf * TAU / 6)
			var tip: Vector3 = rim + turn.z * 0.5 + Vector3.UP * 0.24
			a._leaf(rim, tip, turn.x * 0.14, Vector3.UP * 0.4, a.LEAF)


static func _globe(a: NorthArt) -> void:
	var centre := Vector3.UP * 1.65
	a._rod(Vector3.ZERO, Vector3.UP * 0.22, 0.69, 0.28, WALNUT, 12)
	a._rod(Vector3.UP * 0.22, Vector3.UP * 0.85, 0.28, 0.08, a.GOLD)
	a._ring(centre, Basis(Vector3.BACK, 0.42), 0.86, 0.048, a.GOLD)
	a._ball(centre, Vector3.ONE * 0.75, Color("3973a9"), 20, 12)
	# Raised islands on the two halves of the sea.
	for i: int in range(12):
		var axis := Basis(Vector3.UP, i * 2.4) * Basis(Vector3.RIGHT, 0.71 * sin(i * 1.67))
		var cape: Vector3 = centre + axis.z * 0.78
		for k: int in range(7):
			var first := axis * Basis(Vector3.BACK, TAU * k / 7)
			var last := axis * Basis(Vector3.BACK, TAU * (k + 1) / 7)
			var start: Vector3 = axis.z + first.x * (0.36 + 0.15 * sin(k * i))
			var end: Vector3 = axis.z + last.x * (0.36 + 0.15 * sin((k + 1) % 7 * i))
			a._face(cape, centre + start.normalized() * 0.77, centre + end.normalized() * 0.77, JADE)
	var equator := Basis(Vector3.BACK, 0.42) * Basis(Vector3.RIGHT, PI / 2)
	a._ring(centre, equator, 0.78, 0.017, HONEY)


static func _map(a: NorthArt, at: Vector3) -> void:
	a._beam(at + Vector3.UP * 0.014, Vector3(1.4, 0.028, 0.66), PAPER)
	for side: int in [-1, 1]:
		var mid: Vector3 = at + Vector3(side * 0.71, 0.085, 0)
		a._rod(mid - Vector3.BACK * 0.36, mid + Vector3.BACK * 0.36, 0.085, 0.085, HONEY)
	var last: Vector3 = at + Vector3(-0.49, 0.044, 0.19)
	for i: int in range(5):
		var pin := at + Vector3(-0.26 + 0.18 * i, 0.044, 0.18 * cos(4.0 * i))
		a._rod(last, pin, 0.014, 0.014, VELVET, 4)
		a._ball(pin, Vector3.ONE * 0.035, VELVET, 5, 3)
		last = pin
	a._star(at + Vector3(-0.47, 0.04, -0.16), Basis(Vector3.RIGHT, PI / 2), 0.14, INDIGO)


static func _quill(a: NorthArt, at: Vector3) -> void:
	a._ball(at + Vector3.UP * 0.16, Vector3(0.22, 0.18, 0.22), INDIGO)
	a._rod(at + Vector3.UP * 0.26, at + Vector3.UP * 0.35, 0.1, 0.12, a.GOLD)
	var tip := at + Vector3(0.46, 1.47, 0)
	a._rod(at + Vector3.UP * 0.3, tip, 0.026, 0.01, a.GOLD, 5)
	var base := at + Vector3(0.09, 0.53, 0)
	a._leaf(base, tip, Vector3(0.2, -0.09, 0), Vector3.BACK * 0.12, JADE)
	for i: int in range(6):
		var shaft: Vector3 = base.lerp(tip, 0.11 * i) + Vector3.BACK * 0.1
		a._rod(shaft, shaft + Vector3(0.17, 0.1, -0.037), 0.012, 0, HONEY, 4)


static func _press(a: NorthArt) -> void:
	for side: int in [-1, 1]:
		a._beam(Vector3(side * 0.73, 1.04, 0), Vector3(0.19, 2.08, 0.28), WALNUT)
		a._beam(Vector3(side * 0.73, 0.08, 0), Vector3(0.3, 0.16, 1.12), a.OAK)
	a._beam(Vector3.UP * 1.96, Vector3(1.84, 0.24, 0.38), a.OAK)
	a._beam(Vector3.UP * 0.7, Vector3(1.47, 0.16, 1.0), a.OAK)
	for i: int in range(3):
		var tome := Vector3(0, 0.85 + 0.14 * i, 0.04)
		a._beam(tome, Vector3(1.08, 0.14, 0.85), INDIGO if i % 2 else VELVET)
		a._beam(tome + Vector3.BACK * 0.02, Vector3(1.03, 0.082, 0.85), PAPER)
	a._beam(Vector3.UP * 1.26, Vector3(1.21, 0.12, 1.0), WALNUT)
	a._rod(Vector3.UP * 1.31, Vector3.UP * 2.51, 0.123, 0.123, a.BRASS)
	for i: int in range(4):
		var thread := Vector3.UP * (1.39 + 0.13 * i)
		a._rod(thread, thread + Vector3.UP * 0.05, 0.154, 0.154, HONEY)
	var handle := Vector3.UP * 2.32
	a._rod(handle - Vector3.RIGHT * 0.6, handle + Vector3.RIGHT * 0.6, 0.05, 0.05, a.OAK)
	for side: int in [-1, 1]:
		a._ball(handle + Vector3.RIGHT * 0.6 * side, Vector3.ONE * 0.11, a.GOLD, 8, 4)


static func _castle(a: NorthArt) -> void:
	a._rod(Vector3.ZERO, Vector3.UP * 0.76, 0.55, 0.27, INDIGO)
	a._rod(Vector3.UP * 0.76, Vector3.UP * 0.89, 0.27, 0.79, a.GOLD)
	_book(a, Vector3.UP * 0.89, 0.93)
	a._beam(Vector3.UP * 1.34, Vector3(1.17, 0.54, 0.42), a.SHELL)
	a._beam(Vector3(0, 1.27, 0.23), Vector3(0.29, 0.47, 0.08), WALNUT)
	for side: int in [-1, 0, 1]:
		var at := Vector3(side * 0.57, 1.13, 0.13 if side else -0.2)
		var top := at + Vector3.UP * (0.71 if side else 1.18)
		var spire := top + Vector3.UP * 0.62
		a._rod(at, top, 0.23, 0.23, PAPER)
		a._beam(top + Vector3(0, -0.23, 0.23), Vector3(0.12, 0.21, 0.07), INDIGO)
		a._rod(top, spire, 0.34, 0, INDIGO)
		a._rod(top, top + Vector3.UP * 0.045, 0.36, 0.34, a.GOLD)
		a._rod(spire, spire + Vector3.UP * 0.29, 0.018, 0.018, a.GOLD, 4)
		var flag := spire + Vector3(0.32, 0.2, 0)
		a._face(spire + Vector3.UP * 0.11, spire + Vector3.UP * 0.29, flag, VELVET)


static func _armchair(a: NorthArt) -> void:
	a._beam(Vector3(0, 0.32, -0.1), Vector3(1.4, 0.64, 1.26), WALNUT)
	a._beam(Vector3(0, 0.17, -0.1), Vector3(1.42, 0.05, 1.28), a.GOLD)
	a._ball(Vector3(0, 1.13, -0.53), Vector3(0.86, 1.13, 0.28), VELVET)
	a._ball(Vector3(0, 0.69, -0.02), Vector3(0.78, 0.21, 0.69), VELVET)
	for side: int in [-1, 1]:
		var arm := Vector3(side * 0.75, 0.92, 0)
		a._ball(arm, Vector3(0.22, 0.31, 0.72), VELVET)
		a._star(arm + Vector3.BACK * 0.728, Basis.IDENTITY, 0.15, HONEY)
		for row: int in range(2):
			var button := Vector3(side * 0.23, 1.31 + row * 0.34, -0.27)
			a._ball(button, Vector3.ONE * 0.045, HONEY, 6, 3)
	_book(a, Vector3(0, 0.89, 0.28), 0.54)


static func _telescope(a: NorthArt) -> void:
	var mount := Vector3.UP * 1.7
	for i: int in range(3):
		var foot := Vector3.BACK.rotated(Vector3.UP, TAU * i / 3) * 0.93
		a._rod(foot, mount, 0.059, 0.091, a.OAK, 6)
		a._rod(foot, foot.lerp(mount, 0.14), 0.068, 0.077, a.GOLD, 6)
	a._ball(mount, Vector3.ONE * 0.19, a.GOLD)
	var axis := Vector3(0.81, 0.54, 0.22).normalized()
	var barrel := mount + Vector3.UP * 0.21
	var lens := barrel + axis * 1.14
	var eye := barrel - axis * 0.7
	a._rod(eye - axis * 0.42, eye, 0.096, 0.14, a.GOLD)
	a._rod(eye, lens, 0.18, 0.32, INDIGO, 12)
	a._rod(eye, eye + axis * 0.14, 0.2, 0.216, a.GOLD, 12)
	a._rod(lens - axis * 0.18, lens, 0.35, 0.36, a.GOLD, 12)
	a._rod(lens, lens + axis * 0.066, 0.33, 0, a.ICE, 12)
	for i: int in range(3):
		var ring: Vector3 = barrel + axis * (0.04 + i * 0.15)
		a._rod(ring, ring + axis * 0.042, 0.27, 0.27, a.BRASS, 12)


static func _piano(a: NorthArt) -> void:
	_stool(a, Vector3.BACK * 0.88)
	for side: int in [-1, 1]:
		var leg := Vector3(side * 0.82, 0.91, 0.19)
		a._rod(leg, Vector3(leg.x, 0, leg.z), 0.1, 0.05, INDIGO)
	a._rod(Vector3(0, 0.91, -0.8), Vector3(0, 0, -0.8), 0.1, 0.05, INDIGO)
	a._beam(Vector3(0, 0.94, 0.008), Vector3(1.98, 0.21, 0.86), INDIGO)
	a._ball(Vector3(0, 0.98, -0.53), Vector3(0.93, 0.18, 0.61), INDIGO, 12, 4)
	a._beam(Vector3(0, 0.91, 0.44), Vector3(1.98, 0.049, 0.013), a.GOLD)
	a._beam(Vector3(0, 0.55, 0.11), Vector3(0.31, 0.67, 0.11), INDIGO)
	for pedal: int in [-1, 0, 1]:
		a._beam(Vector3(0.105 * pedal, 0.23, 0.23), Vector3(0.061, 0.042, 0.25), a.GOLD)
	for i: int in range(21):
		var key := Vector3((i - 10) * 0.09, 1.065, 0.27)
		a._beam(key, Vector3(0.082, 0.057, 0.35), PAPER)
		if i % 7 not in [2, 6]:
			a._beam(key + Vector3(0.045, 0.051, -0.079), Vector3(0.048, 0.049, 0.19), a.IRON)
	var hinge := Vector3(-0.94, 1.09, 0.05)
	var lifted := Vector3(0.74, 2.16, 0.05)
	a._quad(hinge, lifted, lifted + Vector3.FORWARD * 0.8, hinge + Vector3.FORWARD * 0.8, INDIGO)
	a._rod(hinge, lifted, 0.039, 0.039, a.GOLD)
	a._rod(Vector3(0.61, 1.03, 0.04), lifted, 0.024, 0.024, a.GOLD, 6)
	for i: int in range(7):
		var start := Vector3(-0.64 + i * 0.19, 1.16, -0.04)
		a._rod(start, start + Vector3.FORWARD * 0.72, 0.01, 0.01, a.GOLD, 4)
