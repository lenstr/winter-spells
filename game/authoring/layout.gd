@tool
class_name SceneLayout
extends RefCounted

## A horizontal broad phase built directly from Godot collision shapes. Both
## camera clearance and the compass use the same transformed shapes as walking.
const BUCKET: float = 4.0
const ACTOR: int = 1
const LENS: int = 2
## The camera stays inside open arches. Wand rays through the same
## aperture test the actual pillar mesh instead of the full railing box.
const FRAME: int = 4
enum Passage { SAMPLE, CLEAR, GROUND, CLOSED }
var _areas: Dictionary[Vector2i, Bucket] = {}
var _lock_cells: Dictionary[Vector2i,int] = {}
var compiled: RouteGrid
var _access: int = 0
var _space: int = 1
var _network_mask: int = 0
var _shapes: Array[Shape] = []
var _cover: WeatherRoof
var _close_rooms: Array[Shape] = []
## Turning flights of the tall halls, when this map has any.
var machine: StairEngine
var _storey: int = -1
var _wheel: StairEngine.Wheel
var _span: StairEngine.Span


class Bucket:
	var floors: Array[Shape] = []
	var obstacles: Array[Shape] = []
	var layers: int = 0


class Shape:
	var inverse: Transform2D
	var bounds: Rect2
	var extent: Vector2
	var radius: float
	var units: float = 1.0
	var elevation: float
	var half_height: float
	var margin: float
	var camera_margin: float
	var layer: int
	var unlock_mask: int = 0
	var required_mask: int = 0
	var exclude_mask: int = 0
	var rise: float
	var treads: int
	var tread_offset: float
	var winter_cover: int
	var location: String
	var zone: String
	var flags: int
	var priority: int
	var headroom: float
	var open_sides: bool
	var camera_reach: float
	var camera_approach: float
	var camera_lift: float
	var camera_shoulder: float
	var camera_inset: float
	var roof: float = 0
	var roof_overhang: float = 0
	var floor_piece: bool
	## Storey of a tall hall, or -1 elsewhere in the world.
	var storey: int = -1
	## Access granted only while the walker stands on this surface.
	var ride: int = 0

	## Signed distance to the edge of this floor. Use a true box inset
	## for rectangular rooms to keep the view steady in their corners.
	func clearance_inside(point: Vector2) -> float:
		var local: Vector2 = inverse * point
		if radius > 0:
			return (radius - local.length()) / units
		var to_edge: Vector2 = extent - local.abs()
		return minf(to_edge.x, to_edge.y) / units

	## Local X points through the arch even on a moved, sloping bridge.
	func side_view(point: Vector2, yaw: float) -> float:
		if not open_sides:
			return 0
		var forward: Vector2 = Vector2(sin(yaw), cos(yaw))
		var across: Vector2 = Vector2(inverse.x.x, inverse.y.x).normalized()
		var lateral: float = absf(across.dot(forward))
		var along: float = (extent.y - absf((inverse * point).y)) / units
		return smoothstep(0, 1.45, along) * smoothstep(0.36, 0.88, lateral)

	func focus_at(point: Vector2) -> float:
		return smoothstep(-camera_approach, 0.66, clearance_inside(point))

	func keep_inside(eye: Vector3, hero: Vector2) -> Vector3:
		if camera_inset <= 0:
			return eye
		var blend: float = smoothstep(0.73, 2.51, clearance_inside(hero))
		if blend <= 0:
			return eye
		var local: Vector2 = inverse * Vector2(eye.x, eye.z)
		var inset: Vector2 = (extent - Vector2.ONE * camera_inset * units).max(Vector2.ZERO)
		var fit: Vector2 = local.limit_length(inset.x) if radius > 0 else local.clamp(-inset, inset)
		var position: Vector2 = inverse.affine_inverse() * local.lerp(fit, blend)
		return Vector3(position.x, eye.y, position.y)

	func covers(point: Vector2, gap: float) -> bool:
		gap *= units
		var local: Vector2 = inverse * point
		if radius > 0.0:
			return local.length_squared() <= (radius + gap) * (radius + gap)
		var d: Vector2 = local.abs() - extent
		if gap <= 0.0:
			return maxf(d.x, d.y) <= gap
		return d.max(Vector2.ZERO).length_squared() <= gap * gap

	## Quick rejection against the local footprint. Rejecting points on
	## the same side is safe for a chord, including a rotated wall.
	func outside(first: Vector2, last: Vector2, gap: float) -> bool:
		var a: Vector2 = inverse * first
		var b: Vector2 = inverse * last
		var reach: Vector2 = extent + Vector2.ONE * (gap * units)
		return (
			(a.x > reach.x and b.x > reach.x)
			or (a.x < -reach.x and b.x < -reach.x)
			or (a.y > reach.y and b.y > reach.y)
			or (a.y < -reach.y and b.y < -reach.y)
		)

	## Return the first point in the same rounded, oriented footprint
	## used by covers(). Clip to the vertical range before the planar test.
	func impact(first: Vector3, last: Vector3, layer_mask: int, padding: float = 0) -> float:
		var camera: bool = layer_mask == LENS
		var gap: float = (camera_margin if camera else margin) + padding
		var bottom: float = elevation - half_height - (gap if camera else 1.6)
		var top: float = elevation + half_height + (gap if camera else -0.08)
		if minf(first.y, last.y) > top or maxf(first.y, last.y) < bottom:
			return INF
		var low: float = 0
		var high: float = 1
		var dy: float = last.y - first.y
		if absf(dy) > 0.000001:
			var start: float = (bottom - first.y) / dy
			var finish: float = (top - first.y) / dy
			low = maxf(0, minf(start, finish))
			high = minf(1, maxf(start, finish))
		var a: Vector2 = inverse * Vector2(first.x, first.z)
		var b: Vector2 = inverse * Vector2(last.x, last.z)
		var point: Vector2 = a.lerp(b, low)
		var ray: Vector2 = (b - a) * (high - low)
		gap *= units
		var t: float
		if radius > 0:
			t = _circle_time(point, ray, maxf(0, radius + gap))
		else:
			t = _rectangle_time(point, ray, extent + Vector2.ONE * gap)
			if gap > 0 and t != INF:
				var entry: Vector2 = point + ray * t
				# The expanded rectangle only differs from the rounded
				# shape in the four corners. Test the one we entered.
				if absf(entry.x) > extent.x and absf(entry.y) > extent.y:
					var centre: Vector2 = entry.sign() * extent
					t = _circle_time(point - centre, ray, gap)
		return lerpf(low, high, t) if t != INF else INF

	func face_at(hit: Vector3) -> Vector3:
		var local: Vector2 = inverse * Vector2(hit.x, hit.z)
		var upper: float = absf(hit.y - elevation) - half_height
		var edge: Vector2 = local.abs() - extent
		var outside: float = local.length() - radius if radius > 0 else maxf(edge.x, edge.y)
		if upper >= outside / units:
			return Vector3.UP * signf(hit.y - elevation)
		var axis: Vector2
		if radius > 0:
			axis = local.normalized()
		elif edge.x > edge.y:
			axis = Vector2(signf(local.x), 0)
		else:
			axis = Vector2(0, signf(local.y))
		return Vector3(axis.dot(inverse.x), 0, axis.dot(inverse.y)).normalized()

	func intersects(first: Vector3, last: Vector3, layer_mask: int, padding: float = 0) -> bool:
		return impact(first, last, layer_mask, padding) != INF

	static func _circle_time(a: Vector2, ray: Vector2, r: float) -> float:
		var outside: float = a.length_squared() - r * r
		if outside <= 0:
			return 0
		var toward: float = -a.dot(ray)
		if toward <= 0:
			return INF
		var span: float = ray.length_squared()
		var determinant: float = toward * toward - span * outside
		if determinant < 0 or span < 0.0000000001:
			return INF
		var time: float = outside / (toward + sqrt(determinant))
		return time if time <= 1 else INF

	static func _rectangle_time(a: Vector2, ray: Vector2, half: Vector2) -> float:
		var entry: float = 0
		var leave: float = 1
		for axis: int in range(2):
			if absf(ray[axis]) < 0.000001:
				if absf(a[axis]) > half[axis]:
					return INF
				continue
			var first: float = (-half[axis] - a[axis]) / ray[axis]
			var last: float = (half[axis] - a[axis]) / ray[axis]
			entry = maxf(entry, minf(first, last))
			leave = minf(leave, maxf(first, last))
			if leave < entry:
				return INF
		return entry

	func level(point: Vector2) -> float:
		if rise == 0:
			return elevation
		var local: Vector2 = inverse * point
		return elevation - rise * clampf(local.y / (2.0 * extent.y), -0.5, 0.5)

	func step_surface(point: Vector2) -> float:
		if treads <= 0 or is_zero_approx(rise):
			return level(point) + tread_offset
		var at: Vector2 = inverse * point
		var cell: float = (0.5 - at.y / (extent.y * 2)) * treads
		var index: int = clampi(floori(cell), 0, treads - 1)
		return elevation + rise * ((index + 0.5) / treads - 0.5) + tread_offset

	func tread_centre(point: Vector2) -> Vector2:
		if treads <= 0:
			return point
		var at: Vector2 = inverse * point
		var run: float = extent.y * 2 / treads
		var index: int = clampi(floori((extent.y - at.y) / run), 0, treads - 1)
		at.y = extent.y - (index + 0.5) * run
		return inverse.affine_inverse() * at


func add_scene(
	root: Node3D, required: int = 0, space: int = 1, origin: Transform3D = Transform3D.IDENTITY
) -> void:
	_cover = null
	compiled = null
	_access = required
	_space = space
	_scan(root, origin, null)
	_access = 0
	if machine:
		machine.connect_docks()


func shelter() -> WeatherRoof:
	if not _cover:
		_cover = WeatherRoof.new()
		_cover.build(_shapes)
	return _cover


func bounds(step: float) -> Rect2i:
	var result: Rect2i = Rect2i()
	var width: int = roundi(BUCKET / step)
	for key: Vector2i in _areas:
		var region: Rect2i = Rect2i(key * width, Vector2i.ONE * width)
		result = region if not result.has_area() else result.merge(region)
	return result.grow(1)


func _scan(node: Node, parent: Transform3D, piece: WorldPiece) -> void:
	if node is WalkLayer:
		var subset: WalkLayer = node
		if not subset.spaces & _space:
			return
	if node is RailBridge and not node.is_inside_tree():
		var viaduct: RailBridge = node
		viaduct.fit()
	var pose: Transform3D = parent
	if node is Node3D:
		var spatial: Node3D = node
		pose = parent * spatial.transform
	if node is WorldPiece:
		piece = node
	if _machinery(node, pose, piece):
		return
	if node is CollisionShape3D:
		var collider: CollisionShape3D = node
		if collider.disabled or collider.shape == null:
			return
		var body: Node = node.get_parent()
		if body is StaticBody3D or body is FloorRegion:
			_register(pose, collider.shape, body, piece)
		return
	if node is CurtainWall:
		var wall: CurtainWall = node
		if wall.section:
			var segment: Node3D = wall.section.instantiate() as Node3D
			for at: Transform3D in wall.spans():
				segment.transform = at
				_scan(segment, pose, null)
			segment.free()
	if node is SchoolDoor:
		var door: SchoolDoor = node
		if door.locked:
			_wall(pose, -door.opening * 0.5, door.opening * 0.5)
	for child: Node in node.get_children():
		if child.has_meta("archive"):
			continue
		if (
			node is CurtainWall
			and child is WorldPiece
			and not child is WallPassage
			and not child.owner
		):
			continue
		_scan(child, pose, piece)


## Storeys and turning flights keep the usual floor shapes. Only the
## place where those shapes are stored and their visibility are different.
func _machinery(node: Node, pose: Transform3D, piece: WorldPiece) -> bool:
	if node is GalleryStorey and _storey < 0:
		var tier: GalleryStorey = node
		if not machine:
			machine = StairEngine.new()
			machine.base = pose.origin.y
		_storey = tier.level
		_children(node, pose, piece)
		_storey = -1
		return true
	if node is StairWheel and not _wheel:
		if not machine:
			machine = StairEngine.new()
			machine.base = pose.origin.y
		_wheel = machine.add_wheel(node as StairWheel)
		_children(node, pose, piece)
		_wheel = null
		return true
	if node is SwingStair and _wheel and not _span:
		_span = machine.add_span(node as SwingStair, pose, _wheel)
		_children(node, pose, piece)
		_span = null
		return true
	if machine and node is StairDock:
		machine.add_dock(node as StairDock, pose)
	elif machine and node is StairLink:
		machine.add_link(node as StairLink, pose)
	return false


func _children(node: Node, pose: Transform3D, piece: WorldPiece) -> void:
	for child: Node in node.get_children():
		_scan(child, pose, piece)


func _wall(parent: Transform3D, first: float, last: float) -> void:
	if last <= first + 0.01:
		return
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = Vector3(last - first, 2.18, 0.85)
	_register(parent.translated_local(Vector3((first + last) / 2, 1.04, 0)), shape, null, null)


func _register(pose: Transform3D, shape: Shape3D, body: Node, piece: WorldPiece) -> void:
	var axes: Transform2D = Transform2D(
		Vector2(pose.basis.x.x, pose.basis.x.z),
		Vector2(pose.basis.z.x, pose.basis.z.z),
		Vector2(pose.origin.x, pose.origin.z)
	)
	if absf(axes.determinant()) < 0.0001:
		return
	var stamp: Shape = Shape.new()
	stamp.required_mask = _access
	stamp.inverse = axes.affine_inverse()
	stamp.units = 1.0 / minf(axes.x.length(), axes.y.length())
	stamp.elevation = pose.origin.y
	if shape is BoxShape3D:
		var box: BoxShape3D = shape
		stamp.extent = Vector2(box.size.x, box.size.z) * 0.5
		stamp.half_height = box.size.y * absf(pose.basis.y.y) * 0.5
	elif shape is CylinderShape3D:
		var cylinder: CylinderShape3D = shape
		stamp.radius = cylinder.radius
		stamp.extent = Vector2.ONE * cylinder.radius
		stamp.half_height = cylinder.height * absf(pose.basis.y.y) * 0.5
	else:
		push_error("Ожидается BoxShape3D или CylinderShape3D")
		return
	if body is FloorRegion:
		var region: FloorRegion = body
		stamp.floor_piece = true
		stamp.required_mask |= region.required_mask
		stamp.exclude_mask = region.exclude_mask
		stamp.storey = _storey
		if _storey >= 0:
			# A hero on one storey never sees the floors of the next.
			stamp.required_mask |= StairEngine.LEVELS[_storey]
			if _storey < 3:
				stamp.exclude_mask |= 512 << _storey
		stamp.rise = region.rise * pose.basis.y.y
		stamp.treads = region.tread_count
		stamp.tread_offset = region.tread_offset * pose.basis.y.y
		stamp.winter_cover = region.winter_cover
		stamp.location = region.location
		stamp.zone = region.zone
		stamp.priority = region.priority_order
		stamp.headroom = region.headroom
		var height: float = region.shelter()
		if height > 0:
			stamp.roof_overhang = region.roof_overhang / stamp.units
			stamp.roof = stamp.elevation + 0.5 * absf(stamp.rise) + height * absf(pose.basis.y.y)
		stamp.open_sides = region.open_sides
		stamp.camera_reach = region.camera_reach
		stamp.camera_approach = region.camera_approach
		stamp.camera_lift = region.camera_lift
		stamp.camera_shoulder = region.camera_shoulder
		stamp.camera_inset = region.camera_inset
		if stamp.camera_approach > 0 and stamp.camera_reach > 0:
			_close_rooms.append(stamp)
		stamp.flags = (
			(3 if region.walkable else 2)
			+ (4 if region.can_fly else 0)
			+ (32 if region.indoor else 0)
		)
	else:
		var collision: StaticBody3D = body as StaticBody3D
		stamp.unlock_mask = piece.unlock_mask if piece else 0
		stamp.layer = collision.collision_layer if collision else ACTOR | LENS
		if stamp.layer & FRAME:
			stamp.layer |= LENS
		stamp.margin = piece.clearance if piece else 0.28
		stamp.camera_margin = piece.camera_margin if piece else 0.07
	var radius: float = maxf(stamp.margin, stamp.camera_margin)
	stamp.bounds = axes * Rect2(-stamp.extent, stamp.extent * 2).grow((radius + 0.12) * stamp.units)
	if _span:
		if stamp.floor_piece:
			_span.attach(stamp)
		return
	_shapes.append(stamp)
	var first: Vector2i = _key(stamp.bounds.position)
	var last: Vector2i = _key(stamp.bounds.end)
	for x: int in range(first.x, last.x + 1):
		for z: int in range(first.y, last.y + 1):
			var key: Vector2i = Vector2i(x, z)
			if not _areas.has(key):
				_areas[key] = Bucket.new()
			if stamp.floor_piece:
				_areas[key].floors.append(stamp)
			else:
				_areas[key].obstacles.append(stamp)
			# Upper storeys have small route grids of their own. The
			# common network of the castle only covers the ground floor.
			_areas[key].layers |= (
				(stamp.unlock_mask | stamp.required_mask | stamp.exclude_mask)
				& ~StairEngine.TRANSIENT
			)


static func _key(point: Vector2) -> Vector2i:
	return Vector2i((point / BUCKET).floor())


func approaching(point: Vector2, height: float, mask: int) -> Shape:
	var best: Shape
	var distance: float = -INF
	for room: Shape in _close_rooms:
		if absf(room.elevation - height) > 1.3:
			continue
		if room.required_mask & mask != room.required_mask or room.exclude_mask & mask:
			continue
		var gap: float = room.clearance_inside(point)
		if gap > -room.camera_approach and gap > distance:
			distance = gap
			best = room
	return best


## Whether this point lies below or on any gallery of a tall hall.
func in_storeys(point: Vector2) -> bool:
	var bucket: Bucket = _areas.get(_key(point))
	if bucket:
		for tile: Shape in bucket.floors:
			if tile.storey >= 0 and tile.covers(point, 0):
				return true
	return false


func floor_at(point: Vector2, mask: int = 0) -> Shape:
	if machine and machine.holds(point):
		var deck: Shape = machine.floor_at(point, mask)
		if deck:
			return deck
	var bucket: Bucket = _areas.get(_key(point))
	var best: Shape
	if bucket:
		for floor_tile: Shape in bucket.floors:
			if best and floor_tile.priority <= best.priority:
				continue
			if (
				(floor_tile.required_mask & mask) != floor_tile.required_mask
				or floor_tile.exclude_mask & mask
			):
				continue
			if floor_tile.covers(point, 0):
				best = floor_tile
	return best


func blocked(
	point: Vector2, height: float, camera: bool = false, extra: float = 0.0, opened: int = 0
) -> bool:
	var bucket: Bucket = _areas.get(_key(point))
	if not bucket:
		return false
	var layer: int = LENS if camera else ACTOR
	for solid: Shape in bucket.obstacles:
		if not (solid.layer & layer) or (solid.unlock_mask & opened):
			continue
		if (solid.required_mask & opened) != solid.required_mask:
			continue
		var bottom: float = solid.elevation - solid.half_height
		var top: float = solid.elevation + solid.half_height
		var margin: float = solid.camera_margin if camera else solid.margin
		if camera:
			if height < bottom - margin or height > top + margin:
				continue
		elif height >= top - 0.08 or height + 1.6 <= bottom:
			continue
		if solid.covers(point, margin + extra):
			return true
	if machine and not camera and machine.holds(point):
		return machine.gate_at(point, height, extra) != null
	return false


## Both ends must lie in the same spatial bucket. Convex floors cover
## the entire chord if they cover its ends. At a seam, a higher floor
## can take over, so let the regular point tests resolve any ambiguity.
func walk_span(key: Vector2i, first: Vector2, last: Vector2, mask: int) -> Passage:
	var bucket: Bucket = _areas.get(key)
	if not bucket:
		return Passage.GROUND
	var area: Rect2 = Rect2(first, last - first).abs().grow(0.0004)
	if machine and machine.near(area):
		return Passage.SAMPLE
	var support: Shape
	var partial: Shape
	for tile: Shape in bucket.floors:
		if support and support.priority >= tile.priority:
			continue
		if mask & tile.required_mask != tile.required_mask or mask & tile.exclude_mask:
			continue
		if not tile.bounds.intersects(area):
			continue
		if tile.clearance_inside(first) > 0.0004 and tile.clearance_inside(last) > 0.0004:
			support = tile
		elif (
			(not partial or tile.priority > partial.priority)
			and not tile.outside(first, last, 0.0004)
		):
			partial = tile
	if partial and (not support or partial.priority >= support.priority):
		return Passage.SAMPLE
	if support and not support.flags & ACTOR:
		return Passage.CLOSED
	var a: Vector3
	var b: Vector3
	if support:
		a = Vector3(first.x, support.level(first), first.y)
		b = Vector3(last.x, support.level(last), last.y)
	for body: Shape in bucket.obstacles:
		if not body.layer & ACTOR or mask & body.unlock_mask:
			continue
		if mask & body.required_mask != body.required_mask or not body.bounds.intersects(area):
			continue
		if body.outside(first, last, body.margin + 0.0004):
			continue
		if not support or body.intersects(a, b, ACTOR, 0.0004):
			return Passage.SAMPLE
	return Passage.CLEAR if support else Passage.GROUND


func crosses(first: Vector3, last: Vector3, layer: int, mask: int = 0, padding: float = 0) -> bool:
	return first_hit(first, last, layer, mask, padding, true) != INF


func first_hit(
	first: Vector3,
	last: Vector3,
	layer: int,
	mask: int = 0,
	padding: float = 0,
	any_hit: bool = false,
	strike: SpellImpact = null
) -> float:
	var a: Vector2 = Vector2(first.x, first.z)
	var b: Vector2 = Vector2(last.x, last.z)
	var extra: Vector2 = Vector2.ONE * maxf(0, padding)
	var low: Vector2i = _key(a.min(b) - extra)
	var high: Vector2i = _key(a.max(b) + extra)
	var nearest: float = INF
	for x: int in range(low.x, high.x + 1):
		for z: int in range(low.y, high.y + 1):
			var bucket: Bucket = _areas.get(Vector2i(x, z))
			if not bucket:
				continue
			for shape: Shape in bucket.obstacles:
				if not shape.layer & layer or shape.unlock_mask & mask:
					continue
				if (shape.required_mask & mask) != shape.required_mask:
					continue
				if strike and (shape.layer & FRAME):
					continue
				var inset: float = padding - shape.camera_margin if strike else padding
				var hit: float = shape.impact(first, last, layer, inset)
				if hit < nearest:
					if strike:
						strike.accept(hit, shape.face_at(first.lerp(last, hit)))
					if any_hit or hit == 0:
						return hit
					nearest = hit
	return nearest


## Detect a different placement, an extra level or a replaced shape before
## applying an export cache. Ignore tiny platform differences in the basis.
func grid_signature() -> int:
	var signature: PackedInt32Array = []
	for shape: Shape in _shapes:
		var axes: Transform2D = shape.inverse
		var centre: Vector2 = axes.affine_inverse().origin
		for value: float in [
			axes.x.x,
			axes.x.y,
			axes.y.x,
			axes.y.y,
			centre.x,
			centre.y,
			shape.extent.x,
			shape.extent.y,
			shape.radius,
			shape.elevation,
			shape.half_height,
			shape.margin,
			shape.rise,
			shape.tread_offset,
		]:
			signature.append(roundi(value * 1000))
		signature.append(shape.layer)
		signature.append(shape.unlock_mask)
		signature.append(shape.required_mask)
		signature.append(shape.exclude_mask)
		signature.append(shape.treads)
		signature.append(shape.flags)
		signature.append(shape.priority)
	return hash(signature)


func restore(network: AStarGrid2D, step: float, encoded: PackedByteArray) -> bool:
	var grid: RouteGrid = RouteGrid.new()
	if not grid.restore(encoded, network, step, self):
		return false
	compiled = grid
	_network_mask = 0
	_lock_cells.clear()
	return true


func populate(
	network: AStarGrid2D, step: float, base_flags: Callable, base_height: Callable
) -> void:
	compiled = null
	_network_mask = 0
	_lock_cells.clear()
	var held: bool = suspend_flights(true)
	var count: int = roundi(BUCKET / step)
	for key: Vector2i in _areas:
		var begin: Vector2i = key * count
		for x: int in range(begin.x, begin.x + count):
			for y: int in range(begin.y, begin.y + count):
				var cell: Vector2i = Vector2i(x, y)
				if not network.region.has_point(cell):
					continue
				var at: Vector2 = Vector2(cell) * step
				if _areas[key].layers:
					_lock_cells[cell] = _areas[key].layers
				network.set_point_solid(cell, _solid_at(at, 0, base_flags, base_height))
	suspend_flights(held)


## A saved route grid must not depend on the time when it was built.
func suspend_flights(active: bool) -> bool:
	if not machine:
		return false
	var before: bool = machine.suspended
	machine.suspended = active
	return before


func _solid_at(at: Vector2, mask: int, base_flags: Callable, base_height: Callable) -> bool:
	var tile: Shape = floor_at(at, mask)
	var flags: int = tile.flags if tile else base_flags.call(at)
	if not (flags & 1):
		return true
	var floor_y: float = tile.level(at) if tile else base_height.call(at)
	if tile and not tile.covers(at, -0.09) and not _walkable_edge(at, mask, base_flags):
		return true
	return blocked(at, floor_y, false, 0.08, mask)


func set_access(
	network: AStarGrid2D, step: float, mask: int, base_flags: Callable, base_height: Callable
) -> void:
	if _network_mask == mask:
		return
	if compiled:
		compiled.update_access(network, _network_mask, mask)
		_network_mask = mask
		return
	var diff: int = mask ^ _network_mask
	_network_mask = mask
	var held: bool = suspend_flights(true)
	for cell: Vector2i in _lock_cells:
		if _lock_cells[cell] & diff:
			var point: Vector2 = Vector2(cell) * step
			network.set_point_solid(cell, _solid_at(point, mask, base_flags, base_height))
	suspend_flights(held)


func _walkable_edge(at: Vector2, mask: int, base_flags: Callable) -> bool:
	for direction: Vector2 in [Vector2.LEFT, Vector2.RIGHT, Vector2.UP, Vector2.DOWN]:
		var probe: Vector2 = at + direction * 0.09
		var region: Shape = floor_at(probe, mask)
		var flags: int = region.flags if region else base_flags.call(probe)
		if not flags & 1:
			return false
	return true


## A compact network for one upper storey. Its cells stay closed outside the
## galleries, so only the slabs themselves need individual tests. The rows
## are opened later by [method open_storey], a few of them in every frame.
func storey_network(level: int, step: float, tiles: Array[Shape]) -> AStarGrid2D:
	var mask: int = StairEngine.LEVELS[level]
	var area: Rect2
	for tile: Shape in _shapes:
		if tile.floor_piece and tile.flags & ACTOR and tile.storey == level:
			area = area.merge(tile.bounds) if area.has_area() else tile.bounds
	var height: float = machine.base + level * StairEngine.STOREY
	for tile: Shape in _shapes:
		if not tile.floor_piece or not tile.flags & ACTOR or not tile.bounds.intersects(area):
			continue
		if tile.required_mask & mask != tile.required_mask or tile.exclude_mask & mask:
			continue
		# A landing of the grand staircase also belongs to its storey.
		if (
			tile.storey == level
			or tile.required_mask & StairEngine.TRANSIENT
			or absf(tile.elevation - height) < 0.2
		):
			tiles.append(tile)
	var network: AStarGrid2D = AStarGrid2D.new()
	network.region = _grid_bounds(area, step)
	network.cell_size = Vector2.ONE * step
	network.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	network.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	network.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	network.update()
	network.fill_solid_region(network.region, true)
	return network


func open_storey(
	network: AStarGrid2D,
	level: int,
	tiles: Array[Shape],
	rows: Rect2i,
	base_flags: Callable,
	base_height: Callable
) -> void:
	var mask: int = StairEngine.LEVELS[level]
	var step: float = network.cell_size.x
	var held: bool = suspend_flights(true)
	for tile: Shape in tiles:
		var domain: Rect2i = _grid_bounds(tile.bounds, step).intersection(rows)
		for y: int in range(domain.position.y, domain.end.y):
			for x: int in range(domain.position.x, domain.end.x):
				var cell: Vector2i = Vector2i(x, y)
				var at: Vector2 = Vector2(cell) * step
				if not network.is_point_solid(cell) or not tile.covers(at, 0):
					continue
				if tile.storey == level or in_storeys(at):
					network.set_point_solid(cell, _solid_at(at, mask, base_flags, base_height))
	suspend_flights(held)


# A local plaza with no lock layers is solid outside its floor regions.
# Fill the rectangular interiors in native code. Only curved edges, seams
# and actual footprints need per-cell tests in GDScript.
func populate_local(
	network: AStarGrid2D, step: float, base_flags: Callable, base_height: Callable
) -> bool:
	compiled = null
	for stamp: Shape in _shapes:
		if stamp.required_mask or stamp.exclude_mask or stamp.unlock_mask:
			return false
		if stamp.floor_piece and not stamp.flags & ACTOR:
			return false
	_network_mask = 0
	_lock_cells.clear()
	for stamp: Shape in _shapes:
		if not stamp.floor_piece:
			continue
		var domain: Rect2i = _grid_bounds(stamp.bounds, step).intersection(network.region)
		var inset: Rect2i
		if stamp.radius == 0 and stamp.inverse.x.y == 0 and stamp.inverse.y.x == 0:
			var size: Vector2 = stamp.extent - Vector2.ONE * (0.091 * stamp.units)
			var interior: Rect2 = stamp.inverse.affine_inverse() * Rect2(-size, size * 2)
			inset = _grid_bounds(interior, step).intersection(domain)
			if inset.has_area():
				network.fill_solid_region(inset, false)
		for y: int in range(domain.position.y, domain.end.y):
			var x: int = domain.position.x
			while x < domain.end.x:
				var cell: Vector2i = Vector2i(x, y)
				if inset.has_point(cell):
					x = inset.end.x
					continue
				var at: Vector2 = Vector2(cell) * step
				if stamp.covers(at, 0) and _walkable_edge(at, 0, base_flags):
					network.set_point_solid(cell, false)
				x += 1
	for stamp: Shape in _shapes:
		if stamp.floor_piece or not stamp.layer & ACTOR:
			continue
		var domain: Rect2i = _grid_bounds(stamp.bounds, step).intersection(network.region)
		for y: int in range(domain.position.y, domain.end.y):
			for x: int in range(domain.position.x, domain.end.x):
				var cell: Vector2i = Vector2i(x, y)
				var at: Vector2 = Vector2(cell) * step
				if not network.is_point_solid(cell) and stamp.covers(at, stamp.margin + 0.08):
					var floor_tile: Shape = floor_at(at)
					var level: float = floor_tile.level(at) if floor_tile else base_height.call(at)
					if (
						level + 1.6 > stamp.elevation - stamp.half_height
						and level < stamp.elevation + stamp.half_height - 0.08
					):
						network.set_point_solid(cell, true)
	return true


static func _grid_bounds(area: Rect2, step: float) -> Rect2i:
	var first: Vector2i = Vector2i((area.position / step).ceil())
	var last: Vector2i = Vector2i((area.end / step).floor())
	return Rect2i(first, last - first + Vector2i.ONE)
