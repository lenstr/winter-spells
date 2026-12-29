@tool
class_name RiverCourse
extends RefCounted

## The shape of the river in numbers. Walking, the lens, the compass and the
## visible bed all ask this one place for the distance along the current, the
## offset from its middle and the height of the ground.
const STRIDE: float = 2.5
const CELL: float = 2.0
## Banks rise to the surface within this distance beyond the flat bed.
const BANK: float = 5.2
const SURFACE: float = 8.6
var length: float
var _points: PackedVector2Array = []
var _heights: PackedFloat32Array = []
var _widths: PackedFloat32Array = []
var _origin: Vector3
## Level ground under a dwelling, as X, Z and radius in world coordinates.
var _pads: Array[Vector3] = []
var _nearest: Dictionary[Vector2i, int] = {}
var _coarse: Dictionary[Vector2i, PackedInt32Array] = {}
var _asked: Vector2 = Vector2.INF
var _answer: Vector2


func _init(
	curve: Curve3D, widths: PackedFloat32Array, pads: Array[Vector3], origin: Vector3
) -> void:
	_origin = origin
	length = curve.get_baked_length()
	var count: int = ceili(length / STRIDE)
	for i: int in range(count + 1):
		var s: float = length * i / count
		var at: Vector3 = origin + curve.sample_baked(s, true)
		_points.append(Vector2(at.x, at.z))
		_heights.append(at.y)
		var place: float = s / length * (widths.size() - 1)
		var first: int = clampi(floori(place), 0, widths.size() - 2)
		_widths.append(lerpf(widths[first], widths[first + 1], smoothstep(0, 1, place - first)))
	for pad: Vector3 in pads:
		_pads.append(pad + Vector3(origin.x, origin.z, 0))
	for i: int in range(_points.size()):
		var home: Vector2i = _block(_points[i])
		for x: int in range(-2, 3):
			for y: int in range(-2, 3):
				var key: Vector2i = home + Vector2i(x, y)
				if not _coarse.has(key):
					_coarse[key] = PackedInt32Array()
				_coarse[key].append(i)


static func _block(at: Vector2) -> Vector2i:
	return Vector2i((at / 16.0).floor())


func _closest(at: Vector2) -> int:
	var cell: Vector2i = Vector2i((at / CELL).floor())
	if _nearest.has(cell):
		return _nearest[cell]
	var middle: Vector2 = (Vector2(cell) + Vector2.ONE * 0.5) * CELL
	var best: int = -1
	var gap: float = INF
	var near: PackedInt32Array = _coarse.get(_block(middle), PackedInt32Array())
	for i: int in near:
		var away: float = middle.distance_squared_to(_points[i])
		if away < gap:
			gap = away
			best = i
	_nearest[cell] = best
	return best


## Distance along the current and signed offset from its middle, positive on
## the right bank. Far from the river the first number is negative.
func locate(at: Vector2) -> Vector2:
	if at == _asked:
		return _answer
	_asked = at
	var i: int = _closest(at)
	if i < 0:
		_answer = Vector2(-1, INF)
		return _answer
	var best: float = INF
	var step: float = length / (_points.size() - 1)
	for k: int in range(maxi(0, i - 1), mini(_points.size() - 1, i + 1)):
		var a: Vector2 = _points[k]
		var way: Vector2 = _points[k + 1] - a
		var t: float = clampf((at - a).dot(way) / way.length_squared(), 0, 1)
		var off: Vector2 = at - a - way * t
		var gap: float = off.length_squared()
		if gap < best:
			best = gap
			_answer = Vector2((k + t) * step, sqrt(gap) * (1.0 if way.cross(off) >= 0 else -1.0))
	return _answer


func _mix(values: PackedFloat32Array, s: float) -> float:
	var at: float = clampf(s / length, 0, 1) * (values.size() - 1)
	var i: int = mini(floori(at), values.size() - 2)
	return lerpf(values[i], values[i + 1], at - i)


func width(s: float) -> float:
	return _mix(_widths, s)


## The middle of the bed. An offset moves the point towards the right bank.
func spot(s: float, offset: float = 0) -> Vector2:
	var at: float = clampf(s / length, 0, 1) * (_points.size() - 1)
	var i: int = mini(floori(at), _points.size() - 2)
	var middle: Vector2 = _points[i].lerp(_points[i + 1], at - i)
	return middle if offset == 0 else middle + along(s).orthogonal() * -offset


## Direction of the current, smooth across the samples.
func along(s: float) -> Vector2:
	var a: float = clampf(s - STRIDE, 0, length - STRIDE)
	return spot(a).direction_to(spot(a + STRIDE * 2 if s > STRIDE else a + STRIDE))


## Facing downstream, in the convention of the walker.
func heading(s: float) -> float:
	var way: Vector2 = along(s)
	return atan2(-way.x, -way.y)


## Metres beyond the flat bed. The edge wanders, so no bank is a straight wall.
func beyond(at: Vector2, s: float, offset: float) -> float:
	var shift: float = 0.55 * sin(at.x * 0.37 + at.y * 0.21) + 0.35 * sin(at.y * 0.83 - at.x * 0.29)
	return absf(offset) - width(s) + shift


static func bank(edge: float) -> float:
	var climb: float = clampf((edge + 1.2) / BANK, 0, 1)
	return 9.3 * climb * sqrt(climb)


func ground(at: Vector2) -> float:
	var place: Vector2 = locate(at)
	if place.x < 0:
		return _origin.y + SURFACE
	return surface(at, place.x, place.y)


func surface(at: Vector2, s: float, offset: float) -> float:
	var rough: float = 0.13 * sin(at.x * 0.61 + 0.4) * cos(at.y * 0.53)
	rough += 0.07 * sin(at.x * 1.37 - at.y * 1.13)
	for pad: Vector3 in _pads:
		var gap: float = Vector2(pad.x, pad.y).distance_to(at) - pad.z
		if gap < 3:
			rough *= smoothstep(0, 3, gap)
	return _mix(_heights, s) + rough + bank(beyond(at, s, offset))


## The bright underside of the river, level along its whole length.
func ceiling() -> float:
	return _origin.y + SURFACE
