class_name BurrowMap
extends RefCounted

## Each pupil keeps their own tunnels between visits. A fixed-size cutaway
## records excavated soil, so going round in circles never grows a path list.
const SIZE: Vector2 = Vector2(1800, 1200)
const START: Vector2 = Vector2(900, 187)
const SEEDS: Array[Vector2] = [
	Vector2(1045, 335), Vector2(384, 120), Vector2(154, 771),
	Vector2(726, 603), Vector2(825, 1040), Vector2(1534, 470),
	Vector2(1640, 1026),
]
const ROCKS: Array[Vector3] = [
	Vector3(925, 400, 58), Vector3(200, 476, 44), Vector3(536, 346, 74),
	Vector3(792, 746, 45), Vector3(1148, 705, 57), Vector3(500, 930, 57),
	Vector3(1349, 250, 58), Vector3(1566, 846, 71), Vector3(1145, 1035, 47)
]
const RESOLUTION: float = 0.5
const CUT: int = 19
const RIM: Array[Color] = [
	Color("e59958"), Color("964d3b"), Color("4a2636"), Color("1d1429"),
	Color("100e22")
]
const RADII: Array[int] = [CUT, 18, 16, 14, 12]

var point: Vector2 = START
var bloomed: Array[Vector2] = []
var texture: ImageTexture
var _image: Image = Image.create_empty(
	int(SIZE.x * RESOLUTION), int(SIZE.y * RESOLUTION), false, Image.FORMAT_RGBA8
)
var _stamp: Image
var _last: Vector2 = START


func _init() -> void:
	var trace: PackedVector2Array = []
	# A root shaft forks into old galleries. The seed beds lie beyond
	# them, in fresh soil. There is more than one way around each rock.
	_gallery(trace, [Vector2(900, 26), START, Vector2(831, 302), Vector2(690, 382),
		Vector2(664, 487), Vector2(490, 571), Vector2(324, 501), Vector2(340, 324),
		Vector2(228, 222), Vector2(114, 272)])
	_gallery(trace, [Vector2(340, 324), Vector2(465, 208), Vector2(648, 190),
		Vector2(741, 133), START, Vector2(1143, 224), Vector2(1210, 133),
		Vector2(1468, 122), Vector2(1567, 243), Vector2(1653, 259)])
	_gallery(trace, [Vector2(490, 571), Vector2(468, 736), Vector2(286, 708),
		Vector2(257, 880), Vector2(154, 975), Vector2(286, 1072), Vector2(519, 1080),
		Vector2(642, 944), Vector2(608, 818), Vector2(468, 736)])
	_gallery(trace, [Vector2(664, 487), Vector2(873, 536), Vector2(1084, 476),
		Vector2(1179, 341), Vector2(1143, 224)])
	_gallery(trace, [Vector2(1179, 341), Vector2(1386, 409), Vector2(1400, 556),
		Vector2(1553, 608), Vector2(1664, 535), Vector2(1690, 366), Vector2(1567, 243)])
	_gallery(trace, [Vector2(873, 536), Vector2(937, 683), Vector2(919, 854),
		Vector2(745, 910), Vector2(642, 944)])
	_gallery(trace, [Vector2(919, 854), Vector2(996, 1034), Vector2(1096, 898),
		Vector2(1300, 857), Vector2(1268, 694), Vector2(1400, 556)])
	_gallery(trace, [Vector2(1300, 857), Vector2(1385, 1020), Vector2(1480, 1089)])
	_stamp = Image.create_empty(CUT * 2 + 1, CUT * 2 + 1, false, Image.FORMAT_RGBA8)
	var offset: Vector2i = Vector2i.ONE * CUT
	var area: Rect2i = Rect2i(Vector2i.ZERO, _stamp.get_size())
	# Stamp the rim of every tunnel before its centre. Otherwise the
	# edge of one impression would close the one just behind it.
	for i: int in range(RADII.size()):
		_stamp.fill(Color.TRANSPARENT)
		_disk(RADII[i], RIM[i])
		for p: Vector2 in trace:
			_image.blit_rect_mask(_stamp, _stamp, area, Vector2i(p) - offset)
	for i: int in range(RADII.size()):
		_disk(RADII[i], RIM[i])
	texture = ImageTexture.create_from_image(_image)


func _gallery(trace: PackedVector2Array, points: Array[Vector2]) -> void:
	for i: int in range(points.size() - 1):
		var start: Vector2 = points[i]
		var finish: Vector2 = points[i + 1]
		var previous: Vector2 = points[maxi(i - 1, 0)]
		var after: Vector2 = points[mini(i + 2, points.size() - 1)]
		var count: int = ceili(start.distance_to(finish) / 8)
		for j: int in range(count + 1):
			var at: Vector2 = start.cubic_interpolate(finish, previous, after, float(j) / count)
			trace.append((at * RESOLUTION).round())


func _disk(radius: int, tint: Color) -> void:
	for x: int in range(-radius, radius + 1):
		for y: int in range(-radius, radius + 1):
			if x * x + y * y <= radius * radius:
				_stamp.set_pixel(CUT + x, CUT + y, tint)


func nearest() -> Vector2:
	var target: Vector2 = Vector2.INF
	for seed_at: Vector2 in SEEDS:
		if seed_at not in bloomed and point.distance_to(seed_at) < point.distance_to(target):
			target = seed_at
	return target


func open_at(at: Vector2) -> bool:
	var pixel: Color = _image.get_pixelv(Vector2i(at * RESOLUTION))
	return pixel.a > 0 and pixel.r8 <= RIM[-1].r8


## Slide along bedrock. A light probe at the nose slows us in compact
## earth. Stamp only the swept area and never fill in an old junction.
func move(heading: Vector2, distance: float) -> bool:
	# Look just beyond the circle dug on the previous step.
	var probe: float = (RADII[-1] + 2.0) / RESOLUTION
	var digging: bool = not open_at(point + heading * probe)
	var next: Vector2 = point + heading * distance * (0.61 if digging else 1.0)
	var margin: Vector2 = Vector2.ONE * 46
	next = next.clamp(margin, SIZE - margin)
	for rock: Vector3 in ROCKS:
		var centre: Vector2 = Vector2(rock.x, rock.y)
		if next.distance_to(centre) < rock.z + 27:
			next = centre + centre.direction_to(next) * (rock.z + 27)
	point = next
	if _last.distance_to(point) >= 5:
		_last = point
		_excavate(Vector2i((point * RESOLUTION).round()))
	return digging


func _excavate(at: Vector2i) -> void:
	var changed: bool = false
	for x: int in range(-CUT, CUT + 1):
		for y: int in range(-CUT, CUT + 1):
			var tint: Color = _stamp.get_pixel(CUT + x, CUT + y)
			if not tint.a:
				continue
			var before: Color = _image.get_pixel(at.x + x, at.y + y)
			if not before.a or before.r > tint.r:
				_image.set_pixel(at.x + x, at.y + y, tint)
				changed = true
	if changed:
		texture.update(_image)
