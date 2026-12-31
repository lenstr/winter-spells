class_name CloudDistrict
extends CloudOrnaments

const GRASS: Color = Color("80d8b5")
const MEADOW: Color = Color("64bcad")
const PATH: Color = Color("ffecd3")
const PETALS: Color = Color("ff90b7")
const AMETHYST: Color = Color("927ede")
const SUNSET: Color = Color("f77079")


func land() -> void:
	for area: Rect2 in CloudIsland.LAND:
		var middle: Vector2 = area.get_center()
		var base := Vector3(middle.x, -0.07, middle.y)
		var extent := Vector3(area.size.x, 0, area.size.y)
		_beam(base + Vector3.DOWN * 1.15, extent + Vector3.UP * 2.3, LAVENDER)
		_beam(base + Vector3.DOWN * 2.2, extent + Vector3(0.7, 0.6, 0.7), GOLD)
		_beam(base + Vector3.DOWN * 3.9, extent + Vector3(-2, 3.1, 0), INDIGO)
		_beam(base + Vector3.DOWN * 5.4, extent + Vector3(-1, 0.31, 0), ICE)
		_strip(base + Vector3.UP * 0.016, Vector3.RIGHT * extent.x / 2, Vector3.BACK * extent.z / 2, GRASS)
		for side: int in [-1, 1]:
			var edge: Vector3 = base + Vector3.RIGHT * (extent.x / 2 - 0.8) * side
			_beam(edge, Vector3(1.6, 0.26, extent.z), PORCELAIN)
	# Broken facets on the underside catch the last light through the cloud banks.
	for side: int in [-1, 1]:
		for i: int in range(10):
			var x: float = side * (21 + 13.2 * i)
			var keel_at := Vector3(x, -5.3, 70)
			_rod(keel_at, keel_at + Vector3.DOWN * (8 + 4 * sin(x)), 12, 0, WATER if i % 2 else AZURE, 6)
			var rim := Vector3(side * (9 + i * 14), -1.32, 84.2)
			_spark(rim, 1.09, MILK)
			var high := rim + Vector3.UP * 0.41
			var low := rim + Vector3.DOWN * (8.5 + 2.3 * sin(i))
			var edge := Vector3.RIGHT * 6.95
			_face(high - edge, high + edge, low, COBALT if i % 2 else AZURE)
			_rod(high - edge, low, 0.13, 0.24, GOLD, 5)
			_rod(high + edge, low, 0.13, 0.24, GOLD, 5)
			_rod(low, low + Vector3.DOWN * 4.13, 0.79, 0, ICE, 6)
		for i: int in range(6):
			var root := Vector3(side * 89, -4.8, -161 + i * 33)
			_rod(root, root + Vector3.DOWN * (29 + 10 * cos(i * 2)), 72, 0, LAVENDER, 8)
	_avenues()
	_dock()


func _avenues() -> void:
	for side: int in [-1, 1]:
		for z: float in [0, -32]:
			var start: float = 39 if z == 0 else 103
			var width: float = 183 - start
			_road(Vector3((183 + start) * 0.5 * side, -0.04, z), Vector3.RIGHT, width)
		_road(Vector3(150 * side, -0.035, -67), Vector3.BACK, 190)
		_road(Vector3(120 * side, -0.035, -89), Vector3.BACK, 205)
		_road(Vector3(181 * side, -0.035, -68), Vector3.BACK, 180)
		_road(Vector3(76 * side, -0.035, 22), Vector3.BACK, 44)
		for z: int in [-75, -111, -155]:
			_road(Vector3(150 * side, -0.04, z), Vector3.RIGHT, 62)
		for x: int in range(51, 144, 15):
			var at := Vector3(x * side, -0.048, 37)
			_strip(at, Vector3.RIGHT * 6.8, Vector3.BACK * 12.5, Color("9bdfbe"))
			for j: int in range(6):
				var root := at + Vector3(3.1 * cos(j * 3.4), 0.01, j * 4.2 - 10.1)
				_spark(root, 1.42, Color("fcf6bf") if side > 0 else Color("bde4ff"), 5, false)
	_road(Vector3(0, -0.041, -218), Vector3.RIGHT, 282)


func _road(at: Vector3, along: Vector3, span: float) -> void:
	var direction: Vector3 = along * span * 0.5
	var cross: Vector3 = along.cross(Vector3.UP)
	_strip(at, direction, cross * 3.8, PATH)
	for side: int in [-1, 1]:
		var border: Vector3 = at + cross * side * 3.45 + Vector3.UP * 0.004
		_strip(border, direction, cross * 0.105, GOLD)
	for i: int in range(4, int(span), 5):
		var star: Vector3 = at - direction + along * i + Vector3.UP * 0.013
		_strip(star, along * 0.5 + cross * 0.5, along * 0.5 - cross * 0.5, PORCELAIN)


func _dock() -> void:
	var strip := Vector3(0, 0.008, 60)
	_strip(strip, Vector3.RIGHT * 11, Vector3.BACK * 24, PORCELAIN)
	_strip(strip + Vector3.UP * 0.006, Vector3.RIGHT * 5, Vector3.BACK * 24, INDIGO)
	for side: int in [-1, 1]:
		for x: float in [4.1, 4.75, 10.75]:
			_strip(strip + Vector3(side * x, 0.011, 0), Vector3.RIGHT * 0.082, Vector3.BACK * 24, GOLD)
		for i: int in range(11):
			var stem := Vector3(1.5 * side, 0.025, 39 + i * 4.0)
			var tip := Vector3(4.3 * side, 0.025, stem.z + 1.4)
			_leaf(stem, tip, Vector3.BACK * 0.5, Vector3.UP * 0.01, FROST)
		for i: int in range(11):
			var gem := Vector3(8.7 * side, 0.039, 39 + i * 4.0)
			_spark(gem, 1.31, AZURE, 4, false)
	var crest := Vector3(0, 0.042, 60)
	_circle(crest, 6.03, 6.03, AZURE)
	_circle(crest + Vector3.UP * 0.009, 5.94, 0.23, SUNLIGHT)
	_circle(crest + Vector3.UP * 0.012, 5.39, 0.075, MILK)
	_spark(crest + Vector3.UP * 0.015, 5.31, SUNLIGHT, 8, false)


func lamp() -> void:
	_tier(0, 0.4, 0.49, 0.39, LAVENDER)
	_tier(0.4, 0.54, 0.43, 0.39, GOLD)
	_tier(0.52, 2.82, 0.27, 0.13, INDIGO)
	_tier(2.82, 3.23, 0.16, 0.59, GOLD)
	_tier(3.22, 3.51, 0.61, 0.51, AZURE)
	_ball(Vector3.UP * 3.86, Vector3(0.45, 0.71, 0.45), SUNLIGHT, 6, 4)
	_tier(4.36, 4.55, 0.57, 0.51, GOLD)
	_tier(4.53, 5.38, 0.53, 0, AZURE)


func blossom() -> void:
	_tier(0, 4.1, 0.57, 0.28, OAK, 6)
	for i: int in range(5):
		var dir := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 5)
		var centre := dir * 2.1 + Vector3.UP * (4.72 + sin(1.9 * i))
		_rod(Vector3.UP * 2.65, centre, 0.32, 0.21, BRASS, 5)
		_ball(centre, Vector3(2.2, 1.87, 2.12), PETALS if i % 2 else SHELL, 6, 3)
		_ball(centre + dir * 1.1 + Vector3.UP, Vector3(1.08, 0.89, 1.08), NACRE, 5, 3)
		_leaf(dir * 0.85, dir * 2.56 + Vector3.UP * 0.92, dir.cross(Vector3.UP) * 0.74, Vector3.UP, MEADOW)
	_ball(Vector3.UP * 6.62, Vector3(2.9, 2.5, 2.55), SHELL, 6, 4)


func bouquet() -> void:
	# Two small triangles per leaf. Little of this detail is visible in flight.
	for i: int in range(9):
		var root := Vector3(cos(i * 2.41) * (1.4 + i * 0.18), 0, sin(i * 2.41) * 1.8)
		var high := root + Vector3.UP * (0.25 + 0.32 * absf(sin(i)))
		_face(root + Vector3.LEFT * 0.12, root + Vector3.RIGHT * 0.1, high, MOSS)
		var hue: Color = [MILK, PETALS, SUNLIGHT, AMETHYST][i % 4]
		var tip := high + Vector3.UP * 0.26
		for j: int in range(3):
			var petal := Vector3.RIGHT.rotated(Vector3.UP, TAU * j / 3)
			_face(high, tip + petal * 0.24, tip + petal.rotated(Vector3.UP, 2.09) * 0.24, hue)


func mill() -> void:
	_tier(0, 0.8, 3.92, 3.73, LAVENDER)
	_tier(0.8, 1.31, 3.73, 3.68, GOLD)
	_tier(1.3, 12.2, 3.66, 2.32, MILK)
	_tier(12.1, 12.6, 2.87, 3.27, GOLD)
	_tier(12.6, 16.9, 3.27, 0, SUNSET)
	_ball(Vector3.UP * 16.9, Vector3.ONE * 0.28, SUNLIGHT)
	for i: int in range(8):
		var dir := Vector3.BACK.rotated(Vector3.UP, i * PI / 4)
		_rod(dir * 3.39 + Vector3.UP * 3.9, dir * 3.0 + Vector3.UP * 7.8, 0.3, 0.26, INDIGO, 4)
		_rod(dir * 3.39 + Vector3.UP * 3.68, dir * 3.39 + Vector3.UP * 4.07, 0.37, 0.37, GOLD, 4)
	_rod(Vector3.UP * 10, Vector3(0, 10, 4.12), 0.49, 0.35, OAK)


func sails() -> void:
	_ball(Vector3.ZERO, Vector3.ONE * 0.83, GOLD, 7, 4)
	for i: int in range(4):
		var ray := Vector3.UP.rotated(Vector3.BACK, i * PI / 2)
		var cross: Vector3 = ray.cross(Vector3.BACK)
		_rod(Vector3.ZERO, ray * 7, 0.16, 0.1, BRASS, 5)
		for step: int in range(5):
			var edge := ray * (2.1 + 0.98 * step)
			var hue: Color = FROST if step % 2 else AZURE
			_quad(edge, edge + cross * 1.72, edge + cross * 1.72 + ray * 0.96, edge + ray * 0.96, hue)


## The glazed north gallery has one true entrance at each end. The other
## arches are inset coloured windows with raised stone sills.
func passage(outer: bool, hue: Color) -> void:
	var high: float = 10.1 if outer else 8.6
	_beam(Vector3.UP * high * 0.5, Vector3(10, high, 0.83), PORCELAIN)
	_beam(Vector3.UP * 0.61, Vector3(10, 1.22, 1.04), hue.darkened(0.33))
	_beam(Vector3.UP * 1.25, Vector3(10, 0.16, 1.12), GOLD)
	_beam(Vector3.UP * 6.54, Vector3(10, 0.39, 1.09), LAVENDER)
	_beam(Vector3.UP * 6.79, Vector3(10, 0.11, 1.16), GOLD)
	for x: float in [-4.78, 4.78]:
		var root := Vector3.RIGHT * x
		_rod(root, root + Vector3.UP * 7.8, 0.64, 0.49, MILK, 6)
		_rod(root + Vector3.UP * 0.1, root + Vector3.UP * 0.76, 0.81, 0.62, LAVENDER, 6)
		_rod(root + Vector3.UP * 5.85, root + Vector3.UP * 6.33, 0.55, 0.82, GOLD, 6)
	for side: int in [-1, 1]:
		var face: Vector3 = Vector3.BACK * (0.432 * side)
		for x: float in [-2.32, 0, 2.32]:
			var sill := face + Vector3(x, 1.32, 0)
			var tip := sill + Vector3.UP * (4.72 if x == 0 else 3.88)
			var upper := tip + Vector3.DOWN * 1.32
			var edge := Vector3.RIGHT * 0.99
			_quad(sill - edge, sill + edge, upper + edge, upper - edge, hue.darkened(0.35))
			_face(upper - edge, upper + edge, tip, hue)
			var apex := upper + Vector3.BACK * 0.028 * side
			_quad(apex - edge, apex + Vector3.UP * 1.25, apex + edge, apex + Vector3.DOWN * 1.37, hue)
			var glint := apex + Vector3.BACK * 0.18 * side
			_spark(glint, 0.71, SUNLIGHT, 4)
		_spark(face + Vector3(0, 7.47, side * 0.14), 0.53, GOLD)
	if outer:
		_beam(Vector3.UP * 9.91, Vector3(10, 0.4, 1.55), GOLD)
		for x: float in [-3.35, 0, 3.35]:
			var root := Vector3(x, 10.1, 0)
			_rod(root, root + Vector3.UP * 1.59, 0.91, 0.54, PORCELAIN, 6)
			_rod(root + Vector3.UP * 1.59, root + Vector3.UP * 3.72, 0.69, 0, AZURE, 6)


func vault() -> void:
	# The beam spans without descending into the player's camera reach.
	_beam(Vector3.UP * 8.81, Vector3(190, 0.82, 130), LAVENDER)
	_beam(Vector3.UP * 9.33, Vector3(190, 0.23, 130), COBALT)
	for row: int in range(CloudIsland.ROWS):
		for col: int in range(CloudIsland.COLUMNS):
			var centre := Vector3((col - 9) * 10, 0, (6 - row) * 10)
			var hue: Color = gallery_colour(centre.x)
			var alt: float = 0.22 if (row + col) % 2 else 0.14
			_strip(centre, Vector3.RIGHT * 5, Vector3.BACK * 5, PORCELAIN.lerp(hue, alt))
			var motif: int = CloudGallery.region(centre + Vector3.FORWARD * 101)
			var silk: Color = CloudGallery.SILKS[motif]
			_strip(centre + Vector3.UP * 0.012, Vector3.RIGHT, Vector3.BACK, silk)
			_spark(centre + Vector3.UP * 0.019, 0.95, SUNLIGHT, 4, false)
			var rib := centre + Vector3.UP * 8.32
			for i: int in [-1, 1]:
				var diag := Vector3(4.99, 0, i * 4.99)
				_strip(rib, diag, Vector3(-i * 0.11, 0, 0.11), MILK)
				_strip(centre + Vector3(i * 4.85, 0.006, 0), Vector3.RIGHT * 0.11, Vector3.BACK * 5, hue)
				_strip(centre + Vector3(0, 0.006, i * 4.85), Vector3.RIGHT * 5, Vector3.BACK * 0.11, hue)
			_spark(rib + Vector3.DOWN * 0.05, 1.37, SUNLIGHT, 8, false)
			if (col + row) % 3 == 0:
				_rod(rib, rib + Vector3.DOWN * 1.48, 0.43, 0, SUNLIGHT, 5)
	for z: float in [-65, 65]:
		_beam(Vector3(0, 7.45, z), Vector3(10, 1.98, 1.01), PORCELAIN)
		_beam(Vector3(0, 6.44, z), Vector3(10, 0.18, 1.18), GOLD)
		for side: int in [-1, 1]:
			var root := Vector3(4.7 * side, 0, z)
			_rod(root, root + Vector3.UP * 6.46, 0.43, 0.34, GOLD, 7)
	for x: int in range(-80, 81, 20):
		for z: int in range(-50, 51, 20):
			var roof := Vector3(x, 9.44, z)
			_rod(roof, roof + Vector3.UP * 5, 9.8, 4.6, AZURE, 8)
			_rod(roof + Vector3.UP * 5, roof + Vector3.UP * 5.34, 4.7, 4.5, GOLD, 8)
			_rod(roof + Vector3.UP * 5.34, roof + Vector3.UP * 10, 4.55, 0, WATER, 8)
			_rod(roof + Vector3.UP * 9.5, roof + Vector3.UP * 12.41, 0.65, 0, SUNLIGHT, 5)


static func gallery_colour(x: float) -> Color:
	if x < -33:
		return Color("7452b7")
	if x > 33:
		return Color("159d9e")
	return COBALT


func observatory() -> void:
	_beam(Vector3.UP * 13.5, Vector3(50, 0.58, 30), INDIGO)
	_beam(Vector3.UP * 13.89, Vector3(51, 0.28, 31), GOLD)
	_tier(14, 15, 14.55, 14, INDIGO, 24)
	_tier(15, 15.58, 14, 13.83, GOLD, 24)
	_tier(15.56, 23.88, 13.83, 7.1, AZURE, 24)
	_tier(23.86, 26.7, 7.1, 0.2, SUNLIGHT, 24)
	_rod(Vector3.UP * 26, Vector3.UP * 34, 0.33, 0.15, GOLD)
	_spark(Vector3.UP * 33, 3.2, SUNLIGHT)
	_strip(Vector3.ZERO, Vector3.RIGHT * 25, Vector3.BACK * 15, INDIGO)
	_circle(Vector3.UP * 0.015, 13.26, 0.34, GOLD)
	_circle(Vector3.UP * 0.018, 11.2, 0.13, WATER)
	_circle(Vector3.UP * 0.019, 8.2, 0.22, AZURE)
	_spark(Vector3.UP * 0.026, 9.85, SUNLIGHT, 12, false)
	for i: int in range(24):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * TAU / 24)
		var fluke := ray.cross(Vector3.UP) * 0.42
		var seal := ray * 12.22 + Vector3.UP * 0.023
		_strip(seal, ray * 0.46 + fluke, fluke - ray * 0.46, SUNLIGHT)
		var light := Vector3.UP * 13.15 + ray * 11.6
		_rod(light, light + Vector3.DOWN * (1.42 + sin(i)), 0.44, 0.05, WATER, 6)
		_rod(ray * 13.9 + Vector3.UP * 15.5, ray * 7.12 + Vector3.UP * 23.9, 0.17, 0.11, GOLD, 4)
	for side: int in [-1, 1]:
		_beam(Vector3(25 * side, 11.56, 0), Vector3(1, 3.2, 30), INDIGO)
		_beam(Vector3(0, 11.56, 15 * side), Vector3(50, 3.2, 1), INDIGO)
		for i: int in range(-2, 3):
			var high := Vector3(i * 10, 11.55, side * 14.4)
			_spark(high, 1.51, SUNLIGHT)


func fountain() -> void:
	_tier(0, 0.62, 2.71, 2.91, PORCELAIN, 16)
	_tier(0.62, 0.77, 2.98, 2.87, GOLD, 16)
	_circle(Vector3.UP * 0.77, 2.88, 2.88, WATER)
	_tier(0.77, 1.87, 0.73, 0.32, LAVENDER)
	_tier(1.87, 2.44, 0.35, 1.72, MILK)
	_tier(2.44, 2.62, 1.79, 1.84, GOLD)
	_circle(Vector3.UP * 2.65, 1.82, 1.82, WATER)
	_tier(2.62, 3.21, 0.44, 0.31, LAVENDER)
	_tier(3.21, 3.62, 0.27, 0.94, MILK)
	_tier(3.62, 3.81, 0.94, 1, GOLD)
	_ball(Vector3.UP * 4.12, Vector3(0.75, 0.54, 0.75), WATER)
	_spark(Vector3.UP * 5, 0.88, GOLD)
	for i: int in range(8):
		var ray := Vector3.RIGHT.rotated(Vector3.UP, i * PI / 4)
		var upper := ray * 0.77 + Vector3.UP * 3.93
		var middle := ray * 1.45 + Vector3.UP * 2.53
		_rod(upper, upper + ray * 0.35, 0.17, 0.13, WATER, 5)
		_rod(upper + ray * 0.35, middle, 0.12, 0.18, FROST, 5)
		_rod(middle, middle + ray * 0.59, 0.24, 0.18, WATER, 5)
		_rod(middle + ray * 0.59, ray * 2.52 + Vector3.UP * 0.64, 0.18, 0.25, ICE, 5)


func pennant() -> void:
	_tier(0, 0.72, 1.01, 0.72, LAVENDER, 8)
	_tier(0.71, 0.96, 0.77, 0.71, GOLD, 8)
	_tier(0.96, 10.77, 0.47, 0.28, MILK, 8)
	_tier(10.77, 11.63, 0.31, 0.91, AZURE, 8)
	_tier(11.62, 12.06, 0.98, 0.88, GOLD, 8)
	_ball(Vector3.UP * 12.96, Vector3(0.81, 1.15, 0.81), WATER, 6, 4)
	_tier(14.03, 15.13, 0.32, 0, GOLD, 6)
	var top := Vector3(0, 10.61, 0.48)
	var hem := top + Vector3.DOWN * 5.41
	var tip := hem + Vector3.DOWN * 2
	var side := Vector3.RIGHT * 1.84
	_rod(top - side * 1.3, top + side * 1.3, 0.14, 0.14, GOLD, 7)
	_quad(top - side, top + side, hem + side, hem - side, INDIGO)
	_face(hem - side, hem + side, tip, AZURE)
	_spark(top + Vector3(0, -2.7, 0.03), 1.65, SUNLIGHT, 8)
	for s: int in [-1, 1]:
		_rod(top + side * s, hem + side * s, 0.09, 0.09, GOLD, 4)
		_rod(hem + side * s, tip, 0.095, 0.085, GOLD, 4)
