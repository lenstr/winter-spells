class_name Pupil
extends RefCounted

## One pupil of the shared school. Both screens look at the same person, so
## nobody can sit in a lesson and by the fire at the same time.
enum State { STAY, RISE, READY, WALK, SETTLE }
const SIT_DOWN: float = 0.95
const SLOWEST: float = 1.12
const FASTEST: float = 1.78

var row: int
var entry: PupilRoster.Entry
var day: PupilDay
var visit: int = 0
## Night visits repeat. Every completed cycle moves their hours forward.
var lap: int = 0
var state: State = State.STAY
var place: PupilPlaces.Spot
var goal: PupilPlaces.Spot
var at: Vector2
var heading: float = 0
var speed: float = 0
var seat: float = 0
var mask: int = 0
## Behind the secret entrance of the house, visible only from the inside.
var secret: bool = false
var skating: bool = false
var since: float = 0
var pause: float = 0
## 1 on a free road, lower right behind another walker.
var spacing: float = 1
## A step to the side around somebody else, away from the route.
var aside: Vector2 = Vector2.ZERO
var sway: Vector2 = Vector2.ZERO
var missed: int = 0
var travelled: float = 0
var journey: RouteBook.Journey
var _next: RouteBook.Journey
var _next_visit: int = -1
var _line: PackedVector2Array = []
var _leg: int = 0


func current() -> PupilDay.Visit:
	return day.visits[visit]


func upcoming() -> PupilDay.Visit:
	return day.visits[day.following(visit)]


func _hours(index: int, moment: float, cycle: float) -> float:
	return moment + (lap * cycle if index >= day.night else 0.0)


func leaves(cycle: float) -> float:
	# At night nobody rings a bell. The house does not get up as one.
	var slowly: float = (row % 9) * 0.45 if visit >= day.night else 0.0
	return _hours(visit, current().until, cycle) + slowly


func arrives(cycle: float) -> float:
	var from: float = maxf(current().from, School.DAY) if lap > 0 else current().from
	return _hours(visit, from, cycle)


func moving() -> bool:
	return state == State.WALK


func resting() -> bool:
	return state == State.STAY


func remaining() -> float:
	var length: float = 0
	var here: Vector2 = at
	for i: int in range(_leg, _line.size()):
		length += here.distance_to(_line[i])
		here = _line[i]
	return length


## Used in the morning and whenever the clock is moved by hand.
func appear(index: int, laps: int) -> void:
	visit = index
	lap = laps
	place = current().spot
	goal = null
	state = State.STAY
	at = place.at
	heading = place.yaw
	seat = 1.0 if place.seated() else 0.0
	mask = place.mask(entry)
	secret = mask != 0
	skating = place.on_ice
	speed = 0
	spacing = 1
	aside = Vector2.ZERO
	sway = Vector2.ZERO
	pause = 0
	since = 8.0 + row % 7
	journey = null
	_next = null
	_next_visit = -1
	_line.clear()


## Continues a walk that began before anybody was looking.
func overtake(index: int, share: float, book: RouteBook) -> void:
	var target: PupilPlaces.Spot = day.visits[index].spot
	if target == place:
		appear(index, lap)
		return
	journey = book.request(entry, place.access, place, target)
	book.finish(journey)
	if journey.failed or journey.points.is_empty():
		appear(index, lap)
		return
	visit = index
	goal = target
	seat = 0
	at = place.access
	_depart(book)
	_stride(remaining() * clampf(share, 0, 0.94))


func prepare(book: RouteBook) -> void:
	var index: int = day.following(visit)
	if _next_visit == index or index == visit:
		return
	var target: PupilPlaces.Spot = day.visits[index].spot
	_next_visit = index
	_next = null if target == place else book.request(entry, place.access, place, target, false)


func advance(delta: float, now: float, cycle: float, book: RouteBook) -> void:
	since += delta
	if sway != aside:
		sway = sway.lerp(aside if state == State.WALK else Vector2.ZERO, 1 - exp(-delta * 4.5))
		if sway.length_squared() < 0.0001 and aside == Vector2.ZERO:
			sway = Vector2.ZERO
	if pause > 0:
		pause -= delta
		speed = maxf(0, speed - delta * 6)
		if state in [State.WALK, State.STAY]:
			return
	match state:
		State.STAY:
			speed = 0
			_stay(now, cycle, book)
		State.RISE:
			seat = maxf(0, seat - delta / SIT_DOWN)
			at = place.access.lerp(place.at, School.smooth(0, 1, seat))
			if seat <= 0:
				_change(State.READY)
		State.READY:
			book.hurry(journey)
			if journey.ready and book.may_depart():
				_depart(book)
		State.WALK:
			_walk(delta, now, cycle)
		State.SETTLE:
			speed = 0
			heading = place.yaw
			if place.seated() and since > 0.22:
				seat = minf(1, seat + delta / SIT_DOWN)
				at = place.access.lerp(place.at, School.smooth(0, 1, seat))
			if since > 0.35 and (seat >= 1 or not place.seated()):
				at = place.at
				_change(State.STAY)


func _change(next: State) -> void:
	state = next
	since = 0


func _stay(now: float, cycle: float, book: RouteBook) -> void:
	var end: float = leaves(cycle)
	if now > end - 24.0:
		prepare(book)
	if now < end:
		return
	var index: int = day.following(visit)
	if index == visit:
		return
	if index < visit:
		lap += 1
	var target: PupilPlaces.Spot = day.visits[index].spot
	if target == place:
		visit = index
		_next_visit = -1
		return
	if _next_visit != index or not _next:
		_next_visit = -1
		_next = book.request(entry, place.access, place, target)
	journey = _next
	_next = null
	_next_visit = -1
	visit = index
	goal = target
	_change(State.RISE if place.seated() else State.READY)


func _depart(book: RouteBook) -> void:
	if journey.failed or journey.points.is_empty():
		missed += 1
		var index: int = visit
		appear(index, lap)
		return
	# Friends share a lane number apart, strangers keep to the right.
	var side: float = 0.24 + 0.13 * (row % 3)
	if entry.friend >= 0 and row > entry.friend:
		side = -0.42
	_line = book.lane(journey, side)
	_leg = 0
	_change(State.WALK)


func _walk(delta: float, now: float, cycle: float) -> void:
	var left: float = remaining()
	var hurry: float = left / maxf(1.0, arrives(cycle) - now)
	var wanted: float = clampf(hurry, SLOWEST, FASTEST) * lerpf(1, entry.pace / 1.5, 0.35)
	wanted = clampf(wanted, SLOWEST, FASTEST)
	if skating:
		wanted *= 1.55
	wanted *= 0.3 + 0.7 * smoothstep(0, 1.1, left)
	speed = lerpf(speed, wanted * spacing, 1 - exp(-delta * 5))
	var distance: float = speed * delta
	travelled += distance
	_stride(distance)


func _stride(distance: float) -> void:
	while distance > 0 and _leg < _line.size():
		var target: Vector2 = _line[_leg]
		var gap: float = at.distance_to(target)
		mask = journey.masks[_leg]
		secret = journey.secret[_leg] == 1
		if gap > 0.004:
			var way: Vector2 = target - at
			heading = atan2(-way.x, -way.y)
		if gap > distance:
			at = at.move_toward(target, distance)
			break
		at = target
		distance -= gap
		_leg += 1
	if _leg >= _line.size():
		place = goal
		goal = null
		journey = null
		mask = place.mask(entry)
		secret = mask != 0
		skating = place.on_ice
		at = place.access
		_line.clear()
		_change(State.SETTLE)
