class_name DiveLens
extends RefCounted

## The lens stays below the bright underside of the lake.
const SURFACE: float = 17.6
const MAX_EYE_HEIGHT: float = 4.04
const OPEN: Array[String] = [
	"basin", "landing", "steps", "tea", "stargazer", "rear", "balcony", "terrace"
]
## Rooms two storeys high, where looking up is worth it.
const TALL: Array[String] = [
	"gallery", "throne", "library", "treasure", "west", "east", "observatory", "ballroom",
	"nave_gallery", "royal_box", "palace_stairs", "jelly_garden", "chart_hall",
	"west_passage", "east_passage", "west_balcony", "east_balcony"
]
var under_roof: bool = false
var _arm: float = 1.0
var _tall: float = 0.0
var _walker: Traveller
var _doors: Array[RoyalGate]
var _homes: Array[SceneLayout.Shape] = []
var _entries: Array[Transform3D] = []
var _open: Array[String] = OPEN.duplicate()
var _throne: WaterResident
var _arrival: WorldAnchor


func _init(
	walker: Traveller,
	level: Campus,
	paths: SchoolPaths,
	gates: Array[RoyalGate],
	king: WaterResident
) -> void:
	_walker = walker
	_doors = gates
	_throne = king
	for waypoint: WorldAnchor in level.anchors:
		if waypoint.key == "landing":
			_arrival = waypoint
		# A cottage gives its waypoint the same name as its floor.
		var spot: Vector2 = SchoolPaths.flat(waypoint.global_position)
		if waypoint.key and paths.zone(spot) == waypoint.key:
			_homes.append(paths.surface(spot))
			if waypoint.key not in _open:
				_open.append(waypoint.key)
	# Only the doors of these cottages. Palace halls keep their own rules.
	for waypoint: WorldAnchor in level.anchors:
		if waypoint.kind != WorldAnchor.Kind.PASSAGE:
			continue
		var threshold: Vector3 = waypoint.to_global(Vector3.FORWARD * 1.2)
		if paths.surface(SchoolPaths.flat(threshold)) in _homes:
			_entries.append(waypoint.global_transform)


func reset() -> void:
	_arm = 1.0


## The open middle of a hall belongs to the storey below. The eye may hang
## over it, as long as it stays between a visible floor and its ceiling.
func _afloat(pos: Vector2, y: float) -> bool:
	var paths: SchoolPaths = _walker.paths
	var access: int = _walker.secret_mask & ~DepthPaths.LEVELS
	for level: int in DepthPaths.MASKS:
		var tile: SceneLayout.Shape = paths.surface(pos, access | level)
		if not tile:
			continue
		var above: float = y - tile.level(pos)
		if above >= 0.18 and above <= tile.headroom:
			return true
	return false


func obstructed(eye: Vector3) -> bool:
	var paths: SchoolPaths = _walker.paths
	var pos: Vector2 = SchoolPaths.flat(eye)
	if eye.y > SURFACE or not _afloat(pos, eye.y):
		return true
	if paths.layout.blocked(pos, eye.y, true, 0, _walker.secret_mask):
		return true
	for gate: RoyalGate in _doors:
		if gate.global_position.distance_squared_to(eye) < 157 and gate.blocks(eye, 0.22):
			return true
	return false


## How far the lens may look in through an open door, and how much of
## the lintel lies between it and the hero. Zero for both elsewhere.
func _doorway(avatar: Vector3, eye: Vector3, yaw: float) -> Vector2:
	var result: Vector2 = Vector2.ZERO
	for door: Transform3D in _entries:
		var hero: Vector3 = avatar * door
		if absf(hero.x) > 1.7 or absf(hero.z) > 6 or absf(hero.y) > 3:
			continue
		var across: float = 1 - smoothstep(0.7, 1.7, absf(hero.x))
		var back: float = door.basis.z.normalized().dot(Vector3.BACK.rotated(Vector3.UP, yaw))
		var straight: float = smoothstep(0.9, 0.99, back) * (1 - smoothstep(3.4, 5, -hero.z))
		result.x = maxf(result.x, across * straight)
		var lens: Vector3 = eye * door
		if hero.z * lens.z < 0:
			var gap: float = minf(absf(hero.z), absf(lens.z))
			result.y = maxf(result.y, across * smoothstep(0, 0.9, gap))
	return result


## Once the hero has left a house behind, its porch must not swallow the
## lens. Shorten the boom so that it stays in front of the open door.
func _keep_outside(avatar: Vector3, pivot: Vector3, eye: Vector3) -> Vector3:
	for door: Transform3D in _entries:
		var hero: Vector3 = avatar * door
		var lens: Vector3 = eye * door
		if hero.z < 0.8 or hero.z > 12 or absf(hero.y) > 3 or lens.z > 1.5:
			continue
		var crossing: float = lerpf(hero.x, lens.x, (hero.z - 1.5) / (hero.z - lens.z))
		var facing: float = 1 - smoothstep(1.9, 3.0, absf(crossing))
		var limit: float = lerpf(lens.z, 1.5, smoothstep(0.8, 4.8, hero.z) * facing)
		eye = pivot.lerp(eye, (hero.z - limit) / (hero.z - lens.z))
	return eye


## Rooms and their doors have less headroom than the open water.
func shelter(at: Vector2) -> float:
	return _house(at)


func _house(at: Vector2) -> float:
	var amount: float = 0
	for room: SceneLayout.Shape in _homes:
		var off: Vector2 = (room.inverse * at).abs() - room.extent
		amount = maxf(amount, 1 - smoothstep(0.1, 2.45, maxf(off.x, off.y)))
	return amount


func _camera_reach(pivot: Vector3, target: Vector3, delta: float) -> Vector3:
	var permitted: float = 1.0
	for i: int in range(1, 33):
		if obstructed(pivot.lerp(target, i / 32.0)):
			permitted = (i - 1) / 32.0
			break
	_arm = minf(permitted, lerpf(_arm, permitted, 1.0 - exp(-8 * delta)))
	return pivot.lerp(target, _arm)


func follow(delta: float, action: SchoolTrigger) -> void:
	var lens: Camera3D = _walker.camera
	var point: Vector2 = _walker.point
	var zone: String = _walker.paths.zone(point, _walker.secret_mask)
	var height: float = _walker.floor_y
	var avatar: Vector3 = _walker.hero.position
	var form: HeroForm = _walker.hero.guise
	var yaw: float = _walker.yaw
	var distance: float = _walker.distance * form.closeness
	var hall: float = 0
	var audience: float = 0
	var street: float = 0
	if _throne:
		var along: Vector3 = _throne.to_local(avatar)
		hall = 1 - smoothstep(3.5, 9, Vector2(along.x, along.z).length())
		var front: float = smoothstep(0.74, 0.98, cos(yaw - _throne.global_rotation.y))
		audience = hall * front * (1 - smoothstep(0.3, 1.8, absf(along.x)))
	if _arrival:
		var approach: Vector3 = _arrival.to_local(avatar)
		street = smoothstep(0.74, 0.98, cos(yaw - _arrival.global_rotation.y))
		street *= smoothstep(-14, -5, approach.z) * (1 - smoothstep(3, 10, absf(approach.x)))
		street *= 1 - _house(point)
	var indoor: float = 0 if zone in _open else 1
	under_roof = zone in TALL
	_tall = lerpf(_tall, 1.0 if zone in TALL else 0.0, 1 - exp(-3 * delta))
	var afloat: float = smoothstep(0, 1.85, avatar.y - height)
	var raised: float = 0.55 * _tall if _walker.tilt > 0 else 0.0
	var pitch: float = clampf(
		_walker.tilt * (0.75 + raised) - 0.057 + 0.19 * street, -0.56, 0.36 + 0.16 * _tall
	)
	var arm: float = lerpf(distance, 2.77, audience) * cos(pitch)
	var aspect: float = lens.get_viewport().get_visible_rect().size.aspect()
	var wide: float = smoothstep(0.56, 1.3, aspect)
	var shoulder: float = lerpf(0.82 + 0.78 * wide, 0.66, _house(point)) + 0.22 * hall
	var gallery: float = 0
	if action and action.key in ["harp", "coral"]:
		var middle: Vector2 = SchoolPaths.flat(action.global_position)
		gallery = (
			smoothstep(0.74, 0.98, cos(yaw))
			* (1 - smoothstep(1.8, 3.75, point.distance_to(middle)))
		)
		shoulder = lerpf(shoulder, middle.x - point.x + 0.36 - arm * sin(yaw), gallery)
	if zone in ["west", "east", "east_passage", "west_passage"]:
		shoulder = 0.27
	var pivot: Vector3 = avatar + Vector3.UP * (lerpf(1.55, 1.17, afloat) - form.crouch * 0.8)
	var vertical: float = 1.19 + hall * 0.79 - afloat * 0.58 - distance * sin(pitch)
	vertical -= form.crouch * 0.42
	var target: Vector3 = pivot + Vector3(shoulder, vertical, arm).rotated(Vector3.UP, yaw)
	var ceiling: float = height + MAX_EYE_HEIGHT
	target.y = clampf(target.y, height + 0.65, ceiling)
	target = _walker.paths.align_eye(target, avatar, yaw)
	# A room keeps the lens between its walls before it can touch them.
	# Otherwise every jamb and corner would cut the boom while turning.
	# Straight in front of the open door the lens may stay outside.
	var door: Vector2 = _doorway(avatar, target, yaw)
	var room: SceneLayout.Shape = _walker.paths.surface(point, _walker.secret_mask)
	if room in _homes:
		target = room.keep_inside(target, point).lerp(target, door.x)
	target.y = lerpf(target.y, minf(target.y, height + 2.6), door.y)
	target = _keep_outside(avatar, pivot, target)
	var eye: Vector3 = _camera_reach(pivot, target, delta)
	var near: float = 1 - smoothstep(0, 3.39 + 2.2 * _tall, _arm * distance)
	eye.y = lerpf(eye.y, ceiling, near)
	var angle: float = (
		pitch
		- 0.12 * form.crouch
		- 0.035 * street
		- 0.09 * audience
		- (0.11 - 0.05 * _tall) * indoor
		- 0.08 * (1 - indoor) * (1 - street)
	)
	var offset: float = lerpf(shoulder * (0.039 + hall * 0.058 + audience * 0.121), 0.037, gallery)
	# When the wall shortens the boom, keep room above the hat for a
	# guard, a door or the next mosaic. A constant downward angle used
	# to crop out the guard just as the warning appeared.
	var normal: float = _walker.field_of_view() - wide * 1.7
	var compact: float = 1.0 - smoothstep(355, 570, lens.get_viewport().get_visible_rect().size.y)
	lens.fov = lerpf(normal, maxf(normal, 76.0 + 9.0 * compact), near)
	var axis: Vector3 = Vector3.BACK.rotated(Vector3.UP, yaw + offset)
	var span: float = maxf(0, (eye - pivot).dot(axis))
	var down: float = -atan2(eye.y - pivot.y, span)
	var headroom: float = atan(0.52 * tan(deg_to_rad(lens.fov) * 0.5))
	lens.position = eye
	lens.rotation = Vector3(lerpf(angle, down + headroom, near), yaw + offset, 0)
