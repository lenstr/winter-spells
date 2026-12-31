class_name CloudOrnaments
extends FacetModel

## Geometry is identical in each player's world. Only the transform and the
## illumination of a solved riddle belong to an individual courtyard.
const SUNLIGHT: Color = Color("ffe698")
const MILK: Color = Color("fff7e2")
const PORCELAIN: Color = Color("e1eaff")
const LAVENDER: Color = Color("acbcdc")
const AZURE: Color = Color("288dde")
const COBALT: Color = Color("2955a4")
const INDIGO: Color = Color("253b82")
const WATER: Color = Color("68e0ee")
const GEMS: Array[Color] = [
	Color("26ceb4"), Color("f57962"), Color("408dff"),
	Color("a88dfb"), Color("ffac34"), Color("eb548f")
]
static var _parts: Dictionary[String, ArrayMesh] = {}
static var _marble: StandardMaterial3D
static var _luminous: StandardMaterial3D
static var _glass: StandardMaterial3D
static var _flare: StandardMaterial3D


func _mesh(key: String, draw: Callable) -> ArrayMesh:
	if not _parts.has(key):
		if not _marble:
			_marble = FacetModel.paint(Color.WHITE, 0.065) as StandardMaterial3D
			_luminous = FacetModel.paint() as StandardMaterial3D
			_luminous.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			_glass = FacetModel.paint(Color.WHITE, 0, 0.4) as StandardMaterial3D
			_glass.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			_flare = FacetModel.light(Color(1.0, 1.0, 1.0, 0.73))
		var shape := ArrayMesh.new()
		_surface(shape, draw, _luminous if key == "halo" else _marble)
		# Only the high glass, lanterns and spells transmit light. Keep
		# every opaque wall and the floor in the normal depth pass.
		match key:
			"tower":
				_surface(shape, _roof, _luminous)
			"arcade":
				_surface(shape, _tracery, _glass)
			"halo":
				_surface(shape, _radiance, _flare)
		_parts[key] = shape
	return _parts[key]


func _surface(shape: ArrayMesh, draw: Callable, surface: Material) -> void:
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	tool.set_material(surface)
	draw.call()
	tool.generate_normals()
	tool.commit(shape)
	tool.clear()


func single(key: String, draw: Callable) -> MeshInstance3D:
	var piece := MeshInstance3D.new()
	piece.mesh = _mesh(key, draw)
	_finish(piece, key)
	return piece


func repeat(key: String, draw: Callable, poses: Array[Transform3D]) -> MultiMeshInstance3D:
	var batch := MultiMesh.new()
	batch.transform_format = MultiMesh.TRANSFORM_3D
	batch.mesh = _mesh(key, draw)
	batch.instance_count = poses.size()
	for i: int in range(poses.size()):
		batch.set_instance_transform(i, poses[i])
	var piece := MultiMeshInstance3D.new()
	piece.multimesh = batch
	_finish(piece, key)
	return piece


func _finish(piece: GeometryInstance3D, key: String) -> void:
	piece.name = key
	piece.layers = PlanarReflection.INTERIOR
	piece.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func _tier(from: float, to: float, wide: float, narrow: float, tint: Color, sides: int = 12) -> void:
	_rod(Vector3.UP * from, Vector3.UP * to, wide, narrow, tint, sides)


func _circle(at: Vector3, r: float, width: float, tint: Color, upright: bool = false) -> void:
	var vertical: Vector3 = Vector3.UP if upright else Vector3.FORWARD
	var last: Vector3 = Vector3.RIGHT
	for i: int in range(1, 25):
		var a: float = i * TAU / 24
		var ray: Vector3 = Vector3.RIGHT * cos(a) + vertical * sin(a)
		_quad(at + last * r, at + last * (r - width), at + ray * (r - width), at + ray * r, tint)
		last = ray


func _spark(at: Vector3, radius: float, tint: Color, points: int = 8, upright: bool = true) -> void:
	var normal: Vector3 = Vector3.BACK if upright else Vector3.UP
	var centre: Vector3 = at + normal * (radius * 0.19 if upright else 0.014)
	for i: int in range(points):
		var tip: Vector3 = Vector3.RIGHT.rotated(normal, i * TAU / points) * radius
		var flank: Vector3 = normal.cross(tip) * (0.25 if points <= 5 else 0.135)
		var inner: Vector3 = at + tip * 0.33
		var end: Vector3 = at + tip * (0.68 if points == 8 and i % 2 else 1.0)
		_face(centre, inner + flank, end, tint.lightened(0.31))
		_face(centre, end, inner - flank, tint)


func _strip(at: Vector3, half: Vector3, depth: Vector3, tint: Color) -> void:
	_quad(at - half - depth, at + half - depth, at + half + depth, at - half + depth, tint)


func court() -> void:
	# Flush marble pavement. The coloured runner reaches the royal seat and
	# all six shrines without introducing a single step in the walking area.
	_beam(Vector3.DOWN * 0.57, Vector3(54, 1.12, 52), LAVENDER)
	for x: int in range(-6, 6):
		for z: int in range(-6, 6):
			var centre := Vector3((x + 0.5) * 4.5, 0, (z + 0.5) * 52 / 12)
			var tint: Color = PORCELAIN if (x + z) % 2 else Color("f3f5ff")
			_strip(centre, Vector3.RIGHT * 2.238, Vector3.BACK * 2.154, tint)
			if x not in [-1, 0]:
				_strip(centre + Vector3.UP * 0.01, Vector3(0.46, 0, 0.46), Vector3(-0.46, 0, 0.46), FROST)
	for z: float in [-13, 0, 13]:
		_strip(Vector3(0, 0.017, z), Vector3.RIGHT * 16, Vector3.BACK * 1.15, AZURE)
		for side: int in [-1, 1]:
			_strip(Vector3(0, 0.023, z + side * 0.92), Vector3.RIGHT * 16, Vector3.BACK * 0.054, SUNLIGHT)
	var runner := Vector3(0, 0.029, 4)
	_strip(runner, Vector3.RIGHT * 2.61, Vector3.BACK * 22, INDIGO)
	for side: int in [-1, 1]:
		for edge: float in [1.99, 2.49]:
			_strip(runner + Vector3(side * edge, 0.007, 0), Vector3.RIGHT * 0.044, Vector3.BACK * 22, GOLD)
		for i: int in range(22):
			var gem := Vector3(side * 2.25, 0.039, 2 * i - 16.9)
			_strip(gem, Vector3(0.16, 0, 0.44), Vector3(-0.16, 0, 0.44), WATER)
	_tier(0.047, 0.05, 5.2, 0, COBALT, 24)
	_circle(Vector3.UP * 0.059, 5.2, 0.15, GOLD)
	_circle(Vector3.UP * 0.059, 4.74, 0.07, SUNLIGHT)
	_circle(Vector3.UP * 0.062, 3.42, 0.13, WATER)
	_spark(Vector3.UP * 0.072, 4.6, SUNLIGHT, 8, false)
	for i: int in range(CloudPalace.SITES.size()):
		_altar(CloudPalace.SITES[i], i)
	_throne(Vector3(0, 0, -17.5))


## Seen from the valley, the court is carried on an inverted crystal
## with a scalloped skirt. The pearl at its tip catches the sun.
func keel() -> void:
	_beam(Vector3.DOWN * 1.25, Vector3(56.3, 0.48, 54.3), GOLD)
	_beam(Vector3.DOWN * 2.18, Vector3(55.8, 1.45, 54.1), INDIGO)
	_beam(Vector3.DOWN * 3.03, Vector3(56.5, 0.38, 54.5), MILK)
	_tier(-9, -3.1, 16, 26.8, PORCELAIN, 24)
	_tier(-9.44, -8.97, 16.4, 16.62, GOLD, 24)
	_tier(-10.2, -9.43, 14.2, 16.4, INDIGO, 24)
	_tier(-12.4, -10.19, 9.2, 14.2, AZURE)
	_tier(-12.83, -12.37, 9.4, 9.56, SUNLIGHT)
	_tier(-18.5, -12.81, 3.6, 9.34, WATER)
	_tier(-19.1, -18.5, 3.1, 3.8, GOLD)
	_tier(-24.4, -19.08, 0.0, 3.12, ICE)
	for i: int in range(12):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 12)
		_rod(ray * 3.41 + Vector3.DOWN * 18.8, ray * 9.4 + Vector3.DOWN * 12.6, 0.09, 0.24, GOLD, 4)
		var foot := ray * 16.1 + Vector3.DOWN * 9.2
		var tip := ray * 26.9 + Vector3.DOWN * 3.1
		_leaf(foot, tip, ray.cross(Vector3.UP) * 2.3, Vector3.DOWN * 1.1, AZURE)
		_rod(foot, foot + Vector3.DOWN * 3.9, 0.71, 0.0, SUNLIGHT, 5)


func tower() -> void:
	# All towers share the same lantern. Their slightly concave roofs have
	# eight gilt ribs, each finishing just below the finial.
	_tier(-11.4, -5.2, 0.0, 1.78, ICE)
	_tier(-5.3, -4.9, 1.84, 1.92, GOLD)
	_tier(-4.9, -1.6, 1.91, 3.51, PORCELAIN)
	_tier(-1.6, -0.8, 3.52, 3.65, COBALT)
	_tier(-0.8, 0.04, 3.65, 3.24, GOLD)
	_tier(0, 13.8, 3.24, 2.97, MILK)
	for level: float in [1.18, 7.4, 13.6]:
		_tier(level - 0.38, level, 3.24, 3.46, LAVENDER)
		_tier(level, level + 0.19, 3.46, 3.51, GOLD)
	_tier(13.78, 14.7, 3.5, 3.79, PORCELAIN)
	_tier(14.7, 15.1, 3.8, 3.8, GOLD)
	_tier(15.1, 15.13, 3.8, 0, MILK)
	_tier(18.9, 18.91, 0, 3.24, INDIGO)
	_tier(18.86, 19.5, 3.23, 3.86, GOLD)
	_tier(19.49, 19.76, 4.12, 4.12, INDIGO)
	_tier(21.65, 22.05, 2.24, 2.09, GOLD)
	for i: int in range(8):
		var out := Vector3.BACK.rotated(Vector3.UP, i * TAU / 8)
		var across := out.cross(Vector3.UP)
		for floor_index: int in range(2):
			var top := out * (3.25 - floor_index * 0.143) + Vector3.UP * (5.5 + floor_index * 6.25)
			var end := top + Vector3.UP * 1.24
			var sill := top + Vector3.DOWN * 2.98
			_quad(sill - across * 0.57, top - across * 0.57, top + across * 0.57, sill + across * 0.57, COBALT)
			_face(top - across * 0.57, end, top + across * 0.57, AZURE)
			_rod(sill - across * 0.72, sill + across * 0.72, 0.13, 0.13, GOLD, 4)
		var post := out * 3.08
		_rod(post + Vector3.UP * 15, post + Vector3.UP * 19.1, 0.27, 0.22, MILK, 6)
		var knee := out * 2.23 + Vector3.UP * 21.83
		_rod(out * 4.1 + Vector3.UP * 19.81, knee, 0.09, 0.061, SUNLIGHT, 4)
		_rod(knee, Vector3.UP * 28.75, 0.072, 0.039, SUNLIGHT, 4)
	_tier(27.5, 31.7, 0.56, 0.024, GOLD, 8)
	_ball(Vector3.UP * 28.75, Vector3.ONE * 0.56, SUNLIGHT, 7, 4)
	_face(Vector3.UP * 29.7, Vector3.UP * 31.44, Vector3(3.41, 30.15, 0), AZURE)


func _roof() -> void:
	_tier(15.12, 19.03, 1.91, 1.96, WATER)
	_tier(19.76, 21.67, 4.12, 2.16, Color("237de2"))
	_tier(22.05, 28.64, 2.09, 0.1, Color("48afff"))
	for i: int in range(8):
		var out := Vector3.BACK.rotated(Vector3.UP, i * TAU / 8)
		var side := out.cross(Vector3.UP) * 0.38
		for floor_index: int in range(2):
			var top := out * (3.275 - floor_index * 0.143) + Vector3.UP * (5.5 + floor_index * 6.25)
			var middle := top - Vector3.UP * 1.03
			_quad(top + Vector3.UP * 0.75, middle + side, middle, middle - side, WATER)
			_face(middle + side, middle - side, top - Vector3.UP * 2.89, AZURE)
			_rod(top - Vector3.UP * 2.98, top + Vector3.UP * 1.22, 0.046, 0.035, SUNLIGHT, 4)


func _arch(span: float, spring: float, rise: float, width: float) -> void:
	for side: int in [-1, 1]:
		var foot := Vector3.RIGHT * side * span
		var shoulder := foot + Vector3.UP * spring
		_rod(foot, shoulder, width, width * 0.72, MILK)
		_rod(foot, foot + Vector3.UP * width * 1.65, width * 1.45, width * 1.12, LAVENDER)
		_rod(shoulder - Vector3.UP * width * 1.3, shoulder, width * 0.74, width * 1.24, GOLD)
		var last: Vector3 = shoulder
		var trim := Vector3.BACK * width * 0.66
		for i: int in range(1, 8):
			var t: float = i / 7.0
			var edge := Vector3(foot.x * (1 - t * t), spring + rise * (1.35 * t - 0.35 * t * t), 0)
			_rod(last, edge, width * 0.69, width * 0.73, MILK, 6)
			_rod(last + trim, edge + trim, width * 0.14, width * 0.14, GOLD, 4)
			last = edge
	_ball(Vector3.UP * (spring + rise), Vector3.ONE * width * 1.08, GOLD, 6, 4)


func _tracery() -> void:
	# Diamond panes hang like a pair of translucent wings below each arch.
	var apex := Vector3(0, 7.98, 0)
	for side: int in [-1, 1]:
		var corner := Vector3(4.14 * side, 4.75, 0)
		var elbow := Vector3(2.85 * side, 6.79, 0)
		var inner := Vector3(1.48 * side, 5.86, 0)
		_face(corner, elbow, inner, AZURE)
		_face(inner, elbow, apex, WATER)
		_face(inner, apex, Vector3.UP * 6.73, FROST)
		_face(inner, corner, Vector3(3.46 * side, 3.16, 0), WATER)
		_face(inner, inner + Vector3(1.15 * side, -0.5, 0), Vector3(2.04 * side, 4.14, 0), ICE)


func arcade() -> void:
	_arch(4.14, 4.74, 3.28, 0.31)
	_beam(Vector3.DOWN * 0.45, Vector3(9, 0.91, 2.92), PORCELAIN)
	_beam(Vector3.UP * 0.4, Vector3(8.42, 0.8, 0.27), LAVENDER)
	_beam(Vector3.UP * 0.84, Vector3(8.45, 0.14, 0.43), GOLD)
	# The same golden lozenge appears above the garden and under the
	# promenade, so the island reads as a palace even on the first flight.
	for j: int in range(-2, 3):
		var gem := Vector3(j * 1.54, 0.41, 0.145)
		_strip(gem, Vector3(0.44, 0.27, 0), Vector3(0.44, -0.27, 0), MILK)
		_strip(gem + Vector3.BACK * 0.017, Vector3(0.23, 0.17, 0), Vector3(0.23, -0.17, 0), AZURE)
	var drop := Vector3(0, -2.63, -1.03)
	_rod(drop, drop + Vector3.DOWN * 0.95, 1.92, 1.28, PORCELAIN, 8)
	_rod(drop + Vector3.DOWN * 0.95, drop + Vector3.DOWN * 1.24, 1.31, 1.22, GOLD, 8)
	_rod(drop + Vector3.DOWN * 1.23, drop + Vector3.DOWN * 4.42, 1.22, 0, ICE, 8)
	_spark(Vector3(0, 6.72, 0), 0.62, GOLD)
	_rod(Vector3.UP * 7.93, Vector3.UP * 7.23, 0.056, 0.031, GOLD, 4)
	for side: int in [-1, 1]:
		var stem := Vector3(side * 4.14, 4.65, 0)
		_rod(stem, stem + Vector3.UP * 1.74, 0.36, 0.17, PORCELAIN)
		_rod(stem + Vector3.UP * 1.74, stem + Vector3.UP * 3.01, 0.45, 0, AZURE)


func gateway() -> void:
	_arch(8.32, 6.4, 6.56, 0.7)
	for side: int in [-1, 1]:
		var base := Vector3.RIGHT * side * 8.32
		_rod(base + Vector3.UP * 6.39, base + Vector3.UP * 9.18, 0.59, 0.71, PORCELAIN)
		_rod(base + Vector3.UP * 9.18, base + Vector3.UP * 9.54, 0.88, 0.92, GOLD)
		_rod(base + Vector3.UP * 9.54, base + Vector3.UP * 12.06, 1.03, 0.06, AZURE)
		_ball(base + Vector3.UP * 12.11, Vector3.ONE * 0.23, GOLD, 6, 3)
		for i: int in range(5):
			var joint := Vector3(side * 1.06, 11.74 + i * 0.22, 0)
			var wing := Vector3(side * (4.72 + i * 0.33), 11.95 + i * 0.84, 0)
			_leaf(joint, wing, Vector3.UP * 0.35, Vector3.BACK * 0.22, MILK if i < 4 else GOLD)
	var crest := Vector3(0, 12.19, 0.55)
	_circle(crest, 1.84, 0.17, GOLD, true)
	_circle(crest, 1.68, 1.68, INDIGO, true)
	_spark(crest + Vector3.BACK * 0.012, 1.56, SUNLIGHT)
	_spark(crest + Vector3.FORWARD * 0.042, 1.56, GOLD)


func garden() -> void:
	# The planters grow on the far edge of the arcade. Nothing reaches
	# into the path at the pupil's height.
	var root := Vector3(0, 0, -1.12)
	_rod(root + Vector3.DOWN * 2.5, root + Vector3.UP * 0.52, 0.48, 3.16, PORCELAIN, 12)
	_rod(root + Vector3.UP * 0.51, root + Vector3.UP * 0.73, 3.17, 3.29, GOLD, 12)
	_rod(root + Vector3.UP * 0.73, root + Vector3.UP * 0.84, 3.29, 0, MOSS, 12)
	var trunk := root + Vector3.UP * 2.47
	_rod(root, trunk, 0.28, 0.23, OAK, 6)
	for i: int in range(5):
		var bough := Vector3(1.47 * cos(i * 2.4), 1.88 + i * 0.49, 0.93 * sin(i * 2.4))
		var tip := trunk + bough
		_rod(trunk, tip, 0.18, 0.08, BRASS, 5)
		var rose := Color("fb8f9e") if i % 2 else Color("ffd2bf")
		_ball(tip, Vector3(1.62, 1.33, 1.51), rose, 7, 4)
		_ball(tip + Vector3(0.29, 0.85, 0.12), Vector3(1.06, 0.72, 0.95), MILK, 6, 3)
	for i: int in range(13):
		var out := Vector3.BACK.rotated(Vector3.UP, i * TAU / 13)
		var leaf := root + out * 2.51 + Vector3.UP * 0.77
		_ball(leaf, Vector3(0.84, 0.51, 0.84), LEAF if i % 2 else MOSS, 5, 3)
		_ball(leaf + Vector3.UP * 0.46, Vector3(0.32, 0.27, 0.3), GEMS[i % 6], 5, 3)
		if out.z < 0:
			_leaf(leaf, leaf + out * 1.1 + Vector3.DOWN * (3 + sin(i)), Vector3.RIGHT * 0.65, out * 0.86, LEAF)


func _throne(at: Vector3) -> void:
	var crest := at + Vector3.UP * 3.65
	_circle(crest, 2.22, 0.13, GOLD, true)
	_circle(crest, 1.88, 0.06, SUNLIGHT, true)
	for i: int in range(-7, 8):
		var ray := Vector3.UP.rotated(Vector3.BACK, i * PI / 11)
		var tip := crest + ray * (3.41 if i % 2 else 4.21)
		_leaf(crest + ray * 1.66, tip, ray.cross(Vector3.BACK) * 0.28, Vector3.BACK * 0.34, GOLD)
		_leaf(crest + ray * 2.18, tip, ray.cross(Vector3.BACK) * 0.21, Vector3.FORWARD * 0.09, MILK)
	_beam(at + Vector3.UP * 2.1, Vector3(2.84, 4.21, 0.43), GOLD)
	_beam(at + Vector3(0, 2.07, 0.33), Vector3(2.49, 3.94, 0.37), INDIGO)
	_beam(at + Vector3(0, 0.47, 0.91), Vector3(2.74, 0.94, 1.78), GOLD)
	_beam(at + Vector3(0, 0.95, 1.07), Vector3(2.61, 0.28, 1.49), COBALT)
	_spark(crest + Vector3(0, -0.44, 0.54), 0.76, SUNLIGHT)
	for side: int in [-1, 1]:
		var foot := at + Vector3(1.32 * side, 0, 1.57)
		var hand := foot + Vector3.UP * 1.45
		_rod(foot, hand, 0.19, 0.13, GOLD)
		_rod(hand, hand + Vector3.FORWARD * 1.61, 0.17, 0.17, GOLD)
		_ball(hand, Vector3.ONE * 0.23, WATER, 6, 4)


func _altar(at: Vector3, id: int) -> void:
	var hue: Color = GEMS[id]
	_circle(at + Vector3.UP * 0.034, 2.1, 0.13, GOLD)
	_circle(at + Vector3.UP * 0.038, 1.93, 1.93, INDIGO)
	_spark(at + Vector3.UP * 0.044, 1.84, hue, 8, false)
	_rod(at, at + Vector3.UP * 0.21, 0.88, 0.72, GOLD)
	_rod(at + Vector3.UP * 0.21, at + Vector3.UP * 0.38, 0.72, 0.43, PORCELAIN)
	_rod(at + Vector3.UP * 0.38, at + Vector3.UP * 0.68, 0.43, 0.36, hue)
	_rod(at + Vector3.UP * 0.68, at + Vector3.UP * 0.91, 0.36, 0.83, GOLD)
	_rod(at + Vector3.UP * 0.91, at + Vector3.UP * 0.96, 0.83, 0, INDIGO)
	_circle(at + Vector3.UP * 0.958, 0.64, 0.042, SUNLIGHT)
	var rim := at + Vector3.UP * 0.9
	match id:
		0:
			for side: int in [-1, 1]:
				for i: int in range(5):
					var root := rim + Vector3(side * 0.49, -0.22, -0.19)
					var tip := rim + Vector3(side * (1.19 - 0.08 * i), 0.27 + i * 0.161, -0.36)
					_leaf(root, tip, Vector3.UP * 0.117, Vector3.BACK * 0.23, hue.lightened(i * 0.17))
		1:
			for i: int in range(8):
				var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 8)
				var hook := rim + ray * 0.915
				var clapper := hook - Vector3.UP * (0.25 if i % 2 else 0.42)
				_rod(hook, clapper, 0.021, 0.019, GOLD, 4)
				_ball(hook, Vector3.ONE * 0.08, SUNLIGHT, 5, 3)
				_ball(clapper, Vector3.ONE * 0.103, hue, 5, 3)
			_rod(rim, rim + Vector3.UP * 0.032, 0.991, 0.953, GOLD)
			_rod(rim + Vector3.UP * 0.032, rim + Vector3.UP * 0.043, 0.953, 0.61, SUNLIGHT)
		2:
			for i: int in range(5):
				var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 5)
				var tip := rim + ray * 1.16 + Vector3.UP * 0.42
				_leaf(rim - Vector3.UP * 0.18, tip, ray.cross(Vector3.UP) * 0.32, Vector3.UP * 0.14, hue)
				_spark(tip, 0.13, SUNLIGHT, 4)
		3:
			for side: int in [-1, 1]:
				var knee := rim + Vector3(side * 0.94, 0.22, 0)
				var tip := rim + Vector3(side * 0.77, 0.88, 0)
				_rod(rim + Vector3(0, -0.45, 0), knee, 0.21, 0.11, hue, 6)
				_rod(knee, tip, 0.11, 0, MILK, 6)
		4:
			for i: int in range(12):
				var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 12)
				var tip := rim + ray * 1.14 + Vector3.UP * (0.42 if i % 2 else 0.19)
				_leaf(rim + ray * 0.44, tip, ray.cross(Vector3.UP) * 0.21, Vector3.UP * 0.21, SUNLIGHT)
		5:
			for i: int in range(4):
				var ray := Vector3.RIGHT.rotated(Vector3.UP, (i + 0.5) * TAU / 4)
				var foot := at + ray * 0.89
				var cap := foot + Vector3.UP * 1.03
				_rod(foot, cap, 0.15, 0.104, MILK, 6)
				_rod(cap, cap + Vector3.UP * 0.38, 0.18, 0.025, hue, 6)
				_ball(cap + Vector3.UP * 0.38, Vector3.ONE * 0.064, SUNLIGHT, 5, 3)


func symbol(id: int) -> void:
	match id:
		0:
			_feather()
		1:
			_bell()
		2:
			for j: int in range(2):
				var centre: Vector3 = Vector3.BACK * (0.25 if j == 0 else -0.25)
				for i: int in range(5):
					var ray := Vector3.UP.rotated(Vector3.BACK, i * TAU / 5)
					var shoulder: Vector3 = ray * 0.21
					var wing: Vector3 = ray.cross(Vector3.BACK) * 0.1525
					_face(centre, shoulder + wing, ray * 0.59, WATER)
					_face(centre, ray * 0.59, shoulder - wing, GEMS[2])
			_rod(Vector3.FORWARD * 0.26, Vector3.BACK * 0.26, 0.112, 0.112, SUNLIGHT)
			_ball(Vector3.BACK * 0.25, Vector3.ONE * 0.08, MILK, 5, 3)
			_ball(Vector3.FORWARD * 0.25, Vector3.ONE * 0.08, MILK, 5, 3)
		3:
			_moon()
		4:
			for i: int in range(14):
				var ray := Vector3.UP.rotated(Vector3.BACK, i * TAU / 14)
				var tip: Vector3 = ray * (0.59 if i % 2 == 0 else 0.46)
				_leaf(ray * 0.17, tip, ray.cross(Vector3.BACK) * 0.068, Vector3.BACK * 0.095, GOLD)
			_ball(Vector3.ZERO, Vector3(0.31, 0.31, 0.24), GEMS[id], 10, 5)
			_spark(Vector3.BACK * 0.23, 0.18, MILK, 4)
		5:
			_crown()


func _feather() -> void:
	var shaft := Vector3(0.39, 0.91, 0)
	var span := Vector3(0.91, -0.39, 0)
	_rod(shaft * -0.59, shaft * 0.61, 0.05, 0.01, GOLD, 6)
	for i: int in range(9):
		var foot := shaft * (i * 0.091 - 0.375)
		var wide: float = sin((i + 1) * PI / 10) * 0.26
		for side: int in [-1, 1]:
			var tip := foot + shaft * 0.23 + span * wide * side + Vector3.BACK * 0.087
			var fold := span * (0.041 if i in [3, 7] else 0.083)
			var hue := GEMS[0].lerp(FROST, i * 0.098)
			_leaf(foot, tip, fold, Vector3.FORWARD * 0.054, hue)


func _bell() -> void:
	_ball(Vector3.UP * 0.4, Vector3.ONE * 0.116, GEMS[1], 6, 4)
	_tier(0.22, 0.38, 0.25, 0.092, SUNLIGHT)
	_tier(-0.15, 0.22, 0.299, 0.25, GOLD)
	_tier(-0.21, -0.15, 0.34, 0.301, GEMS[1])
	_tier(-0.32, -0.21, 0.46, 0.34, GOLD)
	_tier(-0.369, -0.32, 0.46, 0.46, SUNLIGHT)
	_tier(-0.37, -0.369, 0.0, 0.46, BRASS)
	_ball(Vector3.DOWN * 0.373, Vector3.ONE * 0.124, GEMS[1], 7, 4)
	for i: int in range(6):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 6)
		var middle := ray * 0.283 + Vector3.UP * 0.048
		var tip := Vector3.UP * 0.122
		var edge := ray.cross(Vector3.UP) * 0.083
		_quad(middle - tip, middle - edge, middle + tip, middle + edge, SUNLIGHT)


func _moon() -> void:
	var edge := Vector3(0.285, 0.455, 0)
	var hollow: Vector3 = edge
	for i: int in range(1, 17):
		var t: float = i / 16.0
		var angle := lerpf(1.01, TAU - 1.01, t)
		var outer := Vector3(cos(angle), sin(angle), 0) * 0.538
		var inside := Vector3(0.285 - sin(PI * t) * 0.464, cos(PI * t) * 0.455, 0)
		for side: int in [-1, 1]:
			var last: Vector3 = edge.lerp(hollow, 0.43) + Vector3.BACK * side * edge.distance_to(hollow) * 0.37
			var mid: Vector3 = outer.lerp(inside, 0.43) + Vector3.BACK * side * outer.distance_to(inside) * 0.37
			_quad(edge, outer, mid, last, GEMS[3])
			_quad(last, mid, inside, hollow, Color("f7dfec"))
		edge = outer
		hollow = inside
	_spark(Vector3(0.25, 0.11, 0), 0.21, SUNLIGHT, 4)
	_spark(Vector3(0.05, -0.122, 0), 0.084, MILK, 4)


func _crown() -> void:
	_ball(Vector3.ZERO, Vector3(0.363, 0.33, 0.363), GEMS[5], 8, 4)
	_tier(-0.34, -0.16, 0.351, 0.405, GOLD)
	_tier(-0.34, -0.337, 0, 0.35, BRASS)
	_tier(-0.16, -0.09, 0.423, 0.41, SUNLIGHT)
	for i: int in range(8):
		var angle: float = i * TAU / 8
		var out := Vector3.BACK.rotated(Vector3.UP, angle)
		var tip := out * 0.47 + Vector3.UP * (0.384 if i % 2 else 0.24)
		var foot := out * 0.41 + Vector3.DOWN * 0.12
		var side := out.cross(Vector3.UP) * 0.17
		_face(foot - side, foot, tip, GOLD)
		_face(foot, foot + side, tip, SUNLIGHT)
		_ball(tip, Vector3.ONE * 0.055, SUNLIGHT, 5, 3)
		_ball(foot + Vector3.DOWN * 0.121, Vector3.ONE * 0.064, WATER, 5, 3)


func halo() -> void:
	_circle(Vector3.UP * 0.062, 2.12, 0.148, SUNLIGHT)
	_circle(Vector3.UP * 0.96, 0.86, 0.13, MILK)
	_circle(Vector3.UP * 0.965, 0.67, 0.43, SUNLIGHT)
	for i: int in range(7):
		var angle: float = i * TAU / 7
		var out := Vector3.BACK.rotated(Vector3.UP, angle)
		var height: float = 1.81 + 0.63 * sin(2 * angle)
		var at := out * 0.8 + Vector3.UP * height
		_spark(at, 0.11, SUNLIGHT, 4)
		_spark(out * 1.68 + Vector3.UP * 0.06, 0.194, MILK, 4, false)
		var tail := at + Vector3.DOWN * 0.22
		_rod(tail, at, 0, 0.025, MILK, 4)


func _radiance() -> void:
	# A soft additive wash on the pedestal and a tapering ribbon of light
	# reveal the solved state without six extra light sources on mobile.
	var colour := Color("ffbf4a")
	var clear := Color(colour, 0.0)
	for i: int in range(16):
		var first := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 16)
		var second := first.rotated(Vector3.UP, TAU / 16)
		var low := Vector3.UP * 0.97
		var high := Vector3.UP * (2.31 + sin(i) * 0.29)
		for ray: Vector3 in [first, second]:
			tool.set_color(colour)
			tool.add_vertex(low + ray * 0.54)
		tool.set_color(clear)
		tool.add_vertex(high + (first + second) * 0.5)
		tool.set_color(colour)
		tool.add_vertex(Vector3.UP * 0.095)
		tool.set_color(clear)
		tool.add_vertex(first * 2.45 + Vector3.UP * 0.095)
		tool.add_vertex(second * 2.45 + Vector3.UP * 0.095)
