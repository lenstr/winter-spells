class_name SchoolLife
extends RefCounted

## The living school of one calendar day. The players share it while their
## calendars agree. The lunar clock moves the timetable, and the time that
## passes on a screen moves the people.
const JUMP: float = 6.0
const NEARBY: float = 24.0
const GIRTH: float = 0.68

var day: int
var table: PupilTimetable
var paths: SchoolPaths
var book: RouteBook
var pupils: Array[Pupil] = []
## Stage.people row to the row in the register.
var rows: Dictionary[int, int] = {}
var clock: float = 0
var time: float = 0
var _night: float = 0
var _credit: PackedFloat64Array = [0, 0]
var _eyes: Array[Vector3] = [Vector3.INF, Vector3.INF]
var _spacing: float = 0
var _begun: bool = false


func _init(
	entries: Array[PupilRoster.Entry],
	terrain: SchoolPaths,
	schedule: PupilTimetable,
	date: int,
	now: float,
	shared: RouteBook = null
) -> void:
	day = date
	table = schedule
	paths = terrain
	book = shared if shared else RouteBook.new(terrain)
	clock = now
	var days: Array[PupilDay] = PupilPlanner.new(entries, terrain, schedule, date).plan()
	for row: int in range(entries.size()):
		var pupil: Pupil = Pupil.new()
		pupil.row = row
		pupil.entry = entries[row]
		pupil.day = days[row]
		if terrain.pupils.walks.has(pupil.entry.resident):
			pupil.entry.pace = terrain.pupils.walks[pupil.entry.resident].speed
		pupils.append(pupil)
		rows[pupil.entry.index] = row
	_settle(false)


## Hours since sunrise. The clock stops at midnight and the night goes on.
func now() -> float:
	return clock + _night


func find(index: int) -> Pupil:
	return pupils[rows[index]] if rows.has(index) else null


## Every screen reports its own frames. A second screen on the same day adds
## nothing, and a paused one simply joins again.
func advance(slot: int, delta: float, hour: float, hero: Vector3) -> void:
	_eyes[slot] = hero
	if _credit[slot] < time - 0.3:
		_credit[slot] = time
	_credit[slot] += delta
	var step: float = _credit[slot] - time
	if step <= 0.00001:
		return
	time = _credit[slot]
	if not _begun or hour < clock - 0.01 or hour > clock + step + JUMP:
		_night = 0
		clock = hour
		_overtake(_settle(_begun))
		_begun = true
		return
	clock = hour
	if clock >= School.DAY:
		_night += step
	book.advance()
	_spacing -= step
	if _spacing <= 0:
		_spacing = 0.15
		_keep_distance()
	var hours: float = now()
	for pupil: Pupil in pupils:
		pupil.advance(step, hours, table.night_cycle, book)


## Put everybody where the timetable expects them. People in front of a
## player get up and walk instead of vanishing. Returns those people.
func _settle(gently: bool) -> Array[Pupil]:
	var hours: float = now()
	var kept: Array[Pupil] = []
	for pupil: Pupil in pupils:
		var index: int = pupil.day.at(hours)
		if gently and _watched(pupil) and pupil.state == Pupil.State.STAY:
			var before: int = maxi(0, index - 1)
			if pupil.day.visits[before].spot == pupil.place:
				pupil.visit = before
				pupil.lap = 0
				kept.append(pupil)
				continue
		if index > 0 and hours < pupil.day.visits[index].from:
			# Halfway between two places. Start the walk from the first one.
			index -= 1
		pupil.appear(index, 0)
	return kept


## A saved game may open in the middle of a break. The pupils around the
## hero are already on their way, the others leave from their last place.
func _overtake(kept: Array[Pupil]) -> void:
	var hours: float = now()
	var away: Array[Pupil] = []
	var taken: Dictionary[PupilPlaces.Spot, bool] = {}
	for pupil: Pupil in pupils:
		if pupil not in kept and _between(pupil, hours):
			away.append(pupil)
		else:
			taken[pupil.place] = true
	for pupil: Pupil in away:
		var next: PupilDay.Visit = pupil.day.visits[pupil.visit + 1]
		# On a long way to the tower somebody else may already sit there.
		if taken.has(pupil.place) or _seen(pupil.at) or _seen(next.spot.at):
			var left: float = pupil.current().until
			pupil.overtake(pupil.visit + 1, (hours - left) / (next.from - left), book)
		if not pupil.moving():
			taken[pupil.place] = true


func _between(pupil: Pupil, hours: float) -> bool:
	var next: int = pupil.visit + 1
	if pupil.lap > 0 or next >= pupil.day.visits.size():
		return false
	return hours > pupil.current().until + 1.0 and hours < pupil.day.visits[next].from


func _seen(at: Vector2) -> bool:
	for eye: Vector3 in _eyes:
		if eye != Vector3.INF and SchoolPaths.flat(eye).distance_to(at) < NEARBY * 2:
			return true
	return false


func _watched(pupil: Pupil) -> bool:
	for eye: Vector3 in _eyes:
		if eye != Vector3.INF and SchoolPaths.flat(eye).distance_to(pupil.at) < NEARBY:
			return true
	return false


## Walkers slow down behind each other and step around anybody who stands or
## comes towards them. Only the people near a player need the manners.
func _keep_distance() -> void:
	var near: Array[Pupil] = []
	for pupil: Pupil in pupils:
		pupil.spacing = 1
		pupil.aside = Vector2.ZERO
		if pupil.seat < 0.5 and _watched(pupil):
			near.append(pupil)
	for pupil: Pupil in near:
		if not pupil.moving():
			continue
		var ahead: Vector2 = Vector2(-sin(pupil.heading), -cos(pupil.heading))
		var right: Vector2 = Vector2(-ahead.y, ahead.x)
		var push: float = 0
		for other: Pupil in near:
			if other == pupil or other.mask != pupil.mask:
				continue
			var gap: Vector2 = other.at - pupil.at
			if absf(gap.x) > 2.0 or absf(gap.y) > 2.0:
				continue
			var forward: float = gap.dot(ahead)
			var across: float = gap.dot(right)
			if forward < -0.35 or forward > 1.9 or absf(across) > GIRTH:
				continue
			var way: Vector2 = Vector2(-sin(other.heading), -cos(other.heading))
			if other.moving() and other.pause <= 0 and way.dot(ahead) > 0.3:
				if forward > 0.05 and forward < 1.2 and absf(across) < 0.36:
					var room: float = smoothstep(0.5, 1.2, forward)
					pupil.spacing = minf(pupil.spacing, 0.45 + 0.4 * room)
				continue
			# Two people face to face both keep to the right.
			var side: float = -signf(across) if absf(across) > 0.12 else 1.0
			var needed: float = GIRTH - absf(across)
			if other.moving() and other.pause <= 0:
				needed *= 0.6
			if needed > absf(push):
				push = needed * side
		if push:
			pupil.aside = _room(pupil, right * push)


func _room(pupil: Pupil, step: Vector2) -> Vector2:
	for way: Vector2 in [step, -step.normalized() * GIRTH]:
		if paths.clear_segment(pupil.at, pupil.at + way, pupil.mask):
			return way
	return Vector2.ZERO


## The house at the desks of a classroom, or -1 in the break.
func house_in(subject: int) -> int:
	if not table.held(subject, clock):
		return -1
	var room: Array[Pupil] = present(paths.pupils.lesson(subject))
	return room[0].entry.house if not room.is_empty() else -1


func present(venue: PupilPlaces.Venue) -> Array[Pupil]:
	var result: Array[Pupil] = []
	for pupil: Pupil in pupils:
		if pupil.place and pupil.place.venue == venue and not pupil.moving():
			result.append(pupil)
	return result
