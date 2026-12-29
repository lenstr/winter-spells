class_name DepthPaths
extends SchoolPaths

## The palace has three storeys above the same patch of sand. A storey is
## a pair of access bits, so walls and floors are still authored as shapes.
const MASKS: Array[int] = [0, 128, 256]
const LEVELS: int = 384
const STAIRS: String = "palace_stairs"
var rides: Array[BubbleLift] = []
var _goal: Vector2 = Vector2.INF
var _goal_storey: int = 0
var lifts: Array[BubbleLift] = []
var _links: Array[Link] = []


## Stairs change the storey halfway up. A lift is ridden in one go.
class Link:
	var at: Vector2
	var low: int
	var lift: BubbleLift
	## Doors that hide this current from somebody who has not found it yet.
	var doors: Array[RoyalGate] = []
	var secret: bool:
		get:
			return not doors.is_empty() and not doors.any(_found)

	func _init(point: Vector3, lower: int, current: BubbleLift = null) -> void:
		at = SchoolPaths.flat(point)
		low = lower
		lift = current
		if not lift:
			return
		for node: Node in lift.get_parent().get_children():
			var door: RoyalGate = node as RoyalGate
			if door and door.kind == RoyalGate.Kind.SHELL:
				doors.append(door)

	static func _found(door: RoyalGate) -> bool:
		return door.found


func _init(level: Campus) -> void:
	super(null, null, level, STEP)
	for key: String in waypoints:
		if key.begins_with("stairs_"):
			_links.append(Link.new(School.point(waypoints[key]), 0))
	for node: Node in level.find_children("*", "", true, false):
		if node is BubbleLift:
			var lift: BubbleLift = node
			lifts.append(lift)
			_links.append(Link.new(lift.global_position, lift.lower, lift))


static func storey(mask: int) -> int:
	if mask & MASKS[2]:
		return 2
	return 1 if mask & MASKS[1] else 0


## A swimmer hovers up to two metres above the floor of a storey.
static func storey_at(y: float) -> int:
	if y < -0.2:
		return 0
	return 1 if y < 7.6 else 2


func lift_at(point: Vector2, level: int) -> BubbleLift:
	for lift: BubbleLift in lifts:
		if lift.serves(level) and lift.covers(point):
			return lift
	return null


func stands(goal: Vector2, level: int, access: int) -> bool:
	var mask: int = access | MASKS[level]
	return can_step(goal, mask) and storey_at(height(goal, mask)) == level


## Several rooms share one spot on the map. Name the storey of a goal
## in advance, otherwise a route starts looking on the current one.
func aim(goal: Vector2, level: int) -> void:
	_goal = goal
	_goal_storey = level


func route(start: Vector2, goal: Vector2, mask: int = 0) -> PackedVector2Array:
	rides.clear()
	var here: int = storey(mask)
	var access: int = mask & ~LEVELS
	var floors: Array[int] = [here, 0, 1, 2]
	if goal == _goal:
		floors.push_front(_goal_storey)
	for level: int in floors:
		if stands(goal, level, access):
			return _climb(start, here, goal, level, access)
	return _path(start, goal, mask)


func _climb(start: Vector2, from: int, goal: Vector2, to: int, access: int) -> PackedVector2Array:
	if from == to:
		return _path(start, goal, access | MASKS[from])
	var next: int = from + signi(to - from)
	var options: Array[Link] = _links.filter(
		func(link: Link) -> bool: return link.low == mini(from, next)
	)
	options.sort_custom(
		func(a: Link, b: Link) -> bool:
			# The compass must not give away a hidden passage.
			if a.secret != b.secret:
				return b.secret
			return (
				start.distance_to(a.at) + goal.distance_to(a.at)
				< start.distance_to(b.at) + goal.distance_to(b.at)
			)
	)
	for link: Link in options:
		var path: PackedVector2Array = _path(start, link.at, access | MASKS[from])
		if path.is_empty():
			continue
		var rest: PackedVector2Array = _climb(link.at, next, goal, to, access)
		if rest.is_empty():
			continue
		if link.lift:
			rides.push_front(link.lift)
		path.append_array(rest)
		return path
	return PackedVector2Array()
