@tool
class_name FacetModel
extends RefCounted

## Faceted shapes for the small enchanted fixtures. Every model is cached
## once and shared by both local views. Colour lives in the vertices.
const GOLD: Color = Color("edb450")
const BRASS: Color = Color("b7713a")
const IRON: Color = Color("372433")
const OAK: Color = Color("843f27")
const LEAF: Color = Color("2c8c5b")
const MOSS: Color = Color("176148")
const FROST: Color = Color("c9f6ff")
const ICE: Color = Color("6fc6ee")
const SHELL: Color = Color("ffb7a5")
const NACRE: Color = Color("fff1e6")

static var _cache: Dictionary[String, ArrayMesh] = {}
var tool: SurfaceTool = SurfaceTool.new()
## Flat facets by default. Zero joins the normals of a round pearl.
var _smoothing: int = -1


static func model(key: String) -> ArrayMesh:
	if not _cache.has(key):
		var smith: FacetModel = FacetModel.new()
		smith.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		smith.call("_" + key)
		smith.tool.generate_normals()
		_cache[key] = smith.tool.commit()
	return _cache[key]


static func paint(tint: Color = Color.WHITE, glow: float = 0.0, solid: float = 1.0) -> Material:
	var finish: StandardMaterial3D = StandardMaterial3D.new()
	finish.vertex_color_use_as_albedo = true
	finish.vertex_color_is_srgb = true
	finish.albedo_color = Color(tint, solid)
	finish.roughness = 0.42
	finish.metallic_specular = 0.6
	finish.cull_mode = BaseMaterial3D.CULL_DISABLED
	if solid < 1:
		finish.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	finish.emission_enabled = true
	finish.emission = tint
	finish.emission_energy_multiplier = glow
	return finish


## A soft additive colour for beams, rings and running light.
static func light(tint: Color) -> StandardMaterial3D:
	var ink: StandardMaterial3D = StandardMaterial3D.new()
	ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ink.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ink.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	ink.cull_mode = BaseMaterial3D.CULL_DISABLED
	ink.vertex_color_use_as_albedo = true
	ink.disable_fog = true
	ink.albedo_color = tint
	return ink


func _face(a: Vector3, b: Vector3, c: Vector3, tone: Color) -> void:
	for point: Vector3 in [a, b, c]:
		tool.set_smooth_group(_smoothing)
		tool.set_color(tone)
		tool.add_vertex(point)


func _quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, tone: Color) -> void:
	_face(a, b, c, tone)
	_face(a, c, d, tone)


func _rod(a: Vector3, b: Vector3, start: float, finish: float, tone: Color, sides: int = 8) -> void:
	var axis: Vector3 = a.direction_to(b)
	var ref: Vector3 = Vector3.UP if absf(axis.y) < 0.89 else Vector3.RIGHT
	var right: Vector3 = axis.cross(ref).normalized()
	var back: Vector3 = axis.cross(right)
	for j: int in range(sides):
		var angle: float = TAU * j / sides
		var next: float = TAU * (j + 1) / sides
		var p: Vector3 = right * cos(angle) + back * sin(angle)
		var q: Vector3 = right * cos(next) + back * sin(next)
		var tint: Color = tone.lerp(IRON, 0.1 if j % 2 == 0 else 0.0)
		if start > 0:
			_face(a + start * p, b + finish * q, a + start * q, tint)
		if finish > 0:
			_face(a + start * p, b + finish * p, b + finish * q, tint)


func _ball(centre: Vector3, radius: Vector3, tone: Color, sides: int = 10, rows: int = 6) -> void:
	for i: int in range(rows):
		var top: float = PI * i / rows
		var low: float = PI * (i + 1) / rows
		var tint: Color = tone.lerp(Color.WHITE, 0.16 * (1.0 - float(i) / rows))
		for j: int in range(sides):
			var a: float = TAU * j / sides
			var b: float = TAU * (j + 1) / sides
			var around: Callable = func(v: float, u: float) -> Vector3:
				return centre + Vector3(sin(v) * cos(u), cos(v), sin(v) * sin(u)) * radius
			var p: Vector3 = around.call(top, a)
			var q: Vector3 = around.call(top, b)
			var r: Vector3 = around.call(low, b)
			var s: Vector3 = around.call(low, a)
			if i > 0:
				_face(p, r, q, tint)
			if i < rows - 1:
				_face(p, s, r, tint)


## Pointed leaf folded along its middle vein.
func _leaf(root: Vector3, tip: Vector3, side: Vector3, lift: Vector3, tone: Color) -> void:
	var belly: Vector3 = root.lerp(tip, 0.43) + lift
	_face(root, belly, belly + side - lift * 0.6, tone)
	_face(belly, tip, belly + side - lift * 0.6, tone.lerp(Color.WHITE, 0.08))
	_face(root, belly - side - lift * 0.6, belly, tone.lerp(IRON, 0.13))
	_face(belly, belly - side - lift * 0.6, tip, tone.lerp(IRON, 0.06))


## A slender pot-grown stem for the moonflowers. The bud itself is separate,
## so it can open and glow when the moth has drunk from it.
func _stem() -> void:
	_rod(Vector3.ZERO, Vector3.UP * 0.07, 0.235, 0.215, BRASS, 10)
	_rod(Vector3.UP * 0.07, Vector3.UP * 0.31, 0.17, 0.225, MOSS, 10)
	_rod(Vector3.UP * 0.31, Vector3.UP * 0.355, 0.245, 0.24, GOLD, 10)
	_rod(Vector3.UP * 0.352, Vector3.UP * 0.36, 0.22, 0, OAK, 10)
	var last: Vector3 = Vector3.UP * 0.33
	for i: int in range(6):
		var t: float = (i + 1) / 6.0
		var next: Vector3 = Vector3(0.055 * sin(t * 4.2), 0.33 + 0.82 * t, 0.04 * sin(t * 5.0))
		_rod(last, next, 0.036 - 0.0025 * i, 0.034 - 0.0025 * i, LEAF, 6)
		last = next
	for i: int in range(5):
		var turn: Basis = Basis(Vector3.UP, i * 2.4)
		var y: float = 0.38 + i * 0.105
		var root: Vector3 = Vector3(0, y, 0)
		_leaf(
			root,
			root + turn * Vector3(0, 0.05 + 0.03 * i, 0.36),
			turn * Vector3(0.09, 0, 0),
			Vector3.UP * 0.07,
			LEAF if i % 2 else MOSS
		)


func _petals() -> void:
	for i: int in range(6):
		var turn: Basis = Basis(Vector3.UP, i * TAU / 6)
		_leaf(
			Vector3.ZERO,
			turn * Vector3(0, 0.27, 0.09),
			turn * Vector3(0.088, 0, 0),
			turn * Vector3(0, 0, 0.062),
			Color("efe0ff") if i % 2 else Color("a98cf0")
		)


## The gallery lantern has a crescent roof and an open side for its guest.
func _moonlamp() -> void:
	_rod(Vector3.ZERO, Vector3.UP * 0.09, 0.27, 0.23, BRASS, 8)
	_rod(Vector3.UP * 0.09, Vector3.UP * 0.99, 0.068, 0.05, OAK, 8)
	for y: float in [0.22, 0.61]:
		_rod(Vector3.UP * y, Vector3.UP * (y + 0.05), 0.084, 0.084, GOLD, 8)
	_rod(Vector3.UP * 0.97, Vector3.UP * 1.05, 0.08, 0.255, BRASS, 8)
	_rod(Vector3.UP * 1.05, Vector3.UP * 1.09, 0.26, 0.24, GOLD, 8)
	_rod(Vector3.UP * 1.088, Vector3.UP * 1.09, 0.24, 0, MOSS, 8)
	for i: int in range(4):
		var at: Vector3 = Vector3(0.2, 0, 0).rotated(Vector3.UP, PI / 4 + i * PI / 2)
		_rod(at + Vector3.UP * 1.08, at + Vector3.UP * 1.69, 0.018, 0.018, GOLD, 5)
	_rod(Vector3.UP * 1.68, Vector3.UP * 1.74, 0.29, 0.25, GOLD, 8)
	_rod(Vector3.UP * 1.74, Vector3.UP * 1.97, 0.25, 0.03, MOSS, 8)
	for i: int in range(9):
		var a: float = lerpf(-1.12, PI + 1.12, i / 9.0)
		var b: float = lerpf(-1.12, PI + 1.12, (i + 1) / 9.0)
		var wide: float = 0.041 * sin(PI * i / 9.0)
		var next: float = 0.041 * sin(PI * (i + 1) / 9.0)
		var p: Vector3 = Vector3(cos(a), sin(a) + 0.4, 0) * 0.13
		var q: Vector3 = Vector3(cos(b), sin(b) + 0.4, 0) * 0.13
		_rod(p + Vector3.UP * 2.05, q + Vector3.UP * 2.05, wide + 0.006, next + 0.006, GOLD, 5)


func _wing() -> void:
	var tones: Array[Color] = [Color("fff3b0"), Color("a9f7d3"), Color("2fae9d")]
	var fore: PackedVector3Array = [
		Vector3(0.0, 0, -0.03),
		Vector3(0.17, 0, -0.2),
		Vector3(0.33, 0, -0.22),
		Vector3(0.34, 0, -0.08),
		Vector3(0.22, 0, 0.03),
		Vector3(0.02, 0, 0.03)
	]
	var hind: PackedVector3Array = [
		Vector3(0.0, 0, 0.0),
		Vector3(0.21, 0, 0.03),
		Vector3(0.24, 0, 0.15),
		Vector3(0.13, 0, 0.25),
		Vector3(0.05, 0, 0.17)
	]
	for shape: PackedVector3Array in [fore, hind]:
		var mid: Vector3 = Vector3.ZERO
		for point: Vector3 in shape:
			mid += point / shape.size()
		for i: int in range(shape.size()):
			var a: Vector3 = shape[i]
			var b: Vector3 = shape[(i + 1) % shape.size()]
			_quad(a, b, b.lerp(mid, 0.3), a.lerp(mid, 0.3), tones[2])
			_face(a.lerp(mid, 0.3), b.lerp(mid, 0.3), mid, tones[i % 2])
		_eye(mid + Vector3.UP * 0.006, Color("7a5cd6"), 0.034)
		_eye(mid + Vector3.UP * 0.009, Color("fffdf0"), 0.015)


func _eye(at: Vector3, tone: Color, radius: float) -> void:
	for s: float in [-1, 1]:
		var centre: Vector3 = Vector3(at.x, at.y * s, at.z)
		for i: int in range(7):
			var a: Vector3 = Vector3(cos(i * TAU / 7), 0, sin(i * TAU / 7)) * radius
			var b: Vector3 = Vector3(cos((i + 1) * TAU / 7), 0, sin((i + 1) * TAU / 7)) * radius
			_face(centre, centre + a, centre + b, tone)


func _body() -> void:
	_ball(Vector3(0, 0, -0.05), Vector3(0.045, 0.045, 0.06), Color("fff3cc"), 7, 5)
	_ball(Vector3(0, 0, 0.09), Vector3(0.032, 0.032, 0.11), Color("ffd98a"), 7, 5)
	for s: float in [-1, 1]:
		_rod(Vector3(s * 0.02, 0.02, -0.09), Vector3(s * 0.1, 0.09, -0.2), 0.007, 0.004, GOLD, 4)


## A cut-crystal star in a gold ring. It hangs upright facing local +Z.
func _pendant() -> void:
	for i: int in range(8):
		var a: float = i * TAU / 8 + PI / 2
		var b: float = a + TAU / 16
		var c: float = a + TAU / 8
		var reach: float = 0.15 if i % 2 == 0 else 0.1
		var tip: Vector3 = Vector3(cos(a), sin(a), 0) * reach
		var left: Vector3 = Vector3(cos(b), sin(b), 0) * 0.052
		var right: Vector3 = Vector3(cos(b - TAU / 8), sin(b - TAU / 8), 0) * 0.052
		for s: float in [-1, 1]:
			var hub: Vector3 = Vector3(0, 0, 0.05 * s)
			_face(hub, tip, left, Color("fffbe2"))
			_face(hub, right, tip, Color("e3b9ff"))
		var from: Vector3 = Vector3(cos(a), sin(a), 0) * 0.18
		_rod(from, Vector3(cos(c), sin(c), 0) * 0.18, 0.012, 0.012, GOLD, 5)


func _pearl() -> void:
	_smoothing = 0
	_ball(Vector3.ZERO, Vector3.ONE, NACRE, 20, 14)
	_smoothing = -1
	# An uneven golden swirl makes the roll legible.
	for i: int in range(26):
		var t: float = i / 26.0
		var next: float = (i + 1) / 26.0
		_rod(_swirl(t), _swirl(next), 0.055 * sin(PI * t) + 0.012, 0.055 * sin(PI * next) + 0.012, GOLD, 5)


static func _swirl(t: float) -> Vector3:
	var v: float = lerpf(0.42, PI - 0.42, t)
	var u: float = t * TAU * 1.35
	return Vector3(sin(v) * cos(u), cos(v), sin(v) * sin(u)) * 0.985


## Scallop cup lying on the floor. The hinge points away from the door.
func _scallop() -> void:
	var ribs: int = 9
	for i: int in range(ribs):
		var a: float = lerpf(-1.13, 1.13, float(i) / ribs)
		var b: float = lerpf(-1.13, 1.13, float(i + 1) / ribs)
		var hinge: Vector3 = Vector3(0, 0.03, 0.47)
		var tone: Color = SHELL if i % 2 else NACRE
		var p: Vector3 = Vector3(sin(a) * 0.62, 0.035, 0.12 - cos(a) * 0.5)
		var q: Vector3 = Vector3(sin(b) * 0.62, 0.035, 0.12 - cos(b) * 0.5)
		_face(hinge, p, q, tone)
		var up: Vector3 = Vector3.UP * (0.13 + 0.03 * (i % 2))
		_quad(p, p * 1.16 + up, q * 1.16 + up, q, tone.lerp(SHELL, 0.4))
	_rod(Vector3(-0.17, 0.05, 0.48), Vector3(0.17, 0.05, 0.48), 0.055, 0.055, GOLD, 7)


## Unit icicle. The root is at the origin and the tip at y=-1.
func _icicle() -> void:
	var rings: Array[Vector2] = [
		Vector2(0.0, 0.155), Vector2(-0.17, 0.14), Vector2(-0.4, 0.092), Vector2(-0.72, 0.048)
	]
	for i: int in range(rings.size()):
		var a: Vector2 = rings[i]
		var b: Vector2 = rings[i + 1] if i + 1 < rings.size() else Vector2(-1, 0)
		var tone: Color = FROST.lerp(Color.WHITE, i * 0.3)
		_rod(Vector3.UP * a.x, Vector3.UP * b.x, a.y, b.y, tone, 7)
	_rod(Vector3.UP * 0.05, Vector3.ZERO, 0.115, 0.17, Color.WHITE, 7)


## Unit column of the frozen curtain. The facets change tone at different
## heights, so a row of them does not form one horizontal seam.
func _column() -> void:
	var corners: PackedVector3Array = []
	for i: int in range(6):
		var angle: float = i * TAU / 6 + 0.26
		corners.append(Vector3(cos(angle), 0, sin(angle)) * (0.55 + 0.07 * (i % 3)))
	for i: int in range(6):
		var a: Vector3 = corners[i]
		var b: Vector3 = corners[(i + 1) % 6]
		var last: float = 0
		for j: int in range(4):
			var next: float = 0.96 if j == 3 else 0.17 + j * 0.24 + 0.05 * sin(i * 2.6 + j * 1.9)
			var tone: Color = Color("3f93d6").lerp(ICE, clampf(j * 0.42, 0, 1))
			tone = tone.lerp(FROST, clampf((j - 1) * 0.36, 0, 1)).lerp(IRON, 0.05 * (i % 3))
			var low: Vector3 = Vector3.UP * last
			var high: Vector3 = Vector3.UP * next
			_quad(a + low, b + low, b + high, a + high, tone)
			last = next
		_face(a + Vector3.UP * last, b + Vector3.UP * last, Vector3.UP, Color.WHITE)


## A frosted bough, one metre long. The icicles grow from its lower edge.
func _bough() -> void:
	for i: int in range(8):
		var x: float = i / 8.0 - 0.5
		var a: Vector3 = Vector3(x, 0.022 * sin(i * 1.7), 0)
		var b: Vector3 = Vector3(x + 0.125, 0.022 * sin((i + 1) * 1.7), 0)
		_rod(a, b, 0.075, 0.075, ICE.lerp(FROST, 0.5 * (i % 2)), 7)
		_ball(a.lerp(b, 0.5) + Vector3.UP * 0.06, Vector3(0.08, 0.055, 0.1), Color.WHITE, 7, 4)
	for s: float in [-0.5, 0.5]:
		_ball(Vector3(s, 0, 0), Vector3(0.035, 0.12, 0.12), GOLD, 8, 5)


## One upright mirror blade, 1 m wide and high, polished on both sides.
func _blade() -> void:
	for s: float in [-1, 1]:
		var z: float = 0.018 * s
		# A painted reflection of the dawn, from the floor to the sky.
		var sky: Array[Color] = [
			Color("5a4668"), Color("8a5f7a"), Color("c98978"), Color("eebf88"), Color("a9cbd6")
		]
		for i: int in range(sky.size()):
			var low: float = 0.015 + 0.97 * i / sky.size()
			var high: float = 0.015 + 0.97 * (i + 1) / sky.size()
			_quad(
				Vector3(-0.42, low, z),
				Vector3(0.42, low + 0.02, z),
				Vector3(0.42, high + (0.02 if i < 4 else 0.0), z),
				Vector3(-0.42, high, z),
				sky[i]
			)
		for i: int in range(3):
			var y: float = 0.2 + i * 0.27
			_quad(
				Vector3(-0.42, y, z * 1.2),
				Vector3(0.42, y + 0.085, z * 1.2),
				Vector3(0.42, y + 0.125 - i * 0.018, z * 1.2),
				Vector3(-0.42, y + 0.04, z * 1.2),
				Color("fff0dc")
			)
	for x: float in [-0.46, 0.46]:
		_beam(Vector3(x, 0.5, 0), Vector3(0.08, 1.0, 0.075), GOLD)
	for y: float in [0.0075, 0.9925]:
		_beam(Vector3(0, y, 0), Vector3(1.0, 0.015, 0.08), BRASS)


func _beam(centre: Vector3, size: Vector3, tone: Color) -> void:
	var h: Vector3 = size * 0.5
	for axis: int in range(3):
		var u: int = (axis + 1) % 3
		var v: int = (axis + 2) % 3
		for s: float in [-1, 1]:
			var points: PackedVector3Array = []
			for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
				var point: Vector3 = Vector3.ZERO
				point[axis] = h[axis] * s
				point[u] = h[u] * corner.x
				point[v] = h[v] * corner.y
				points.append(centre + point)
			_quad(points[0], points[1], points[2], points[3], tone.lerp(IRON, 0.08 * axis))


## Amber cabochon in a sun-shaped mount, facing +Z.
func _sunstone() -> void:
	for i: int in range(12):
		var a: float = i * TAU / 12
		var at: Vector3 = Vector3(cos(a), sin(a), 0)
		var side: Vector3 = Vector3(-sin(a), cos(a), 0) * 0.052
		var end: float = 0.36 if i % 2 else 0.295
		_face(at * 0.2 + side, at * 0.2 - side, at * end + Vector3.BACK * 0.02, GOLD)
	_rod(Vector3.FORWARD * 0.05, Vector3.BACK * 0.03, 0.235, 0.215, BRASS, 12)
	_rod(Vector3.BACK * 0.03, Vector3.BACK * 0.045, 0.215, 0.17, GOLD, 12)


func _amber() -> void:
	_rod(Vector3.ZERO, Vector3.BACK * 0.075, 0.168, 0.11, Color("f08a24"), 8)
	_rod(Vector3.BACK * 0.075, Vector3.BACK * 0.115, 0.11, 0, Color("ffc766"), 8)


## Dawn lamp on the opposite wall. Its open face looks along local +Z.
func _sunlamp() -> void:
	_rod(Vector3.ZERO, Vector3.BACK * 0.05, 0.28, 0.25, IRON, 10)
	_rod(Vector3(0, 0, 0.05), Vector3(0, 0, 0.21), 0.06, 0.06, BRASS, 7)
	_rod(Vector3(0, 0, 0.2), Vector3(0, 0, 0.42), 0.1, 0.27, GOLD, 12)
	_rod(Vector3(0, 0, 0.42), Vector3(0, 0, 0.45), 0.285, 0.285, BRASS, 12)
	for i: int in range(12):
		var a: float = i * TAU / 12
		var at: Vector3 = Vector3(cos(a), sin(a), 0)
		var side: Vector3 = Vector3(-sin(a), cos(a), 0) * 0.05
		var root: Vector3 = at * 0.28 + Vector3.BACK * 0.43
		_face(root + side, root - side, at * (0.47 if i % 2 else 0.39) + Vector3.BACK * 0.38, GOLD)


func _lens() -> void:
	_rod(Vector3.ZERO, Vector3.BACK * 0.05, 0.24, 0.16, Color("fff4c2"), 12)
	_rod(Vector3.BACK * 0.05, Vector3.BACK * 0.07, 0.16, 0, Color.WHITE, 12)


## Wooden plinth with a brass rim for a pearl in the common room.
func _stand() -> void:
	_rod(Vector3.ZERO, Vector3.UP * 0.08, 0.27, 0.23, BRASS, 8)
	_rod(Vector3.UP * 0.08, Vector3.UP * 0.66, 0.16, 0.12, OAK, 8)
	_rod(Vector3.UP * 0.66, Vector3.UP * 0.74, 0.13, 0.25, GOLD, 8)
	for i: int in range(8):
		var turn: Basis = Basis(Vector3.UP, i * TAU / 8)
		_leaf(
			Vector3.UP * 0.7,
			turn * Vector3(0, 0.96, 0.33),
			turn * Vector3(0.1, 0, 0),
			turn * Vector3(0, 0, 0.06),
			SHELL if i % 2 else NACRE
		)


## Round night-blue plate for a constellation. Its face looks along +Z.
func _plate() -> void:
	_rod(Vector3.FORWARD * 0.03, Vector3.BACK * 0.02, 0.62, 0.62, GOLD, 20)
	_rod(Vector3.BACK * 0.021, Vector3.BACK * 0.022, 0.565, 0, Color("26194f"), 20)
	for i: int in range(20):
		var angle: float = i * TAU / 20
		var at: Vector3 = Vector3(cos(angle), sin(angle), 0) * 0.592
		_rod(at, at + Vector3.BACK * 0.04, 0.018, 0.0, NACRE, 5)
