class_name PupilPlanner
extends RefCounted

## Turns the timetable, the register and the authored places into one day for
## everybody. The same date always gives the same day, and a spot is reserved
## for a single pupil at a time.
const CLUBS: Array[String] = [
	"workshop0",
	"workshop3",
	"workshop5",
	"workshop1",
	"workshop4",
	"workshop2",
	"workshop7",
	"workshop6"
]
const WALKS: Array[String] = [
	"yard", "hall_blue", "atrium", "garden", "yard", "gallery", "aurora", "hall_red"
]
const WAITING: Array[String] = [
	"yard", "gallery", "atrium", "hall", "aurora", "garden", "hall_blue", "hall_red"
]
const EVENINGS: Array[String] = ["yard", "workshop2", "stars", "yard", "hall", "workshop3"]
const MARGIN: float = 2.0
const SHORTEST: float = 7.0

var entries: Array[PupilRoster.Entry]
var paths: SchoolPaths
var places: PupilPlaces
var table: PupilTimetable
var day: int
var cold: bool
var days: Array[PupilDay] = []
var _wishes: Array[Wish] = []
var _taken: Dictionary[PupilPlaces.Spot, PackedVector2Array] = {}


class Wish:
	var row: int
	var purpose: StringName
	var venues: Array[PupilPlaces.Venue] = []
	var storey: String = ""
	var from: float
	var until: float
	## The bell does not wait. Everything before a lesson is cut short.
	var fixed: bool = false


func _init(
	register: Array[PupilRoster.Entry], terrain: SchoolPaths, schedule: PupilTimetable, date: int
) -> void:
	entries = register
	paths = terrain
	places = terrain.pupils
	table = schedule
	day = date
	cold = School.season(date) == "winter"


func plan() -> Array[PupilDay]:
	for row: int in range(entries.size()):
		days.append(PupilDay.new())
		_wish_day(row)
	_wishes.sort_custom(_earlier)
	for wish: Wish in _wishes:
		_grant(wish)
	for row: int in range(entries.size()):
		if _walker(row):
			_outings(row)
	for row: int in range(entries.size()):
		if not _walker(row) and _escort(row):
			_accompany(row)
	for row: int in range(entries.size()):
		_fill(row)
	_nights()
	return days


func _earlier(a: Wish, b: Wish) -> bool:
	if absf(a.from - b.from) > 0.001:
		return a.from < b.from
	# Lessons have the first choice of seats at the bell.
	return a.fixed and not b.fixed if a.fixed != b.fixed else a.row < b.row


func _walker(row: int) -> bool:
	return entries[row].resident >= 0 and places.walks.has(entries[row].resident)


func _escort(row: int) -> bool:
	return entries[row].friend >= 0 and _walker(entries[row].friend)


## Position among the classmates who have no authored walk of their own.
func _rank(row: int) -> int:
	var rank: int = 0
	for other: int in range(row):
		if (
			entries[other].house == entries[row].house
			and entries[other].course == entries[row].course
			and not _walker(other)
			and not _escort(other)
		):
			rank += 1
	return rank


func _wish_day(row: int) -> void:
	var entry: PupilRoster.Entry = entries[row]
	var regular: bool = not _walker(row) and not _escort(row)
	var turn: int = posmod(_rank(row) + day, 4) if regular else 3
	var start: float = 0
	var study: bool = false
	var window: int = 0
	for part: int in range(2):
		var block: int = entry.course + part * 2
		if block >= table.lessons.size():
			break
		if not entry.lessons & (1 << part):
			continue
		if regular and turn == part:
			# One of four stays behind with a book and keeps the lounge alive.
			study = true
			continue
		var hours: Vector2 = table.lessons[block]
		_window(row, start, hours.x, window, study)
		study = false
		window += 1
		var wish: Wish = _want(row, &"lesson", hours.x - 5.0, hours.y + (row % 5) * 0.8)
		wish.fixed = true
		wish.venues.append(places.lesson(table.room(block, entry.house, day)))
		start = wish.until
	_window(row, start, table.evening, window, study)
	if not _walker(row):
		_evening(row)


func _want(row: int, purpose: StringName, from: float, until: float) -> Wish:
	var wish: Wish = Wish.new()
	wish.row = row
	wish.purpose = purpose
	wish.from = from
	wish.until = until
	_wishes.append(wish)
	return wish


func _window(row: int, from: float, until: float, index: int, study: bool) -> void:
	if until - from < SHORTEST or _walker(row):
		return
	var entry: PupilRoster.Entry = entries[row]
	if from <= 0 and (until < 90 or study):
		_lounge(row, 0, until, study)
		return
	if study:
		_lounge(row, from, until, true)
		return
	if _escort(row) and posmod(day + index, 2) == 0:
		return
	var parts: int = 2 if until - from > 200 else 1
	var length: float = (until - from) / parts
	for part: int in range(parts):
		var begin: float = from + length * part
		var end: float = begin + length
		match posmod(_rank(row) + entry.house + day + index + part * 3, 4):
			0:
				_club(row, begin, end, index + part)
			1:
				_stay(row, &"library", [places.venues.get("hall")], begin, end)
			2:
				var key: String = WALKS[posmod(entry.house + day + index + part, WALKS.size())]
				_stay(row, &"walk", [places.venues.get(key)], begin, end)
			_:
				_lounge(row, begin, end, false)


func _club(row: int, from: float, until: float, index: int) -> void:
	var entry: PupilRoster.Entry = entries[row]
	# Two societies meet in every break. Pairs of houses share one of them.
	var first: int = day * 3 + entry.course * 4 + index * 2 + entry.house % 2
	var key: String = CLUBS[posmod(first, CLUBS.size())]
	_stay(row, &"club", [places.venues.get(key), places.venues.get(entry.hobby)], from, until)


func _stay(
	row: int, purpose: StringName, options: Array, from: float, until: float, storey: String = ""
) -> void:
	var count: int = maxi(1, roundi((until - from) / table.stay))
	for i: int in range(count):
		var share: float = (until - from) / count
		var wish: Wish = _want(row, purpose, from + share * i, from + share * (i + 1))
		wish.storey = storey
		for venue: PupilPlaces.Venue in options:
			if venue:
				wish.venues.append(venue)
		wish.venues.append(places.lounge(entries[row].house))


func _lounge(row: int, from: float, until: float, study: bool) -> void:
	_stay(row, &"study" if study else &"lounge", [], from, until, "lounge")


func _evening(row: int) -> void:
	var entry: PupilRoster.Entry = entries[row]
	var choice: int = posmod(_rank(row) + entry.house * 3 + entry.course + day, 8)
	if choice >= EVENINGS.size() or _escort(row):
		_lounge(row, table.evening, table.curfew, false)
		return
	var venue: PupilPlaces.Venue = places.venues.get(EVENINGS[choice])
	_stay(row, &"evening", [venue], table.evening, table.curfew)


func _free(spot: PupilPlaces.Spot, from: float, until: float) -> bool:
	for span: Vector2 in _taken.get(spot, PackedVector2Array()):
		if from < span.y + MARGIN and until > span.x - MARGIN:
			return false
	return true


func _reserve(spot: PupilPlaces.Spot, from: float, until: float) -> void:
	var spans: PackedVector2Array = _taken.get(spot, PackedVector2Array())
	spans.append(Vector2(from, until))
	_taken[spot] = spans


## Everybody who will be in the room at the same time.
func _present(venue: PupilPlaces.Venue, wish: Wish) -> Array[int]:
	var result: Array[int] = []
	for row: int in range(days.size()):
		var other: PupilDay.Visit = days[row].last()
		if row == wish.row or not other or other.spot.venue != venue:
			continue
		if other.from < wish.until and other.until > wish.from and other.spot.circle > 0:
			result.append(row)
	return result


func _company(spot: PupilPlaces.Spot, wish: Wish, present: Array[int]) -> float:
	if spot.circle == 0:
		return 0
	var value: float = 0
	for row: int in present:
		var other: PupilPlaces.Spot = days[row].last().spot
		if other != spot and other.circle == spot.circle and other.storey == spot.storey:
			value += 3.2 if entries[wish.row].friend == row else 1.6
	return value


func _choose(wish: Wish, previous: PupilDay.Visit) -> PupilPlaces.Spot:
	var entry: PupilRoster.Entry = entries[wish.row]
	for venue: PupilPlaces.Venue in wish.venues:
		var best: PupilPlaces.Spot
		var score: float = -INF
		var present: Array[int] = _present(venue, wish)
		for i: int in range(venue.spots.size()):
			var spot: PupilPlaces.Spot = venue.spots[i]
			if venue.private():
				if venue.house != entry.house:
					continue
				if spot.storey != ("lounge" if wish.storey.is_empty() else wish.storey):
					continue
			if not _free(spot, wish.from - 1.0, wish.until):
				continue
			var value: float = _company(spot, wish, present)
			value += fposmod(sin(wish.row * 12.9 + i * 78.2 + day * 3.7) * 43758.5, 1.0) * 2.4
			if previous and previous.spot == spot:
				value -= 2.6
			if value > score:
				best = spot
				score = value
		if best:
			return best
	return null


func _grant(wish: Wish) -> void:
	var record: PupilDay = days[wish.row]
	var previous: PupilDay.Visit = record.last()
	var spot: PupilPlaces.Spot = _choose(wish, previous)
	if not spot:
		# Every chair is taken. Stay a little longer in the previous place.
		if previous and _free_after(previous, wish.until):
			previous.until = wish.until
		return
	var from: float = wish.from
	var until: float = wish.until
	while previous:
		if previous.spot == spot and previous.purpose == wish.purpose:
			previous.until = until
			_reserve(spot, from, until)
			return
		var walk: float = table.travel(previous.spot, spot)
		if not wish.fixed:
			from = maxf(from, previous.until + walk)
			if until - from < SHORTEST:
				return
			break
		previous.until = minf(previous.until, from - walk)
		if previous.until - previous.from >= SHORTEST:
			break
		if record.visits.size() == 1:
			# There is always somewhere to wake up, even on a hurried morning.
			previous.until = minf(from, maxf(previous.from, previous.until) + 0.8)
			break
		record.visits.pop_back()
		previous = record.last()
	_reserve(spot, from, until)
	record.add(spot, from, until, wish.purpose)


func _free_after(previous: PupilDay.Visit, until: float) -> bool:
	for span: Vector2 in _taken.get(previous.spot, PackedVector2Array()):
		if span.x > previous.from + 0.1 and until > span.x - MARGIN:
			return false
	_reserve(previous.spot, previous.until, until)
	return true


## A named resident follows the stops of the scene in their written order.
## The lessons are already in the day. Fill every gap around them.
func _outings(row: int) -> void:
	var record: PupilDay = days[row]
	var lessons: Array[PupilDay.Visit] = record.visits.duplicate()
	var walk: PupilPlaces.Walk = places.walks[entries[row].resident]
	var chain: Array[PupilPlaces.Spot] = walk.chain(cold)
	record.visits.clear()
	var time: float = 0
	var here: PupilPlaces.Spot = chain[0]
	var index: int = 0
	var step: int = 1
	for i: int in range(lessons.size() + 1):
		var lesson: PupilDay.Visit = lessons[i] if i < lessons.size() else null
		var limit: float = lesson.from if lesson else walk.curfew
		var goal: PupilPlaces.Spot = lesson.spot if lesson else here
		while true:
			var stop: PupilPlaces.Spot = chain[index]
			var arrival: float = time + (table.travel(here, stop) if time else 0.0)
			var back: float = table.travel(stop, goal) if lesson else 0.0
			var wait: float = maxf(8.0, stop.wait * 1.35)
			if arrival + 6.0 > limit - back:
				if record.visits.is_empty():
					# The first walk of a hurried morning starts near the door.
					record.add(chain[0], 0, maxf(0.8, limit - back), &"walk")
				break
			var until: float = minf(arrival + wait, limit - back)
			record.add(stop, arrival, until, &"walk")
			time = until
			here = stop
			if chain.size() < 2:
				break
			if index == 0:
				step = 1
			elif index == chain.size() - 1:
				step = -1
			index += step
		if not lesson:
			break
		record.visits.append(lesson)
		time = lesson.until
		here = lesson.spot
		index = _closest(chain, here.at)
	if record.last().purpose == &"walk":
		record.last().until = maxf(record.last().until, walk.curfew)


func _closest(chain: Array[PupilPlaces.Spot], from: Vector2) -> int:
	var best: int = 0
	for i: int in range(chain.size()):
		if from.distance_squared_to(chain[i].at) < from.distance_squared_to(chain[best].at):
			best = i
	return best


## The friend joins the walks that fit between their own errands.
func _accompany(row: int) -> void:
	var record: PupilDay = days[row]
	var guide: PupilDay = days[entries[row].friend]
	var shared: Array[PupilDay.Visit] = []
	for visit: PupilDay.Visit in guide.visits:
		if visit.purpose != &"walk" or not _gap(record, visit):
			continue
		var spot: PupilPlaces.Spot = visit.spot.beside(paths)
		if not spot:
			continue
		var copy: PupilDay.Visit = PupilDay.Visit.new()
		copy.spot = spot
		copy.from = visit.from
		copy.until = visit.until
		copy.purpose = &"company"
		shared.append(copy)
	record.visits.append_array(shared)
	record.visits.sort_custom(
		func(a: PupilDay.Visit, b: PupilDay.Visit) -> bool: return a.from < b.from
	)


func _gap(record: PupilDay, visit: PupilDay.Visit) -> bool:
	for other: PupilDay.Visit in record.visits:
		var walk: float = table.travel(other.spot, visit.spot)
		if visit.from < other.until + walk and visit.until > other.from - walk:
			return false
	return true


## Long breaks between distant errands are spent somewhere on the way.
func _fill(row: int) -> void:
	var visits: Array[PupilDay.Visit] = days[row].visits
	var index: int = 0
	while index + 1 < visits.size():
		var before: PupilDay.Visit = visits[index]
		var after: PupilDay.Visit = visits[index + 1]
		index += 1
		var direct: float = table.travel(before.spot, after.spot)
		if after.from - before.until - direct < 34.0:
			continue
		for i: int in range(WAITING.size()):
			var key: String = WAITING[posmod(row + day + index + i, WAITING.size())]
			if not places.venues.has(key):
				continue
			var rest: PupilDay.Visit = _pause_at(places.venues[key], before, after)
			if rest:
				# What is left of the break may lead to one more place.
				visits.insert(index, rest)
				break


func _pause_at(
	venue: PupilPlaces.Venue, before: PupilDay.Visit, after: PupilDay.Visit
) -> PupilDay.Visit:
	for spot: PupilPlaces.Spot in venue.spots:
		if spot.storey != "lounge":
			continue
		var from: float = before.until + table.travel(before.spot, spot)
		var until: float = after.from - table.travel(spot, after.spot)
		if until - from > table.stay * 1.5:
			until = from + table.stay
		if until - from < 15.0 or not _free(spot, from - 1.0, until):
			continue
		_reserve(spot, from, until)
		var rest: PupilDay.Visit = PupilDay.Visit.new()
		rest.spot = spot
		rest.from = from
		rest.until = until
		rest.purpose = &"library" if venue.kind == PupilVenue.Kind.LIBRARY else &"walk"
		return rest
	return null


## Three of each house read by the fire, the others go upstairs in turns.
## Half of the named residents keep their evening watch outside.
func _nights() -> void:
	var quarter: float = table.night_cycle / 4.0
	for house: int in range(4):
		var household: Array[int] = []
		for row: int in range(entries.size()):
			if entries[row].house != house:
				continue
			var record: PupilDay = days[row]
			record.night = record.visits.size()
			household.append(row)
		for part: int in range(4):
			var from: float = School.DAY + quarter * part
			# Rows that stay by the fire come first and choose their seats.
			for i: int in range(household.size()):
				var row: int = household[i]
				if _watch(row, part):
					var spot: PupilPlaces.Spot = _watch_spot(row)
					if spot:
						_night_visit(row, spot, from, from + quarter, &"watch")
						continue
				var place: int = posmod(i + part * 3 + day * 5, household.size())
				var storey: String = "boys" if entries[row].hero == 1 else "girls"
				var wish: Wish = Wish.new()
				wish.row = row
				wish.from = from
				wish.until = from + quarter
				wish.purpose = &"night" if place < 5 else &"bed"
				wish.venues.append(places.lounge(house))
				wish.storey = "lounge" if place < 5 else storey
				var chosen: PupilPlaces.Spot = _choose(wish, null)
				if not chosen:
					wish.storey = storey if place < 5 else "lounge"
					wish.purpose = &"bed" if place < 5 else &"night"
					chosen = _choose(wish, null)
				if chosen:
					_reserve(chosen, wish.from, wish.until)
					_night_visit(row, chosen, from, from + quarter, wish.purpose)
	for row: int in range(entries.size()):
		_go_home(row)


func _watch(row: int, part: int) -> bool:
	var lead: int = row if _walker(row) else (entries[row].friend if _escort(row) else -1)
	if lead < 0:
		return false
	# Friends share the first watch only. Two nights never look the same.
	var first: bool = posmod(entries[lead].resident + day, 2) == 0
	return (part < 2) == first and (row == lead or part == 1)


func _watch_spot(row: int) -> PupilPlaces.Spot:
	var lead: int = row if _walker(row) else entries[row].friend
	var spot: PupilPlaces.Spot = places.walks[entries[lead].resident].evening(cold)
	return spot if row == lead or not spot else spot.beside(paths)


func _night_visit(
	row: int, spot: PupilPlaces.Spot, from: float, until: float, purpose: StringName
) -> void:
	var record: PupilDay = days[row]
	var previous: PupilDay.Visit = record.last()
	if record.visits.size() > record.night and previous.spot == spot:
		previous.until = until
		return
	if record.visits.size() > record.night:
		from += table.travel(previous.spot, spot)
	record.add(spot, minf(from, until - 6.0), until, purpose)


## The curfew bell sends everybody to the place where the night begins.
func _go_home(row: int) -> void:
	var record: PupilDay = days[row]
	if record.night >= record.visits.size():
		record.night = maxi(0, record.visits.size() - 1)
		return
	var first: PupilDay.Visit = record.visits[record.night]
	if record.night == 0:
		return
	var evening: PupilDay.Visit = record.visits[record.night - 1]
	evening.until = maxf(evening.until, evening.from + SHORTEST)
	# Somebody may still sit there. Then the evening lasts a little longer.
	var vacant: float = 0
	for span: Vector2 in _taken.get(first.spot, PackedVector2Array()):
		if span.x < School.DAY - 0.1:
			vacant = maxf(vacant, span.y + MARGIN + 1.0)
	vacant = minf(vacant, School.DAY)
	var walk: float = table.travel(evening.spot, first.spot)
	if evening.until + walk < vacant and _free_after(evening, vacant - walk):
		evening.until = vacant - walk
	if evening.until + walk < vacant:
		var lounge: PupilPlaces.Venue = places.lounge(entries[row].house)
		var rest: PupilDay.Visit = _pause_at(lounge, evening, first)
		if rest:
			record.visits.insert(record.night, rest)
			record.night += 1
			evening = rest
			walk = table.travel(evening.spot, first.spot)
	first.from = clampf(evening.until + walk, vacant, School.DAY)
	_reserve(first.spot, first.from, School.DAY)
