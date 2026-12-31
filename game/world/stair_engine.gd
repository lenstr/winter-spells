@tool
class_name StairEngine
extends RefCounted

## The turning flights are part of one school, even with two views of it.
## This model owns their timing. Meshes, walking and the compass only read
## the angle, so a paused view can never leave a stair somewhere else.
const STOREY: float = 5.0
const LEVELS: Array[int] = [0, 512, 1536, 3584]
## Set for a walker on the lowest storey inside the halls. Residents and
## the common route grid never have it, for them the upper landing of the
## grand stair and the way below it would be the same place.
const GROUND: int = 4096
const FIRST_RIDE: int = 65536
const RIDES: int = 0xffff0000
const TRANSIENT: int = RIDES | 8191 - 511
const NOTICE: float = 1.6
const HOLD: float = 12.0

var base: float = 0
var time: float = 0
var wheels: Array[Wheel] = []
var spans: Array[Span] = []
var docks: Array[Dock] = []
var links: Array[Link] = []
## Fixed route grids contain galleries only, not a flight's current stop.
var suspended: bool = false
var _clocks: Array[float] = [0.0, 0.0]


## A flight refers back to the wheel that moves it. Release both with
## the layout when the editor replaces or closes the school.
func _notification(what: int) -> void:
	if what == NOTIFICATION_PREDELETE:
		for wheel: Wheel in wheels:
			wheel.spans.clear()


class Wheel:
	var key: String
	var stops: int
	var rest: float
	var duration: float
	var spans: Array[Span] = []
	var area: Rect2
	## The stop beside the galleries now, or the previous one in motion.
	var stop: int = 0
	var goal: int = 0
	var wait: float
	var progress: float = 1.0
	var called: int = -1
	var _direction: int = 1

	func moving() -> bool:
		return progress < 1

	func turn() -> float:
		return lerpf(stop, goal, smoothstep(0, 1, progress))

	func warning() -> float:
		if stops == 1 or moving():
			return 0
		return clampf(1 - wait / NOTICE, 0, 1)

	func count() -> int:
		return stops if stops > 0 else 2

	func docked(index: int) -> bool:
		return not moving() and posmod(stop, count()) == index

	func advance(seconds: float) -> void:
		if stops == 1:
			return
		if moving():
			progress = minf(1, progress + seconds / _travel())
			if not moving():
				stop = goal
				wait = rest
				if called >= 0 and docked(called):
					wait = HOLD
					called = -1
				elif called >= 0:
					wait = 0.4
				_place()
				return
			_place()
			return
		wait -= seconds
		if wait > 0:
			return
		if called >= 0 and not docked(called):
			_begin(called if stops > 0 else stop + 1)
		else:
			_begin(_following())

	func _travel() -> float:
		return duration * (1 + 0.62 * maxi(0, absi(goal - stop) - 1))

	func _following() -> int:
		if stops == 0:
			return stop + 1
		if stop + _direction < 0 or stop + _direction >= stops:
			_direction = -_direction
		return stop + _direction

	func _begin(next: int) -> void:
		goal = next
		progress = 0
		if stops > 0:
			_direction = signi(next - stop)

	## Someone on a gallery is waiting. Finish the current turn first.
	func request(index: int, eager: bool = false) -> void:
		if stops == 1:
			return
		if docked(index):
			wait = maxf(wait, HOLD)
			called = -1
			return
		called = index
		if not moving():
			wait = minf(wait, 0.25 if eager else NOTICE)

	func nudge() -> void:
		if stops != 1 and not moving():
			wait = minf(wait, NOTICE * 0.5)

	func _place() -> void:
		for span: Span in spans:
			span.set_angle(span.first + turn() * span.sweep * PI / 2)


class Span:
	var key: String
	var wheel: Wheel
	var ride: int
	var low: int
	var high: int
	var centre: Vector2
	var reach: float
	var side: float
	var first: float
	var sweep: int
	var angle: float
	var local_rest: float
	var handedness: int
	var floors: Array[SceneLayout.Shape] = []
	var _frames: Array[Transform2D] = []

	func attach(tile: SceneLayout.Shape) -> void:
		tile.ride = ride
		var at: int = 0
		while at < floors.size() and floors[at].priority >= tile.priority:
			at += 1
		floors.insert(at, tile)
		_frames.insert(at, tile.inverse)

	func set_angle(value: float) -> void:
		if value == angle:
			return
		angle = value
		var turn: Transform2D = Transform2D(value - first, Vector2.ZERO)
		var back: Transform2D = Transform2D(0, centre) * turn * Transform2D(0, -centre)
		for i: int in range(floors.size()):
			floors[i].inverse = _frames[i] * back

	## Direction from the centre to the foot, at rest beside one stop.
	func bearing(stop: int) -> Vector2:
		var yaw: float = first + stop * sweep * PI / 2
		return Vector2(sin(yaw), cos(yaw))

	func toward_foot() -> Vector2:
		return Vector2(sin(angle), cos(angle))

	## The rider and the collision surfaces turn in world space. A
	## mirrored hall reverses the turn again in the mesh's local frame.
	func local_angle() -> float:
		return local_rest + (angle - first) * handedness

	## Points along the flight. A short side step goes round the pillar.
	func crossing(from: Vector2, to: Vector2) -> PackedVector2Array:
		var result: PackedVector2Array = []
		var axis: Vector2 = toward_foot()
		var a: float = (from - centre).dot(axis)
		var b: float = (to - centre).dot(axis)
		if side > 0 and signf(a) != signf(b) or absf(a) < side:
			var across: Vector2 = axis.orthogonal()
			var lateral: float = (from - centre).dot(across)
			across *= side * (1.0 if lateral >= 0 else -1.0)
			var bend: float = side * 0.86
			if absf(a) > side * 1.5:
				result.append(centre + axis * signf(a) * side * 1.42)
			if absf(a) > bend:
				result.append(centre + axis * signf(a) * bend + across)
			if absf(b) > bend:
				result.append(centre + axis * signf(b) * bend + across)
			if absf(b) > side * 1.5:
				result.append(centre + axis * signf(b) * side * 1.42)
		result.append(to)
		return result


class Dock:
	var centre: Vector2
	var inward: Vector2
	var level: int
	var wheel: Wheel
	var stops: Array[int] = []
	var gate: SceneLayout.Shape
	var open: bool = false

	func refresh() -> void:
		open = false
		if not wheel or wheel.moving():
			return
		for stop: int in stops:
			if wheel.docked(stop):
				open = true


class Link:
	var foot: Vector2
	var head: Vector2
	var low: int
	var high: int
	var span: Span
	var stop: int = 0

	func ready() -> bool:
		return span == null or span.wheel.docked(stop)


static func level_of(mask: int) -> int:
	if mask & 2048:
		return 3
	if mask & 1024:
		return 2
	return 1 if mask & 512 else 0


func add_wheel(node: StairWheel) -> Wheel:
	var wheel: Wheel = Wheel.new()
	wheel.key = node.key
	wheel.stops = node.stops
	wheel.rest = node.rest_time
	wheel.duration = node.turn_time
	wheel.wait = node.rest_time + node.delay
	wheels.append(wheel)
	return wheel


func add_span(node: SwingStair, pose: Transform3D, wheel: Wheel) -> Span:
	var span: Span = Span.new()
	span.key = node.key
	span.wheel = wheel
	span.ride = FIRST_RIDE << node.ride
	span.low = node.foot_level
	span.high = node.head_level
	span.centre = SchoolPaths.flat(pose.origin)
	span.reach = node.reach
	span.side = node.side_step
	span.first = atan2(pose.basis.z.x, pose.basis.z.z)
	span.local_rest = node.rotation.y
	span.handedness = -1 if pose.basis.determinant() < 0 else 1
	span.angle = span.first
	span.sweep = node.sweep * span.handedness
	wheel.spans.append(span)
	spans.append(span)
	var size: Vector2 = Vector2.ONE * (span.reach + 1.2)
	var bounds: Rect2 = Rect2(span.centre - size, size * 2)
	wheel.area = wheel.area.merge(bounds) if wheel.area.has_area() else bounds
	return span


func add_dock(node: StairDock, pose: Transform3D) -> void:
	var dock: Dock = Dock.new()
	dock.centre = SchoolPaths.flat(pose.origin)
	dock.inward = SchoolPaths.flat(pose.basis.z).normalized()
	dock.level = node.level
	var gate: SceneLayout.Shape = SceneLayout.Shape.new()
	gate.inverse = (
		Transform2D(SchoolPaths.flat(pose.basis.x), SchoolPaths.flat(pose.basis.z), dock.centre)
		. affine_inverse()
	)
	gate.extent = Vector2(node.width * 0.5, 0.06)
	gate.elevation = pose.origin.y + 0.55
	gate.half_height = 0.55
	gate.margin = 0.28
	dock.gate = gate
	docks.append(dock)


func add_link(node: StairLink, pose: Transform3D) -> void:
	var link: Link = Link.new()
	link.foot = SchoolPaths.flat(pose.origin)
	link.head = link.foot
	link.low = node.lower
	link.high = node.lower + 1
	links.append(link)


## Match both ends of every stop with the open sides of the galleries.
func connect_docks() -> void:
	links = links.filter(func(link: Link) -> bool: return link.span == null)
	for span: Span in spans:
		for stop: int in range(span.wheel.count()):
			var out: Vector2 = span.bearing(stop)
			var link: Link = Link.new()
			link.span = span
			link.stop = stop
			link.low = span.low
			link.high = span.high
			link.foot = span.centre + out * (span.reach + 0.62)
			link.head = span.centre - out * (span.reach + 0.62)
			links.append(link)
	for dock: Dock in docks:
		dock.stops.clear()
		for link: Link in links:
			if not link.span:
				continue
			for end: int in range(2):
				var point: Vector2 = link.foot if end == 0 else link.head
				var level: int = link.low if end == 0 else link.high
				if level == dock.level and point.distance_to(dock.centre) < 0.9:
					dock.wheel = link.span.wheel
					if not link.stop in dock.stops:
						dock.stops.append(link.stop)
		dock.refresh()


## The first active view drives the castle. A second view advancing by the
## same time does not make it run twice, and can take over during a pause.
func tick(slot: int, seconds: float) -> void:
	_clocks[slot] = maxf(_clocks[slot], time - 0.1) + seconds
	var step: float = _clocks[slot] - time
	if step > 0:
		advance(step)


func advance(seconds: float) -> void:
	time += seconds
	for wheel: Wheel in wheels:
		var was: bool = wheel.moving()
		var remaining: float = seconds
		while remaining > 0:
			var step: float = minf(remaining, 0.1)
			wheel.advance(step)
			remaining -= step
		if was or wheel.moving():
			for dock: Dock in docks:
				if dock.wheel == wheel:
					dock.refresh()


func holds(point: Vector2) -> bool:
	if suspended:
		return false
	for wheel: Wheel in wheels:
		if wheel.area.has_point(point):
			return true
	return false


func near(area: Rect2) -> bool:
	if suspended:
		return false
	for wheel: Wheel in wheels:
		if wheel.area.intersects(area):
			return true
	return false


## Only a walker already on a flight sees its full length. From a gallery
## it exists only where its surface is at the same height, so one flight
## can pass above another or above the floor of the hall.
func floor_at(point: Vector2, mask: int) -> SceneLayout.Shape:
	var height: float = base + level_of(mask) * STOREY
	for span: Span in spans:
		if point.distance_squared_to(span.centre) > span.reach * span.reach + 1.3:
			continue
		var riding: bool = mask & span.ride != 0
		for tile: SceneLayout.Shape in span.floors:
			if not tile.covers(point, 0):
				continue
			if riding or absf(tile.level(point) - height) < 1.1:
				return tile
			break
	return null


## A flight above the head is a ceiling for the camera. The flight below
## the feet is an ordinary floor and is tested together with the galleries.
func covers_eye(at: Vector3, mask: int) -> bool:
	var point: Vector2 = SchoolPaths.flat(at)
	for span: Span in spans:
		if mask & span.ride or point.distance_to(span.centre) > span.reach + 0.6:
			continue
		for tile: SceneLayout.Shape in span.floors:
			if not tile.covers(point, 0.42):
				continue
			var gap: float = at.y - tile.level(point)
			# The round landing has a deep bracket around the pillar.
			if gap < 0.3 and gap > (-1.25 if tile.radius > 0 else -0.85):
				return true
	return false


func gate_at(point: Vector2, height: float, gap: float = 0) -> Dock:
	for dock: Dock in docks:
		if dock.open or absf(height - base - dock.level * STOREY) > 1.2:
			continue
		if dock.gate.covers(point, dock.gate.margin + gap):
			return dock
	return null


func span_for(mask: int) -> Span:
	if not mask & RIDES:
		return null
	for span: Span in spans:
		if mask & span.ride:
			return span
	return null


func wheel(key: String) -> Wheel:
	for item: Wheel in wheels:
		if item.key == key:
			return item
	return null


func call_link(link: Link) -> void:
	if link.span:
		link.span.wheel.request(link.stop)


## Choose the nearest stop, measured in turns from the present position.
func call_dock(dock: Dock, eager: bool = false) -> void:
	if not dock.wheel or dock.stops.is_empty():
		return
	var best: int = dock.stops[0]
	for stop: int in dock.stops:
		if absi(stop - dock.wheel.goal) < absi(best - dock.wheel.goal):
			best = stop
	dock.wheel.request(best, eager)


## Closing a gate never traps the person standing in its line. Slide them
## towards the side where they already are, as a slow moving parapet does.
func clear_gate(point: Vector2, height: float, seconds: float) -> Vector2:
	var dock: Dock = gate_at(point, height)
	if not dock:
		return point
	var side: float = (point - dock.centre).dot(dock.inward)
	return point + dock.inward * (seconds * 3.2 * (1.0 if side >= 0 else -1.0))
