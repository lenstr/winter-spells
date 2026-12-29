@tool
class_name Masonry
extends Node3D

## A course of stones on a wall, a floor or the inside of a barrel vault.
## The face looks along local +Z, up for a floor and down for a vault.
enum Kind { WALL, FLOOR, VAULT }

@export var kind: Kind = Kind.WALL:
	set(value):
		kind = value
		_queue()
## Length and height. For a vault the second value is the span.
@export var extent: Vector2 = Vector2(6, 4):
	set(value):
		extent = value.max(Vector2(0.4, 0.4))
		_queue()
@export var stone: Vector2 = Vector2(1.15, 0.62):
	set(value):
		stone = value.max(Vector2(0.2, 0.2))
		_queue()
@export_range(0.0, 1.0, 0.01) var thickness: float = 0.6:
	set(value):
		thickness = value
		_queue()
@export var two_sided: bool = false:
	set(value):
		two_sided = value
		_queue()
@export var tint: Color = Color(0.052, 0.125, 0.185):
	set(value):
		tint = value
		_queue()
@export_range(0, 1, 0.01) var wear: float = 0.5:
	set(value):
		wear = value
		_queue()
@export var pattern: int = 1:
	set(value):
		pattern = value
		_queue()
@export_group("Проём")
## Measured from the middle of the bottom edge. Zero width closes it.
@export var opening: Rect2 = Rect2(0, 0, 0, 0):
	set(value):
		opening = value
		_queue()
## Height of the semicircular head above the opening.
@export_range(0, 3, 0.01) var arch: float = 0:
	set(value):
		arch = value
		_queue()
## A stone that fell out of the front face, without a frame. Same origin.
@export var nook: Rect2 = Rect2(0, 0, 0, 0):
	set(value):
		nook = value
		_queue()
@export_group("Свод")
@export_range(0.1, 6, 0.01) var rise: float = 1.8:
	set(value):
		rise = value
		_queue()
@export_range(0, 8, 1) var ribs: int = 0:
	set(value):
		ribs = value
		_queue()

var _art: MeshInstance3D
var _pending: bool = false
var _random: RandomNumberGenerator = RandomNumberGenerator.new()


func _ready() -> void:
	_build()


func _queue() -> void:
	if not is_inside_tree() or _pending:
		return
	_pending = true
	_build.call_deferred()


func _build() -> void:
	_pending = false
	if _art:
		_art.queue_free()
	_random.seed = pattern * 7919 + 17
	var work: StoneMesh = StoneMesh.new()
	_courses(work, 1)
	if two_sided and kind == Kind.WALL:
		_courses(work, -1)
	if opening.has_area() and kind == Kind.WALL:
		_frame(work)
	if kind == Kind.VAULT:
		_ribs(work)
	_art = StoneMesh.attach(self, work)
	# Unlit joints must not let the light of the next cell through.
	_art.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED


## The arc of the vault is measured from one springing to the other.
func _arc() -> Vector2:
	var half: float = extent.y * 0.5
	var radius: float = (half * half + rise * rise) / (2 * rise)
	return Vector2(radius, 2 * asin(clampf(half / radius, 0, 1)))


func _height() -> float:
	if kind != Kind.VAULT:
		return extent.y
	var arc: Vector2 = _arc()
	return arc.x * arc.y


func _pose(u: float, v: float, side: float) -> Transform3D:
	match kind:
		Kind.FLOOR:
			return Transform3D(
				Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP), Vector3(u, 0, extent.y * 0.5 - v)
			)
		Kind.VAULT:
			var arc: Vector2 = _arc()
			var angle: float = v / arc.x - arc.y * 0.5
			var outward: Vector3 = Vector3(0, cos(angle), sin(angle))
			var along: Vector3 = Vector3(0, -sin(angle), cos(angle))
			return Transform3D(
				Basis(Vector3.RIGHT, along, -outward), outward * arc.x + Vector3.UP * (rise - arc.x)
			)
	return Transform3D(
		Basis(Vector3.RIGHT * side, Vector3.UP, Vector3.BACK * side),
		Vector3(u, v, thickness * 0.5 * side)
	)


func _gap(v: float) -> float:
	if not opening.has_area() or kind != Kind.WALL:
		return 0
	if v < opening.position.y or v > opening.end.y + arch:
		return 0
	var half: float = opening.size.x * 0.5
	if v <= opening.end.y or arch <= 0:
		return half
	var up: float = (v - opening.end.y) / arch
	return half * sqrt(maxf(0, 1 - up * up))


func _courses(work: StoneMesh, side: float) -> void:
	var height: float = _height()
	var rows: int = maxi(1, roundi(height / stone.y))
	var course: float = height / rows
	for row: int in range(rows):
		var v: float = (row + 0.5) * course
		var gap: float = _gap(v)
		var half: float = extent.x * 0.5
		if gap <= 0:
			var missing: bool = nook.has_area() and v > nook.position.y and v < nook.end.y
			if side > 0 and kind == Kind.WALL and missing:
				_fill(work, -half, nook.position.x, v, course, row, side)
				_fill(work, nook.end.x, half, v, course, row, side)
			else:
				_fill(work, -half, half, v, course, row, side)
		else:
			var centre: float = opening.get_center().x
			_fill(work, -half, centre - gap, v, course, row, side)
			_fill(work, centre + gap, half, v, course, row, side)


func _fill(
	work: StoneMesh, from: float, to: float, v: float, course: float, row: int, side: float
) -> void:
	if to - from < 0.05:
		return
	var at: float = from
	var offset: float = 0.5 if row % 2 else 1.0
	while at < to - 0.001:
		var width: float = stone.x * offset * _random.randf_range(0.82, 1.18)
		offset = 1
		if to - at - width < stone.x * 0.32:
			width = to - at
		var shade: float = _random.randf_range(-0.2, 0.2)
		var colour: Color = tint * (1 + shade)
		colour.g *= 1 + 0.12 * _random.randf_range(-1, 1)
		colour.a = 1
		var pose: Transform3D = _pose(at + width * 0.5, v, side)
		var tilt: Vector3 = Vector3(
			_random.randf_range(-1, 1), _random.randf_range(-1, 1), _random.randf_range(-0.5, 0.5)
		)
		pose.basis = pose.basis * Basis.from_euler(tilt * 0.028 * wear)
		# Backs overlap by a centimetre, so the joints stay closed.
		var depth: float = 0.05 + 0.05 * wear * _random.randf()
		pose.origin -= pose.basis.z * depth
		if kind == Kind.FLOOR:
			depth = 0.045
			pose.origin.y = -depth - 0.01 * wear * _random.randf()
		work.cobble(
			pose, Vector3(width + 0.012, course + 0.012, depth), 0.035 + 0.045 * wear, colour
		)
		at += width


func _frame(work: StoneMesh) -> void:
	var trim: Color = tint * 1.45
	trim.a = 1
	var half: float = opening.size.x * 0.5
	var centre: float = opening.get_center().x
	var deep: float = thickness + 0.22
	var tall: float = opening.size.y
	var count: int = maxi(1, roundi(tall / 0.58))
	for side: int in [-1, 1]:
		for i: int in range(count):
			var y: float = opening.position.y + tall * (i + 0.5) / count
			var size: Vector3 = Vector3(0.34 if i % 2 else 0.44, tall / count, deep)
			var at: Vector3 = Vector3(centre + side * (half + size.x * 0.5 - 0.06), y, 0)
			work.block(Transform3D(Basis.IDENTITY, at), size, 0.05, trim)
	if opening.position.y > 0.1:
		var sill: Vector3 = Vector3(opening.size.x + 0.86, 0.24, deep + 0.12)
		var at: Vector3 = Vector3(centre, opening.position.y - 0.1, 0)
		work.block(Transform3D(Basis.IDENTITY, at), sill, 0.05, trim)
	if arch <= 0:
		var lintel: Vector3 = Vector3(opening.size.x + 0.94, 0.34, deep + 0.06)
		var at: Vector3 = Vector3(centre, opening.end.y + 0.13, 0)
		work.block(Transform3D(Basis.IDENTITY, at), lintel, 0.05, trim)
		return
	# Always odd, so that a keystone closes the arch.
	var stones: int = 2 * maxi(1, roundi(PI * (half + arch) * 0.5 / 0.84)) + 1
	for i: int in range(stones):
		var angle: float = PI * (i + 0.5) / stones
		var normal: Vector3 = Vector3(cos(angle) * arch, sin(angle) * half, 0).normalized()
		var at: Vector3 = Vector3(centre + cos(angle) * half, opening.end.y + sin(angle) * arch, 0)
		var pose: Basis = Basis(normal.cross(Vector3.BACK), normal, Vector3.BACK)
		var length: float = PI * (half + arch) * 0.5 / stones * 1.12
		var key: float = 0.58 if i == stones >> 1 else 0.42
		work.block(Transform3D(pose, at + normal * 0.13), Vector3(length, key, deep), 0.05, trim)


func _ribs(work: StoneMesh) -> void:
	var trim: Color = tint * 1.3
	trim.a = 1
	var length: float = _height()
	var steps: int = maxi(5, roundi(length / 0.8))
	for rib: int in range(ribs):
		var x: float = extent.x * ((rib + 0.5) / ribs - 0.5)
		for i: int in range(steps):
			var pose: Transform3D = _pose(x, length * (i + 0.5) / steps, 1)
			pose.origin += pose.basis.z * 0.12
			work.block(pose, Vector3(0.5, length / steps * 1.03, 0.34), 0.06, trim)
