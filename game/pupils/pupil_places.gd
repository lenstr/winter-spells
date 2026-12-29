@tool
class_name PupilPlaces
extends RefCounted

## World positions of every venue, seat and authored walk. SchoolPaths fills
## this register while it reads the scenes, so a moved chair or room needs
## no second list of coordinates.
var venues: Dictionary[String, Venue] = {}
## Authored walks of the named residents, by their row in people.json.
var walks: Dictionary[int, Walk] = {}
var _loose: Array[Spot] = []


## A seat needs its room for routing, and the timetable needs all the
## seats in a room. Break that cycle when the scene index is retired.
func _notification(what: int) -> void:
	if what == NOTIFICATION_PREDELETE:
		for room: Venue in venues.values():
			room.spots.clear()


class Venue:
	var key: String
	var kind: PupilVenue.Kind
	var house: int = -1
	var where: String
	var whither: String
	var doors: Array[Vector2] = []
	var approach: Array[Vector2] = []
	var roundabout: float = 0
	var lines: PackedStringArray
	var chatter: PackedStringArray
	var spots: Array[Spot] = []
	var centre: Vector3

	func private() -> bool:
		return kind == PupilVenue.Kind.LOUNGE


class Spot:
	var venue: Venue
	var home: String
	var at: Vector2
	var level: float
	var yaw: float
	var access: Vector2
	var pose: PupilSpot.Pose = PupilSpot.Pose.STAND
	var task: String = "default"
	var circle: int = 0
	var storey: String = "lounge"
	var line: String
	## Only for authored walks.
	var evening_line: String
	var evening_task: String
	var wait: float = 0
	var on_ice: bool = false

	func seated() -> bool:
		return pose != PupilSpot.Pose.STAND

	func high() -> bool:
		return storey == "boys"

	func mask(entry: PupilRoster.Entry) -> int:
		if not venue or not venue.private():
			return 0
		return entry.mask | (SchoolPaths.UPSTAIRS if high() else 0)

	func beside(paths: SchoolPaths) -> Spot:
		var other: Spot = Spot.new()
		other.venue = venue
		other.task = "listen"
		other.on_ice = on_ice
		other.wait = wait
		var side: Vector2 = Vector2.RIGHT.rotated(-yaw)
		var front: Vector2 = Vector2.UP.rotated(-yaw)
		for offset: Vector2 in [
			side * 0.95 + front * 0.3, front * 0.3 - side * 0.95, front * 1.05, front * -1.0
		]:
			var place: Vector2 = at + offset
			if paths.can_step(place) and paths.clear_segment(at, place):
				other.at = place
				other.access = place
				other.level = paths.height(place)
				# Face the friend, a little towards the view they share.
				var gaze: Vector2 = at + front * 0.8 - place
				other.yaw = atan2(-gaze.x, -gaze.y)
				return other
		return null


class Walk:
	var stops: Array[Spot] = []
	var winter: Array[Spot] = []
	var question: String
	var reply: String
	var speed: float
	var curfew: float

	func chain(cold: bool) -> Array[Spot]:
		return winter if cold and not winter.is_empty() else stops

	func evening(cold: bool) -> Spot:
		for spot: Spot in chain(cold):
			if not spot.evening_line.is_empty():
				return spot
		return null


func visit(node: Node, pose: Transform3D) -> void:
	if node is PupilVenue:
		_venue(node as PupilVenue, pose)
	elif node is PupilSpot:
		_spot(node as PupilSpot, pose)
	elif node is Outing:
		_walk(node as Outing, pose)


func _venue(node: PupilVenue, pose: Transform3D) -> void:
	var venue: Venue = Venue.new()
	venue.key = node.key
	venue.kind = node.kind
	venue.house = School.HOUSES.find(node.house)
	venue.where = node.where
	venue.whither = node.whither
	venue.roundabout = node.roundabout
	venue.lines = node.lines
	venue.chatter = node.chatter
	venue.centre = pose.origin
	for door: Vector3 in node.doors:
		venue.doors.append(SchoolPaths.flat(pose * door))
	for point: Vector3 in node.approach:
		venue.approach.append(SchoolPaths.flat(pose * point))
	venues[node.key] = venue
	for spot: Spot in _loose.duplicate():
		if spot.home == node.key:
			_join(spot, venue)
			_loose.erase(spot)


func _join(spot: Spot, venue: Venue) -> void:
	spot.venue = venue
	venue.spots.append(spot)


func _spot(node: PupilSpot, pose: Transform3D) -> void:
	var spot: Spot = Spot.new()
	spot.at = SchoolPaths.flat(pose.origin)
	spot.level = pose.origin.y
	spot.yaw = pose.basis.get_euler().y
	spot.access = SchoolPaths.flat(pose * node.access)
	spot.pose = node.pose
	spot.task = node.task
	spot.circle = node.circle
	spot.storey = node.storey
	spot.line = node.line
	spot.home = node.venue
	var parent: Node = node.get_parent()
	while spot.home.is_empty() and parent:
		if parent is PupilVenue:
			spot.home = (parent as PupilVenue).key
		parent = parent.get_parent()
	if venues.has(spot.home):
		_join(spot, venues[spot.home])
	else:
		_loose.append(spot)


func _walk(node: Outing, pose: Transform3D) -> void:
	var walk: Walk = Walk.new()
	var row: int = -1
	walk.question = node.question
	walk.reply = node.reply
	walk.speed = node.speed
	walk.curfew = node.curfew
	var place: Venue = Venue.new()
	place.kind = PupilVenue.Kind.OPEN
	place.where = "на прогулке"
	place.whither = "на прогулку"
	place.centre = pose.origin
	for child: Node in node.get_children():
		var stop: WalkStop = child as WalkStop
		if not stop:
			continue
		if stop.kind == WorldAnchor.Kind.RESIDENT:
			row = stop.index
		var at: Transform3D = pose * stop.transform
		var spot: Spot = Spot.new()
		spot.venue = place
		spot.at = SchoolPaths.flat(at.origin)
		spot.access = spot.at
		spot.level = at.origin.y
		spot.yaw = at.basis.get_euler().y
		spot.task = stop.gesture if stop.gesture != "default" else node.gesture
		spot.line = stop.line
		spot.wait = stop.wait_seconds
		spot.on_ice = stop.winter_only
		if stop.evening:
			spot.evening_line = stop.evening_line if stop.evening_line else stop.line
			spot.evening_task = (
				stop.evening_gesture if stop.evening_gesture != "default" else spot.task
			)
		if stop.winter_only and node.seasonal_route:
			walk.winter.append(spot)
		elif not stop.winter_only:
			walk.stops.append(spot)
	if row >= 0 and not walk.stops.is_empty():
		walks[row] = walk
		place.key = "walk%d" % row


func lounge(house: int) -> Venue:
	return venues.get("lounge_" + School.HOUSES[house])


## Classrooms carry their number from campus.json.
func lesson(room: int) -> Venue:
	return venues.get("class%d" % room)


func of_kind(kind: PupilVenue.Kind) -> Array[Venue]:
	var result: Array[Venue] = []
	for key: String in venues:
		if venues[key].kind == kind:
			result.append(venues[key])
	return result
