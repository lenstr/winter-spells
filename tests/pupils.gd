extends SceneTree

## The register, the authored places, the plans of several dates and a whole
## day on foot. Nothing here needs a screen.
const DATES: Array[int] = [1, 2, 21, 25, 47, 74]
## Whole days on foot. On the second one the far tower and the cellar change houses.
const WALKED: Array[int] = [1, 6]
const ROOMS: Array[int] = [0, 1, 2, 3, 18, 19, 20, 21]
const MASTER_ROOMS: Array[String] = ["lounge", "girls", "boys"]

var paths: SchoolPaths
var places: PupilPlaces
var entries: Array[PupilRoster.Entry]
var table: PupilTimetable
var failures: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	paths = SchoolPaths.new()
	paths.prepare()
	places = paths.pupils
	entries = PupilRoster.read()
	table = PupilTimetable.current()
	_register()
	_places()
	var began: int = Time.get_ticks_msec()
	for date: int in DATES:
		_plan(date)
	print("Plans ", Time.get_ticks_msec() - began, " ms")
	for date: int in WALKED:
		_day(date)
	_clock_jumps()
	_two_screens()
	_manners()
	var count: int = _count()
	_release_places()
	print("Pupils ", entries.size(), ", spots ", count, ", failures ", failures)
	quit(1 if failures else 0)


## The editor can index new copies of the same scenes many times.
func _release_places() -> void:
	var map: WeakRef = weakref(paths)
	var index: WeakRef = weakref(places)
	var stairs: WeakRef = weakref(paths.galleries)
	var engine: WeakRef = weakref(paths.layout.machine)
	var wheel: WeakRef = weakref(paths.layout.machine.wheels[0])
	var venue: WeakRef = weakref(places.lesson(0))
	var seat: WeakRef = weakref(places.lesson(0).spots[0])
	paths = null
	places = null
	_check(map.get_ref() == null, "previous school paths released")
	_check(stairs.get_ref() == null, "previous gallery routes released")
	_check(engine.get_ref() == null, "previous stair engine released")
	_check(wheel.get_ref() == null, "previous mechanism released")
	_check(index.get_ref() == null, "previous venue index released")
	_check(venue.get_ref() == null, "previous classroom released")
	_check(seat.get_ref() == null, "previous seat released")


func _check(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		print("FAIL ", label)


func _count() -> int:
	var total: int = 0
	for key: String in places.venues:
		total += places.venues[key].spots.size()
	return total


func _register() -> void:
	var titles: Dictionary[String, bool] = {}
	var rows: Dictionary[int, bool] = {}
	var houses: Array[int] = [0, 0, 0, 0]
	for row: int in range(entries.size()):
		var entry: PupilRoster.Entry = entries[row]
		_check(not titles.has(entry.title), "second " + entry.title)
		_check(not rows.has(entry.index), "one row for two pupils: " + entry.title)
		titles[entry.title] = true
		rows[entry.index] = true
		houses[entry.house] += 1
		if entry.resident < 0:
			_check(entry.index >= School.inhabitants.size(), "a borrowed row " + entry.title)
			_check(entry.question != "" and entry.reply != "", "nothing to ask " + entry.title)
		if entry.friend >= 0:
			_check(entries[entry.friend].house == entry.house, "friends of " + entry.title)
	for house: int in range(4):
		_check(houses[house] == 12, "a full house " + School.HOUSES[house])
	for id: int in places.walks:
		_check(rows.has(id), "a walk without a pupil %d" % id)


func _places() -> void:
	for key: String in places.venues:
		var venue: PupilPlaces.Venue = places.venues[key]
		_check(not venue.spots.is_empty(), "an empty place " + key)
		_check(venue.where != "" and venue.whither != "", "words for " + key)
		if venue.kind == PupilVenue.Kind.LESSON:
			_check(venue.spots.size() >= 6, "seats for the whole class " + key)
		for door: Vector2 in venue.doors:
			_check(paths.can_step(door), "a closed door of %s %s" % [key, door])
		for point: Vector2 in venue.approach:
			_check(paths.can_step(point), "a blocked approach to %s %s" % [key, point])
		var storeys: Dictionary[String, int] = {}
		for spot: PupilPlaces.Spot in venue.spots:
			var mask: int = 0
			if venue.private():
				mask = 4 << venue.house
				if spot.high():
					mask |= SchoolPaths.UPSTAIRS
				_check(not paths.can_step(spot.access), "no secret about %s" % key)
			storeys[spot.storey] = storeys.get(spot.storey, 0) + 1
			_check(paths.can_step(spot.access, mask), "blocked %s %s" % [key, spot.access])
		if venue.private():
			for storey: String in MASTER_ROOMS:
				var beds: int = storeys.get(storey, 0)
				_check(beds >= 3, "%s of %s" % [storey, key])


func _plan(date: int) -> void:
	var days: Array[PupilDay] = PupilPlanner.new(entries, paths, table, date).plan()
	var again: Array[PupilDay] = PupilPlanner.new(entries, paths, table, date).plan()
	var spans: Dictionary[PupilPlaces.Spot, Array] = {}
	var lessons: Array[int] = [0, 0, 0, 0]
	var rooms: Dictionary[String, bool] = {}
	for row: int in range(entries.size()):
		var entry: PupilRoster.Entry = entries[row]
		var day: PupilDay = days[row]
		var name: String = "%s, day %d" % [entry.title, date]
		_check(day.visits.size() == again[row].visits.size(), "another plan for " + name)
		_check(day.visits.size() >= 5, "a dull day of " + name)
		_check(day.visits[0].from <= 0, "nowhere in the morning " + name)
		var before: PupilDay.Visit
		for i: int in range(day.visits.size()):
			var visit: PupilDay.Visit = day.visits[i]
			var venue: PupilPlaces.Venue = visit.spot.venue
			_check(visit.spot.at == again[row].visits[i].spot.at, "the plan changed for " + name)
			_check(visit.until > visit.from, "no time at all for " + name)
			if before:
				_check(visit.from >= before.until - 0.01, "two places at once " + name)
			before = visit
			if venue.private():
				_check(venue.house == entry.house, "a stranger in the lounge " + name)
				if visit.spot.storey != "lounge":
					var side: String = "boys" if entry.hero == 1 else "girls"
					_check(visit.spot.storey == side, "the wrong bedroom " + name)
			else:
				rooms[venue.key] = true
			if visit.purpose == &"lesson":
				var lesson: int = table.lesson((visit.from + visit.until) * 0.5)
				_check(lesson >= 0, "a lesson in the break " + name)
				if lesson >= 0:
					lessons[lesson] += 1
					_check(visit.from <= table.lessons[lesson].x, "late for the bell " + name)
			if visit.from < School.DAY - 0.1:
				if not spans.has(visit.spot):
					spans[visit.spot] = []
				spans[visit.spot].append(visit)
	for spot: PupilPlaces.Spot in spans:
		var used: Array = spans[spot]
		used.sort_custom(
			func(a: PupilDay.Visit, b: PupilDay.Visit) -> bool: return a.from < b.from
		)
		for i: int in range(1, used.size()):
			var earlier: PupilDay.Visit = used[i - 1]
			var later: PupilDay.Visit = used[i]
			_check(
				later.from >= earlier.until - 0.1,
				"two on one chair, day %d, %s %s" % [date, spot.venue.key, spot.at]
			)
	for block: int in range(4):
		_check(lessons[block] >= 14, "%d pupils in block %d, day %d" % [lessons[block], block, date])
	_check(rooms.size() >= 12, "only %d places, day %d" % [rooms.size(), date])


## Everybody walks the whole day. The clock of the lesson does not wait.
func _day(date: int) -> void:
	var life: SchoolLife = SchoolLife.new(entries, paths, table, date, 0)
	var step: float = 0.1
	var clock: float = 0
	var before: PackedVector2Array = []
	for pupil: Pupil in life.pupils:
		before.append(pupil.at)
	var blocked: int = 0
	var jumps: int = 0
	var most: int = 0
	var empty: int = 0
	var checked: Array[bool] = [false, false, false, false]
	var slowest: int = 0
	while life.time < School.DAY + table.night_cycle:
		clock = minf(School.DAY, clock + step)
		var began: int = Time.get_ticks_usec()
		life.advance(0, step, clock, Vector3.INF)
		slowest = maxi(slowest, Time.get_ticks_usec() - began)
		var walking: int = 0
		var home: Array[int] = [0, 0, 0, 0]
		for row: int in range(life.pupils.size()):
			var pupil: Pupil = life.pupils[row]
			jumps += int(pupil.at.distance_to(before[row]) > 0.4)
			before[row] = pupil.at
			home[pupil.entry.house] += int(pupil.secret)
			if pupil.moving():
				walking += 1
				blocked += int(not _open(pupil))
		most = maxi(most, walking)
		for house: int in range(4):
			empty += int(home[house] == 0)
		var lesson: int = table.lesson(clock - 12)
		if lesson >= 0 and not checked[lesson]:
			checked[lesson] = true
			_attendance(life, lesson)
	var missed: int = 0
	for pupil: Pupil in life.pupils:
		missed += pupil.missed
		_check(pupil.travelled > 60, "%s walked %d m" % [pupil.entry.title, pupil.travelled])
	_check(missed == 0, "%d walks without a route" % missed)
	_check(life.book.failures.is_empty(), "no way: " + ", ".join(life.book.failures.slice(0, 4)))
	_check(blocked == 0, "%d steps through a wall" % blocked)
	_check(jumps == 0, "%d jumps" % jumps)
	_check(empty == 0, "a dark common room for %d steps" % empty)
	print("Day ", date, ": ", life.book.searches, " routes, at most ", most, " on the way")
	print("Slowest step ", slowest / 1000, " ms")


## A lane may graze a corner between two samples by a few centimetres.
func _open(pupil: Pupil) -> bool:
	if paths.can_step(pupil.at, pupil.mask):
		return true
	for i: int in range(8):
		if paths.can_step(pupil.at + Vector2.from_angle(i * TAU / 8) * 0.12, pupil.mask):
			return true
	return false


## Every house has a room of its own. The other rooms rest until their turn.
func _attendance(life: SchoolLife, lesson: int) -> void:
	var held: PackedInt32Array = table.rooms[lesson]
	var busy: Dictionary[int, bool] = {}
	for room: int in ROOMS:
		var seated: int = 0
		var houses: Dictionary[int, bool] = {}
		for pupil: Pupil in life.present(places.lesson(room)):
			seated += int(pupil.current().purpose == &"lesson")
			houses[pupil.entry.house] = true
		var label: String = "at lesson %d of class %d" % [lesson, room]
		if room not in held:
			_check(houses.is_empty() and life.house_in(room) < 0, "nobody " + label)
			continue
		_check(seated >= 3, "%d pupils %s" % [seated, label])
		_check(houses.size() == 1, "one house " + label)
		if houses.size() == 1:
			var house: int = houses.keys()[0]
			_check(life.house_in(room) == house, "the timetable names the house " + label)
			_check(not busy.has(house), "a house in two rooms " + label)
			busy[house] = true


## Sleeping and the test clock move the hands. Nobody keeps an old errand.
func _clock_jumps() -> void:
	var life: SchoolLife = SchoolLife.new(entries, paths, table, 2, 0)
	for hour: float in [300.0, 100.0, 599.0, 20.0, 460.0]:
		life.advance(0, 0.1, hour, Vector3(0, 0, -66))
		var taken: Dictionary[PupilPlaces.Spot, bool] = {}
		var walking: int = 0
		for pupil: Pupil in life.pupils:
			var visit: PupilDay.Visit = pupil.current()
			if pupil.moving():
				walking += 1
				_check(pupil.remaining() > 0.2, "a walk to nowhere")
				_check(pupil.goal == visit.spot, "%s at %d" % [pupil.entry.title, hour])
				continue
			_check(
				visit.from <= hour + 0.2 and pupil.place == visit.spot,
				"%s at %d" % [pupil.entry.title, hour]
			)
			_check(not taken.has(pupil.place), "a double seat at %d" % hour)
			taken[pupil.place] = true
		if hour == 460.0:
			_check(walking >= 5, "only %d pupils in the corridors" % walking)
	# People in front of the hero get up and walk to the new errand.
	var first: Pupil
	for pupil: Pupil in life.pupils:
		if pupil.resting() and pupil.current().until < 590 and pupil.visit + 1 < pupil.day.night:
			first = pupil
			break
	var eye: Vector3 = Vector3(first.at.x, 0, first.at.y)
	var seen: Vector2 = first.at
	life.advance(0, 0.1, minf(599, first.current().until + 9), eye)
	_check(first.at.distance_to(seen) < 1.7, "vanished in front of the hero")


func _two_screens() -> void:
	var life: SchoolLife = SchoolLife.new(entries, paths, table, 3, 150)
	var alone: SchoolLife = SchoolLife.new(entries, paths, table, 3, 150)
	var clock: float = 150
	for i: int in range(500):
		clock += 0.05
		alone.advance(0, 0.05, clock, Vector3.INF)
		life.advance(0, 0.05, clock, Vector3.INF)
		life.advance(1, 0.05, clock, Vector3.INF)
	_check(absf(life.time - alone.time) < 0.01, "a second screen doubles the time")
	var apart: float = 0
	for row: int in range(life.pupils.size()):
		apart = maxf(apart, life.pupils[row].at.distance_to(alone.pupils[row].at))
	_check(apart < 0.4, "another school with two screens: %.2f" % apart)
	# One screen stops in a menu and comes back.
	for i: int in range(80):
		clock += 0.05
		life.advance(0, 0.05, clock, Vector3.INF)
	life.advance(1, 0.05, clock, Vector3.INF)
	_check(absf(life.time - alone.time - 4.0) < 0.12, "a paused screen catches up at once")


## Two people face to face step aside, a third one waits behind.
func _manners() -> void:
	var life: SchoolLife = SchoolLife.new(entries, paths, table, 3, 150)
	var here: Vector2 = Vector2(0, -60)
	_check(paths.clear_segment(here, here + Vector2(0, -6)), "an open corridor")
	var eye: Vector3 = Vector3(here.x, 0, here.y)
	for pupil: Pupil in life.pupils:
		pupil.at += Vector2(0, 400)
	var cast: Array[Pupil] = [life.pupils[0], life.pupils[1], life.pupils[2]]
	for i: int in range(3):
		cast[i].state = Pupil.State.WALK
		cast[i].seat = 0
		cast[i].mask = 0
	cast[0].at = here
	cast[0].heading = 0
	cast[1].at = here + Vector2(0.05, -1.4)
	cast[1].heading = PI
	cast[2].at = here + Vector2(0, 0.8)
	cast[2].heading = 0
	life._eyes[0] = eye
	life._keep_distance()
	_check(cast[0].aside.x * cast[1].aside.x < 0, "both step the same way")
	_check(absf(cast[0].aside.x - cast[1].aside.x) > 0.6, "too narrow to pass")
	_check(cast[2].spacing < 0.95, "treads on the heels")
