class_name BurrowArt
extends RefCounted

## Cutaway in warm layers of clay, with cool light in the deepest seams.
const SOIL: Array[Color] = [
	Color("336057"), Color("a65b42"), Color("8a4538"), Color("7a3a37"),
	Color("683138"), Color("592c38"), Color("48263a"), Color("392136"),
	Color("2d1d35"), Color("211831")
]
const INK: Color = Color("160f23")
const BLUE: Color = Color("7affe2")
const HONEY: Color = Color("ffd481")
const PAW: Color = Color("f8998e")

var _beds: Array[PackedVector2Array] = []
var _grit: PackedVector2Array = []
var _veins: Array[PackedVector2Array] = []


func _init() -> void:
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 827
	for i: int in range(SOIL.size()):
		var contour: PackedVector2Array = []
		for x: int in range(-200, 2021, 20):
			var y: float = (i - 1) * 148 + rng.randf_range(-4, 4)
			y += 28 * sin(i * 3 + x * 0.008) + 7 * sin(i * 2 + x * 0.026)
			contour.append(Vector2(x, y))
		contour.append(Vector2(2020, 1490))
		contour.append(Vector2(-200, 1490))
		_beds.append(contour)
	for i: int in range(1350):
		_grit.append(Vector2(rng.randf_range(0, 1800), rng.randf_range(32, 1200)))
	for i: int in range(10, _beds[1].size() - 12, 4):
		var root: PackedVector2Array = [_beds[1][i]]
		for segment: int in range(rng.randi_range(5, 11)):
			root.append(root[-1] + Vector2(rng.randf_range(-18, 19), rng.randf_range(9, 20)))
		_veins.append(root)


func draw(page: SchoolMenu, map: BurrowMap, view: Rect2, age: float, target: Vector2) -> void:
	page.draw_rect(view, SOIL[-1])
	for i: int in range(_beds.size()):
		if (i - 1) * 148 > view.end.y + 48:
			break
		page.draw_colored_polygon(_beds[i], SOIL[i])
		page.draw_polyline(_beds[i], Color("ff985d3a"), 4)
	if view.position.y < 172:
		_roots(page, view)
	for i: int in range(_grit.size()):
		var at: Vector2 = _grit[i]
		if view.has_point(at):
			var tint: Color = Color("ffb66438") if i % 3 == 0 else Color("210e204a")
			var length: float = 2 + i % 9
			page.draw_line(at, at + Vector2(length, sin(i) * 4), tint, 1 + length * 0.36, true)
	page.draw_texture_rect(map.texture, Rect2(Vector2.ZERO, map.SIZE), false)
	if view.position.y < 50:
		_entrance(page)
	var visible: Rect2 = view.grow(90)
	for i: int in range(map.ROCKS.size()):
		var rock: Vector3 = map.ROCKS[i]
		var at: Vector2 = Vector2(rock.x, rock.y)
		if visible.has_point(at):
			_stone(page, at, rock.z, i)
	for i: int in range(0, _grit.size(), 3):
		var at: Vector2 = _grit[i]
		if visible.has_point(at) and map.open_at(at):
			if i % 7 == 0:
				_caps(page, at, i)
			else:
				var mote: Vector2 = at + Vector2(sin(i + age), cos(i + age)) * 4
				page.draw_circle(mote, 1.8 + sin(i + age * 2), Color("ffd481ad"))
	for at: Vector2 in map.SEEDS:
		if visible.has_point(at):
			_flower(page, at, at in map.bloomed, age)
	_glow(page, map.point, Color("f7974a"), 53)
	if target.is_finite():
		page.draw_arc(target, 13, 0, TAU, 22, Color("fff5d286"), 2, true)
	var nearest: Vector2 = map.nearest()
	if nearest.is_finite() and map.point.distance_to(nearest) > 107:
		var towards: Vector2 = map.point.direction_to(nearest)
		var firefly: Vector2 = map.point + towards * (68 + 7 * sin(age * 3))
		_glow(page, firefly, HONEY, 14)
		page.draw_circle(firefly, 4.5, Color("ffefb5"))
		for i: int in range(1, 4):
			page.draw_circle(firefly - towards * (i * 6), 3.2 - 0.6 * i, HONEY)


func _roots(page: SchoolMenu, view: Rect2) -> void:
	for root: PackedVector2Array in _veins:
		if root[0].x < view.position.x - 100 or root[0].x > view.end.x + 100:
			continue
		for i: int in range(1, root.size()):
			var size: float = 1.0 - float(i) / root.size()
			page.draw_line(root[i - 1], root[i], Color("4a1f2c"), size * 15 + 1, true)
			page.draw_line(root[i - 1], root[i], Color("e482443d"), size * 6, true)
			if i % 2:
				page.draw_line(root[i], root[i] + Vector2(18, 12), Color("4a1f2c"), 2, true)
	var surface: PackedVector2Array = _beds[1]
	for i: int in range(1, surface.size() - 2):
		var tuft: Vector2 = surface[i]
		if not view.grow(40).has_point(tuft):
			continue
		var size: float = 12 + sin(i * 5.2) * 4
		page.draw_circle(tuft, size + 3, Color("452638"))
		page.draw_circle(tuft - Vector2(0, 4), size + 1, Color("2c5042"))
		for j: int in range(3):
			var blade: Vector2 = tuft + Vector2(j * 6 - 6, -6)
			var tip: Vector2 = blade + Vector2(j * 11 - 11, -16 + sin(i + j) * 8)
			var tint: Color = Color("99b74d") if j == 1 else Color("669a56")
			page.draw_colored_polygon([blade - Vector2(6, 0), tip, blade + Vector2(6, 0)], tint)


func _entrance(page: SchoolMenu) -> void:
	var top: Vector2 = Vector2(BurrowMap.START.x, -50)
	page.draw_line(top, top + Vector2(0, 91), INK, 52)
	for side: int in [-1, 1]:
		for i: int in range(4):
			var clod: Vector2 = top + Vector2(side * (31 + i * 6), 51 + i * 2)
			page.draw_circle(clod, 20 - i * 2, SOIL[2])
			page.draw_circle(clod + Vector2.UP * 5, 14 - i * 2, SOIL[1])
	_glow(page, top + Vector2.DOWN * 26, HONEY, 57)
	var axis: Vector2 = Vector2(BurrowMap.START.x, 3)
	var beam: PackedVector2Array = [
		axis + Vector2(-14, 0), axis + Vector2(14, 0),
		axis + Vector2(37, 142), axis + Vector2(-37, 142),
	]
	page.draw_polygon(
		beam, [Color("ffde7766"), Color("ffde7766"), Color.TRANSPARENT, Color.TRANSPARENT]
	)


func _stone(page: SchoolMenu, centre: Vector2, radius: float, index: int) -> void:
	var edge: PackedVector2Array = []
	var facet: Vector2 = centre - Vector2(0.38, 0.25) * radius
	for i: int in range(10):
		var spoke: Vector2 = Vector2.from_angle(i * TAU / 10 + index)
		edge.append(centre + spoke * radius * (1.0 + 0.075 * sin(i * 5 + index)))
	page.draw_circle(centre, radius + 4, Color("30182c"))
	for i: int in range(edge.size()):
		var sides: PackedVector2Array = [edge[i - 1], edge[i], facet]
		var light: float = -centre.direction_to(edge[i]).y * 0.42 + 0.5
		page.draw_colored_polygon(sides, Color("2c253f").lerp(Color("877b99"), light))
	page.draw_polyline([edge[2], facet, edge[5]], Color("302339"), 2.4)
	page.draw_line(facet, facet.lerp(edge[0], 0.62), Color("302339"), 1.7)
	for i: int in range(4):
		var at: Vector2 = centre + Vector2.from_angle(index + i * 0.3) * radius
		var point: Vector2 = at + centre.direction_to(at) * (12 + 6 * sin(i + index))
		var width: Vector2 = centre.direction_to(at).orthogonal() * 6
		page.draw_colored_polygon([at - width, point, at + width], Color("a280ba"))
		page.draw_colored_polygon([at - width, point, at], Color("efd6f0"))


func _glow(page: SchoolMenu, at: Vector2, tint: Color, radius: float) -> void:
	for i: int in range(1, 5):
		page.draw_circle(at, radius * i / 4, Color(tint, 0.09))


func _caps(page: SchoolMenu, at: Vector2, index: int) -> void:
	var tint: Color = BLUE if index % 2 else Color("dd9aff")
	_glow(page, at, tint, 19)
	for i: int in range(3):
		var base: Vector2 = at + Vector2((i - 1) * 9, 12)
		var tip: Vector2 = base + Vector2(i - 1, -8 if i != 1 else -15)
		page.draw_line(base, tip, Color("a08fa8"), 2, true)
		page.draw_arc(tip, 4 if i != 1 else 6, PI, TAU, 10, tint, 4, true)


func _flower(page: SchoolMenu, at: Vector2, open: bool, age: float) -> void:
	var centre: Vector2 = at + Vector2.UP * sin(age * 3) * 2
	var light: Color = BLUE if open else HONEY
	_glow(page, centre, light, 48 + sin(age * 3) * 7)
	for i: int in range(8):
		var ray: Vector2 = Vector2.from_angle(age * 0.46 + i * PI / 4)
		if open:
			var side: Vector2 = ray.orthogonal() * 7
			var tip: Vector2 = centre + ray * 26
			var mid: Vector2 = centre + ray * 15
			page.draw_colored_polygon([centre, mid + side, tip, mid - side], Color("48c7c0"))
			page.draw_colored_polygon([centre, mid + side, tip], Color("acffdd"))
		else:
			var length: float = 18 if i % 2 else 11
			page.draw_line(centre, centre + ray * length, HONEY, 2, true)
		page.draw_circle(centre + ray * (32 + sin(age * 2 + i) * 6), 2, light)
	page.draw_circle(centre, 10, Color("ef8838"))
	page.draw_circle(centre, 7, Color("fffac5"))


## The mole turns its nose into each bend. Mirror the local drawing on
## leftward turns so the paws stay below the eyes on either side.
func mole(
	page: SchoolMenu, at: Vector2, zoom: float, heading: Vector2, stride: float, digging: bool
) -> void:
	var facing: float = -1 if heading.x < 0 else 1
	var angle: float = (heading * facing).angle()
	page.draw_set_transform(at, angle, Vector2(facing, 1) * zoom)
	if digging:
		for i: int in range(12):
			var t: float = fposmod(stride * 0.1 + i * 0.37, 1)
			var dust: Vector2 = Vector2(26 - 56 * t, 14 + sin(t * PI) * (8 + i))
			page.draw_circle(dust, 5 - 4 * t, SOIL[1 + i % 4])
	var bob: float = sin(stride * 2) * 1.6
	var head: Vector2 = Vector2(12, -3 + bob)
	var hip: Vector2 = Vector2(-9, bob)
	page.draw_line(hip, hip + Vector2(-19, 8), PAW, 4, true)
	_paw(page, Vector2(17, 8) - Vector2(cos(stride), sin(stride)) * 8)
	page.draw_circle(hip, 18, INK)
	page.draw_circle(hip, 16, Color("42436a"))
	page.draw_arc(hip, 14, PI, TAU, 15, Color("696d93"), 2, true)
	page.draw_circle(hip + Vector2(-8 + 5 * cos(stride), 13), 5, PAW)
	page.draw_line(hip, hip + Vector2(-21, -12 + bob), Color("c64040"), 7, true)
	page.draw_line(Vector2(-2, -17), Vector2(0, 15), Color("e45b44"), 10, true)
	for y: int in [-12, 0, 12]:
		page.draw_line(Vector2(-5, y), Vector2(1, y - 2), HONEY, 3, true)
	page.draw_circle(head, 17, INK)
	page.draw_circle(head, 15, Color("515278"))
	page.draw_arc(head, 14, PI * 1.17, PI * 1.8, 15, Color("8284ab"), 2, true)
	page.draw_circle(head + Vector2(7, 5), 9, Color("ffe6bc"))
	page.draw_circle(head + Vector2(1, -3), 5, INK)
	page.draw_circle(head + Vector2(2, -5), 1.8, Color.WHITE)
	var nose: Vector2 = head + Vector2(16, 2)
	for i: int in [-1, 0, 1]:
		var root: Vector2 = nose + Vector2(-8, 4)
		page.draw_line(root, root + Vector2(10, i * 4 + 3), Color("fff7de"), 1, true)
	page.draw_circle(nose, 5, Color("fa8191"))
	page.draw_circle(nose + Vector2(1, -2), 1.6, Color("fff5d2"))
	_paw(page, Vector2(13, 11) + Vector2(cos(stride), sin(stride)) * 8)


func _paw(page: SchoolMenu, at: Vector2) -> void:
	page.draw_circle(at, 8, INK)
	page.draw_circle(at, 6, PAW)
	for finger: int in [-1, 0, 1]:
		var base: Vector2 = at + Vector2(3, finger * 3)
		page.draw_line(base, base + Vector2(6, finger * 1.5 + 2), Color("ffedc5"), 2, true)
