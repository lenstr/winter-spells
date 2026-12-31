class_name NorthArt
extends FacetModel

## The floor, ribs and window tracery are shared by rooms of the same
## shape. The moving exhibit and the wall colours belong to each hall.
const SLATE: Color = Color("373653")
const PLUM: Color = Color("31243f")
const STONE: Color = Color("79718a")
const IVORY: Color = Color("ffddb1")
const PALETTE: Array[Color] = [
	Color("df8746"), Color("a3455c"), Color("73b9dd"), Color("ac8bef"),
	Color("4ca794"), Color("dd9965"), Color("709cf0"), Color("f5c55e")
]
static var _meshes: Dictionary[String, ArrayMesh] = {}
static var _finish: StandardMaterial3D
static var _gilding: StandardMaterial3D


static func make(parent: Node3D, key: String, draw: Callable, lit: bool = false) -> MeshInstance3D:
	if not _meshes.has(key):
		var art: NorthArt = NorthArt.new()
		art.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		draw.call(art)
		art.tool.generate_normals()
		_meshes[key] = art.tool.commit()
	if not _finish:
		_finish = FacetModel.paint(Color.WHITE, 0.045) as StandardMaterial3D
		_gilding = FacetModel.paint() as StandardMaterial3D
		_gilding.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var part: MeshInstance3D = MeshInstance3D.new()
	part.mesh = _meshes[key]
	part.material_override = _gilding if lit else _finish
	part.layers = PlanarReflection.INTERIOR
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(part)
	return part


func _ring(at: Vector3, axis: Basis, radius: float, thickness: float, tint: Color) -> void:
	var previous: Vector3 = at + axis.x * radius
	for k: int in range(1, 25):
		var angle: float = k * TAU / 24
		var point: Vector3 = at + (axis.x * cos(angle) + axis.y * sin(angle)) * radius
		_rod(previous, point, thickness, thickness, tint, 5)
		previous = point


func _star(at: Vector3, basis: Basis, size: float, tint: Color) -> void:
	for i: int in range(8):
		var a: float = TAU * i / 8.0
		var side: Vector3 = (basis.y * cos(a) - basis.x * sin(a)) * size * 0.16
		var ray: Vector3 = (basis.x * cos(a) + basis.y * sin(a)) * size
		var tip: Vector3 = at + ray * (1 if i % 2 == 0 else 0.65)
		_face(at - side, tip, at + side, tint)


func shell(hall: NorthPlan.Room) -> void:
	var span: Vector2 = hall.size
	_beam(Vector3.DOWN * 0.14, Vector3(span.x, 0.28, span.y), Color("56526b"))
	_beam(Vector3.UP * 8.13, Vector3(span.x, 0.26, span.y), PLUM)
	for wall: Rect2 in hall.walls:
		var mid: Vector2 = wall.get_center()
		_beam(Vector3(mid.x, 4, mid.y), Vector3(wall.size.x, 8, wall.size.y), SLATE)
		var inset: Vector2 = wall.size + Vector2(0.14, 0.14)
		_beam(Vector3(mid.x, 0.45, mid.y), Vector3(inset.x, 0.9, inset.y), PLUM)
		_beam(Vector3(mid.x, 0.94, mid.y), Vector3(inset.x, 0.09, inset.y), BRASS)
	var is_bridge: bool = hall.id == -3
	for edge: int in [NorthPlan.WEST, NorthPlan.EAST, NorthPlan.NORTH, NorthPlan.SOUTH]:
		var north_south: bool = edge in [NorthPlan.NORTH, NorthPlan.SOUTH]
		var normal: Vector3 = Vector3.BACK if north_south else Vector3.RIGHT
		if edge in [NorthPlan.NORTH, NorthPlan.WEST]:
			normal = -normal
		var along: Vector3 = normal.cross(Vector3.UP)
		var breadth: float = span.x if north_south else span.y
		var distance: float = (span.y if north_south else span.x) * 0.5
		var centre: Vector3 = normal * (distance - 0.17)
		if hall.doors & edge:
			var lintel: Vector3 = along.abs() * 3.6 + normal.abs() * 0.24 + Vector3.UP * 2.6
			_beam(normal * distance + Vector3.UP * 6.7, lintel, PLUM)
			_arch(centre, along, 1.8, 3.64, 1.8)
		if breadth < 9:
			continue
		var count: int = 12 if is_bridge else 4 if breadth > 15 else 2
		for i: int in range(count):
			var x: float = breadth * ((i + 0.5) / count - 0.5)
			if absf(x) < 3.08 and hall.doors & edge:
				continue
			_arch(centre + along * x, along, 1.22, 4.65, 1.7)
	# Ribbed barrel vaults, with a boss at each crown.
	var lengthwise: bool = span.x < span.y
	var cross: Vector3 = Vector3.RIGHT if lengthwise else Vector3.BACK
	var walk: Vector3 = Vector3.BACK if lengthwise else Vector3.RIGHT
	var radius: float = minf(span.x, span.y) * 0.5 - 0.32
	var length: float = maxf(span.x, span.y)
	var bays: int = maxi(1, roundi(length / 6))
	# An odd count puts a pillar in the middle of a side doorway.
	var entrances: int = NorthPlan.WEST | NorthPlan.EAST if lengthwise else NorthPlan.NORTH | NorthPlan.SOUTH
	if bays % 2 and hall.doors & entrances:
		bays += 1
	for i: int in range(bays):
		var base: Vector3 = walk * (length * ((i + 0.5) / bays - 0.5))
		_arch(base, cross, radius, 5.85, 1.98)
		_rod(base + Vector3.UP * 7.3, base + Vector3.UP * 7.87, 0.04, 0.32, GOLD)


func _arch(base: Vector3, along: Vector3, radius: float, height: float, lift: float) -> void:
	for sign_x: int in [-1, 1]:
		var bottom: Vector3 = base + sign_x * along * radius
		var top: Vector3 = bottom + Vector3.UP * height
		_rod(bottom, top, 0.16, 0.115, STONE, 6)
		_rod(bottom, bottom + Vector3.UP * 0.48, 0.27, 0.2, IRON)
		_rod(top - Vector3.UP * 0.21, top, 0.15, 0.27, BRASS)
		var last: Vector3 = top
		for j: int in range(1, 7):
			var t: float = j / 6.0
			var point: Vector3 = top - sign_x * along * radius * t * t + Vector3.UP * lift * t
			_rod(last, point, 0.105, 0.105, IVORY if j == 6 else STONE, 5)
			last = point


func windows(hall: NorthPlan.Room, tint: Color) -> void:
	for edge: int in [NorthPlan.WEST, NorthPlan.EAST, NorthPlan.NORTH, NorthPlan.SOUTH]:
		var vertical: bool = edge in [NorthPlan.NORTH, NorthPlan.SOUTH]
		var normal: Vector3 = Vector3.BACK if vertical else Vector3.RIGHT
		if edge in [NorthPlan.WEST, NorthPlan.NORTH]:
			normal = -normal
		var along: Vector3 = normal.cross(Vector3.UP)
		var span: float = hall.size.x if vertical else hall.size.y
		var gap: float = (hall.size.y if vertical else hall.size.x) * 0.5
		var centre: Vector3 = normal * (gap - 0.15)
		if hall.doors & edge:
			_star(centre + Vector3.UP * 6.27, Basis(along, Vector3.UP, -normal), 0.55, GOLD)
			_runner(normal * gap, along, tint)
		if span < 9:
			continue
		var count: int = 12 if hall.id == -3 else 4 if span > 15 else 2
		for i: int in range(count):
			var x: float = span * ((i + 0.5) / count - 0.5)
			if absf(x) < 3.08 and hall.doors & edge:
				continue
			var origin: Vector3 = centre + along * x
			for side: int in [-1, 1]:
				var foot: Vector3 = origin + Vector3.UP * 1.2 + along * 0.04 * side
				var wing: Vector3 = along * 1.05 * side
				var rise: Vector3 = Vector3.UP * 3.4
				var high: Vector3 = foot + rise
				var hue: Color = tint.lerp(Color("444894"), absf(sin(i * 5.7)) * 0.74)
				_quad(foot, high, high + wing, foot + wing, hue.darkened(0.48))
				_face(high, high + wing, high + Vector3.UP * 1.45, hue)
				for k: int in range(3):
					var mid: Vector3 = foot + wing * 0.5 + Vector3.UP * (0.57 + k * 1.09)
					var tip: Vector3 = Vector3.UP * 0.53
					_quad(mid + tip, mid + wing * 0.48, mid - tip, mid - wing * 0.48, hue.lightened(k * 0.15))
	# A compass rose covers the junction of the runners.
	var flat: Basis = Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP)
	var hub: Vector3 = Vector3.UP * 0.026
	var radius: float = minf(hall.size.x, hall.size.y) * 0.17
	for i: int in range(24):
		var a: Vector3 = Basis(Vector3.UP, i * TAU / 24) * Vector3.RIGHT
		var b: Vector3 = Basis(Vector3.UP, (i + 1) * TAU / 24) * Vector3.RIGHT
		_face(hub, hub + radius * a, hub + radius * b, tint.darkened(0.68 if i % 2 else 0.77))
	_ring(hub, flat, radius, 0.026, GOLD)
	_star(hub + Vector3.UP * 0.015, flat, radius * 0.93, tint.lightened(0.4))


func _runner(exit: Vector3, along: Vector3, tint: Color) -> void:
	var base: Vector3 = Vector3.UP * (0.008 if exit.x else 0.012)
	var border: Vector3 = along * 1.31
	var cloth: Color = tint.darkened(0.67)
	_quad(base - border, base + border, base + border + exit, base - border + exit, cloth)
	for side: int in [-1, 1]:
		var line: Vector3 = base + Vector3.UP * 0.005 + along * side * 1.19
		var edge: Vector3 = along * side * 0.044
		_quad(line, line + edge, line + edge + exit, line + exit, GOLD)
		var ray: Vector3 = exit.normalized() * 0.16
		var leaf: Vector3 = along * 0.072
		for i: int in range(2, floori(exit.length())):
			var centre: Vector3 = line - along * side * 0.16 + exit.normalized() * (i + 0.5)
			_quad(centre + ray, centre + leaf, centre - ray, centre - leaf, tint)


## The three treasuries and the first key each have their own relic.
func relic(slot: int) -> void:
	match slot:
		0:
			_spinning_wheel()
		1:
			exhibit(0, PALETTE[0])
			for i: int in range(12):
				var arm: Vector3 = Vector3.RIGHT.rotated(Vector3.BACK, i * TAU / 12)
				_rod(arm * 1.01, arm * 1.16, 0.125, 0.09, BRASS, 6)
			_ball(Vector3.ZERO, Vector3.ONE * 0.14, IVORY)
		2:
			_seashell()
		3:
			_ball(Vector3.ZERO, Vector3.ONE * 0.57, IVORY)
			_ring(Vector3.ZERO, Basis.IDENTITY, 0.64, 0.05, GOLD)
			for i: int in range(16):
				var arm: Vector3 = Vector3.RIGHT.rotated(Vector3.BACK, i * TAU / 16)
				var tip: Vector3 = arm * (1.29 if i % 2 == 0 else 0.95)
				_rod(arm * 0.66, tip, 0.11, 0, GOLD if i % 2 == 0 else PALETTE[0], 5)


func _spinning_wheel() -> void:
	var hub: Vector3 = Vector3(-0.4, 0.16, 0)
	_ring(hub, Basis.IDENTITY, 0.85, 0.072, FROST)
	_ring(hub, Basis.IDENTITY, 0.76, 0.035, GOLD)
	for i: int in range(10):
		var ray: Vector3 = Vector3.UP.rotated(Vector3.BACK, i * TAU / 10)
		_rod(hub, hub + ray * 0.78, 0.06, 0.025, IVORY)
	_ball(hub, Vector3.ONE * 0.14, GOLD)
	var stand: Vector3 = Vector3(0, -0.75, 0)
	_rod(stand + Vector3.LEFT, stand + Vector3.RIGHT, 0.095, 0.095, BRASS)
	for side: int in [-1, 1]:
		var leg: Vector3 = stand + Vector3.RIGHT * side * 0.77
		_rod(leg, leg + Vector3(side * 0.14, -0.36, 0), 0.09, 0.055, GOLD)
	var tip: Vector3 = Vector3(0.86, 0.76, 0)
	_rod(stand + Vector3.RIGHT * 0.86, tip, 0.08, 0.025, BRASS)
	_rod(tip - Vector3.UP * 0.5, tip, 0.15, 0.06, FROST)
	_rod(tip, hub + Vector3.UP * 0.86, 0.021, 0.021, IVORY, 4)


func _seashell() -> void:
	var hinge: Vector3 = Vector3.DOWN * 0.8
	for i: int in range(11):
		var spoke: Vector3 = Vector3.UP.rotated(Vector3.BACK, (i - 5) * 0.212)
		var end: Vector3 = hinge + spoke * (1.81 - absf(i - 5) * 0.079)
		var hue: Color = NACRE if i % 2 else SHELL
		_rod(hinge, end, 0.03, 0.205, hue, 7)
		_ball(end, Vector3.ONE * 0.204, hue, 7, 4)
	for side: int in [-1, 1]:
		var pearl: Vector3 = hinge + Vector3(0, 0.6, side * 0.31)
		_ball(pearl, Vector3.ONE * 0.36, FROST)
		_ring(pearl, Basis.IDENTITY, 0.37, 0.035, GOLD)


func exhibit(theme: int, tint: Color) -> void:
	match theme:
		0:
			_ring(Vector3.ZERO, Basis.IDENTITY, 0.92, 0.1, GOLD)
			_ring(Vector3.ZERO, Basis.IDENTITY, 0.73, 0.03, IVORY)
			for i: int in range(12):
				var arm: Vector3 = Vector3.RIGHT.rotated(Vector3.BACK, i * TAU / 12)
				_rod(arm * 0.76, arm * 0.9, 0.046, 0.06, tint)
			_rod(Vector3.ZERO, Vector3.UP * 0.68, 0.08, 0.032, GOLD)
			_rod(Vector3.ZERO, Vector3(0.42, -0.25, 0), 0.09, 0.015, IVORY)
		1:
			for i: int in [-1, 1]:
				var end: Vector3 = Vector3(i * 1.08, 0.6, 0)
				var rise: Vector3 = Vector3(0, -0.76, 0.45)
				_quad(Vector3.ZERO, end, end + rise, rise, IVORY)
				for row: int in range(4):
					var a: Vector3 = end * 0.15 + rise * (0.15 + row * 0.16)
					_rod(a, a + end * 0.72, 0.02, 0.02, BRASS, 4)
				_rod(end, end + rise, 0.08, 0.08, tint)
		2:
			for i: int in range(7):
				var base: Vector3 = Vector3(cos(i * 1.8), 0, sin(i * 1.8)) * 0.49
				var tip: Vector3 = base * 1.6 + Vector3.UP * (1.3 - i * 0.19)
				_rod(base - Vector3.UP * 0.69, tip, 0.15, 0.22, tint, 5)
				_rod(tip, tip + Vector3.UP * 0.42, 0.22, 0, FROST, 5)
		3:
			for i: int in range(3):
				_ring(Vector3.ZERO, Basis(Vector3.UP, i * PI / 3), 1.02, 0.029, GOLD)
			_ball(Vector3.ZERO, Vector3.ONE * 0.46, tint)
			_star(Vector3.BACK * 0.48, Basis.IDENTITY, 0.48, IVORY)
		4:
			for i: int in range(10):
				var axis: Basis = Basis(Vector3.UP, i * TAU / 10)
				_leaf(Vector3.DOWN * 0.64, axis * Vector3(0, 0.45, 1.03), axis.x * 0.42, Vector3.UP * 0.44, tint)
			_ball(Vector3.UP * 0.37, Vector3.ONE * 0.39, GOLD)
		5:
			for i: int in [-1, 1]:
				for j: int in range(6):
					var end: Vector3 = Vector3(i * (1.6 - j * 0.13), 0.8 - j * 0.26, 0)
					_leaf(Vector3.DOWN * 0.35, end, Vector3.UP * 0.19, Vector3.BACK * 0.15, IVORY.lerp(tint, j * 0.15))
		6:
			for i: int in range(4):
				var axis: Basis = Basis(Vector3.BACK, i * PI * 0.5)
				_leaf(Vector3.ZERO, axis.x * 1.25, axis.y * 0.44, Vector3.BACK * 0.33, tint)
			_ball(Vector3.ZERO, Vector3.ONE * 0.22, GOLD)
		7:
			_rod(Vector3.UP * 0.35, Vector3.UP * 0.7, 0.5, 0, IVORY)
			_rod(Vector3.DOWN * 0.4, Vector3.UP * 0.35, 0.83, 0.5, tint)
			_ring(Vector3.DOWN * 0.4, Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP), 0.82, 0.06, GOLD)
			_ball(Vector3.DOWN * 0.53, Vector3.ONE * 0.21, BRASS)


func stand(at: Vector3, accent: Color) -> void:
	_rod(at, at + Vector3.UP * 0.24, 1.46, 1.16, IRON, 12)
	_rod(at + Vector3.UP * 0.24, at + Vector3.UP * 0.36, 1.16, 0.89, GOLD, 12)
	_rod(at + Vector3.UP * 0.36, at + Vector3.UP * 1.25, 0.85, 0.58, accent, 12)
	_rod(at + Vector3.UP * 1.25, at + Vector3.UP * 1.48, 0.77, 1.1, GOLD, 12)


func gate() -> void:
	_beam(Vector3.UP * 2.85, Vector3(0.3, 5.7, 3.65), PLUM)
	for i: int in range(-4, 5):
		_beam(Vector3(0, 2.85, i * 0.41), Vector3(0.38, 5.7, 0.034), BRASS)
	for y: float in [0.28, 1.3, 4.4, 5.4]:
		_beam(Vector3(0, y, 0), Vector3(0.4, 0.11, 3.68), GOLD)
	for side: int in [-1, 1]:
		var at: Vector3 = Vector3(0.22 * side, 2.85, 0)
		_ring(at, Basis(Vector3.UP, PI / 2), 0.99, 0.07, BRASS)
		_star(at + Vector3.RIGHT * side * 0.025, Basis(Vector3.UP, PI / 2), 0.91, GOLD)


## Enclose the towers even when their interiors are out of streaming range.
func _facade(side: int) -> void:
	var centre: Vector3 = Vector3(side * 74, 4, -145.5)
	for end: int in [-1, 1]:
		var wall: Vector3 = centre + Vector3.BACK * end * 62.67
		_beam(wall, Vector3(72.5, 8.52, 0.24), SLATE)
		for bay: int in range(12):
			var pane: Vector3 = wall + Vector3(bay * 6 - 33, 0, end * 0.15)
			_beam(pane, Vector3(1.5, 3.53, 0.08), IVORY if bay % 3 else BRASS)
			_beam(pane, Vector3(0.13, 3.6, 0.1), IRON)
			_beam(pane + Vector3.UP * 0.6, Vector3(1.56, 0.13, 0.1), IRON)
	var outer: Vector3 = centre + Vector3.RIGHT * side * 36.2
	_beam(outer, Vector3(0.24, 8.52, 125.4), SLATE)
	# Only the two old workshops and the bridge open onto the inner wall.
	for interval: Vector2 in [Vector2(-208, -172.3), Vector2(-168.7, -97.3), Vector2(-93.7, -83)]:
		var mid: float = (interval.x + interval.y) * 0.5
		_beam(Vector3(side * 37.85, 4, mid), Vector3(0.22, 8.52, interval.y - interval.x), SLATE)


func skyline() -> void:
	for side: int in [-1, 1]:
		_facade(side)
		var centre: Vector3 = Vector3(74 * side, 0, -145.5)
		_beam(centre - Vector3.UP * 5, Vector3(71.8, 9.5, 124.8), SLATE)
		_beam(centre + Vector3.UP * 8.39, Vector3(72.4, 0.34, 125.2), BRASS)
		for row: int in range(5):
			var z: float = NorthPlan.ENTRANCE - row * NorthPlan.DEPTH
			for i: int in range(4):
				var at: Vector3 = Vector3(side * (47 + i * 18), 8, z)
				var height: float = 6.0 + (row + i) % 3 * 1.8
				var roof: Color = Color("404069") if i % 2 else Color("285465")
				_rod(at, at + Vector3.UP * height, 12.6, 0.2, roof, 8)
				_rod(at + Vector3.UP * height, at + Vector3.UP * (height + 2.4), 0.22, 0, GOLD)
				if i in [0, 3] and row in [0, 2, 4]:
					var foot: Vector3 = at + Vector3(side * (-6 if not i else 6), 0, -6)
					var crown: Vector3 = foot + Vector3.UP * (5 + row)
					_rod(foot, crown, 4.25, 4.0, STONE, 12)
					_rod(crown - Vector3.UP * 0.66, crown, 4.0, 4.65, IVORY, 12)
					_rod(crown, crown + Vector3.UP * 12, 4.9, 0.06, roof, 12)
					_ball(crown + Vector3.UP * 12, Vector3.ONE * 0.38, GOLD, 6, 4)
	_beam(Vector3(0, 8.15, -170.5), Vector3(76.4, 0.44, 8.4), BRASS)
	_beam(Vector3(0, -0.35, -170.5), Vector3(76, 0.48, 8.4), STONE)
	for side: int in [-1, 1]:
		_beam(Vector3(side * 19.9, 4, -174.67), Vector3(36.2, 8.1, 0.19), SLATE)
	_beam(Vector3(0, 4, -166.33), Vector3(76, 8.1, 0.19), SLATE)


func fittings(theme: int, tint: Color) -> void:
	# Leave the central cross and all thresholds clear.
	for side: int in [-1, 1]:
		for z: int in [-1, 1]:
			var foot: Vector3 = NorthPlan.CORNER * Vector3(side, 1, z)
			_beam(foot + Vector3.UP * 0.49, Vector3(1.7, 0.98, 2.6), IRON)
			_beam(foot + Vector3.UP, Vector3(1.74, 0.12, 2.66), BRASS)
			if theme in [1, 5]:
				for shelf: int in range(5):
					var base: Vector3 = foot + Vector3.UP * (1.11 + 0.64 * shelf)
					_beam(base, Vector3(1.55, 0.1, 2.64), OAK)
					for i: int in range(9):
						var book: Vector3 = base + Vector3(-0.49 * side, 0.31, (i - 4) * 0.27)
						var cover: Color = tint.lerp(Color("357184"), absf(sin(i + shelf * 3)))
						_beam(book, Vector3(0.52, 0.42 + 0.09 * cos(i), 0.235), cover)
						_beam(book + Vector3.UP * 0.1, Vector3(0.54, 0.038, 0.24), GOLD)
			elif theme in [4, 6]:
				for i: int in range(9):
					var spoke: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, i * 2.4)
					var root: Vector3 = foot + Vector3.UP
					var end: Vector3 = root + spoke * 1.2 + Vector3.UP * (1.14 + i * 0.32)
					_leaf(root, end, spoke.cross(Vector3.UP) * 0.63, Vector3.UP * 1.38, tint)
					_ball(end, Vector3.ONE * 0.17, SHELL, 5, 3)
			else:
				for i: int in range(-2, 3):
					var top: Vector3 = foot + Vector3(0, 4.6 - absf(i) * 0.91, i * 0.47)
					_rod(foot + Vector3(0, 1, i * 0.47), top, 0.21, 0.16, tint)
					_rod(top, top + Vector3.UP * 0.69, 0.18, 0, IVORY)
	# Pendant lamps and the coloured, notched pennants either side of the nave.
	for side: int in [-1, 1]:
		for z: int in [-7, 7]:
			var drop: Vector3 = Vector3(5.7 * side, 4.41, z)
			_rod(drop, drop + Vector3.UP * 3.64, 0.03, 0.03, GOLD, 5)
			_rod(drop - Vector3.UP * 0.45, drop, 0.06, 0.42, GOLD)
			_rod(drop, drop + Vector3.UP * 0.63, 0.42, 0.26, IVORY)
			_rod(drop + Vector3.UP * 0.63, drop + Vector3.UP, 0.33, 0.06, BRASS)
			var corner: Vector3 = Vector3(7.23 * side, 3.3, z * 0.78)
			_beam(corner + Vector3.UP * 1.75, Vector3(0.05, 3.5, 1.52), tint.darkened(0.2))
			_face(corner + Vector3.BACK * 0.76, corner - Vector3.BACK * 0.76, corner - Vector3.UP, tint)
			_star(corner + Vector3.UP * 1.5 - Vector3.RIGHT * side * 0.04, Basis(Vector3.UP, PI / 2), 0.64, GOLD)
