extends SchoolProbe

## A day beside the pupils: lessons, breaks, common rooms, secrets of the
## doors and the night. --part=<name> runs a single chapter.
## Cameras of the practical rooms, from the lectern to the pupils.
const MAGIC: Dictionary[int, Array] = {
	18: [Vector3(0.6, 3.3, -10.4), Vector3(0, 0.6, -3.4)],
	19: [Vector3(0.6, 3.3, -10.4), Vector3(0, 0.6, -3.4)],
	20: [Vector3(0.2, 3.1, -5.2), Vector3(0, 0.6, 1.4)],
	21: [Vector3(-1.4, 3.3, -10.6), Vector3(2.0, 0.6, -3.6)],
}


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if game.players.size() == 2:
		await _pair(player, pupil(1))
		return
	var chapters: Dictionary[String, Callable] = {
		"lesson": _lesson,
		"magic": _magic,
		"break": _recess,
		"entrance": _entrance,
		"homes": _homes,
		"clubs": _clubs,
		"story": _story,
		"night": _night,
	}
	for key: String in chapters:
		if _wanted(key):
			await chapters[key].call(player)
	_unique(player, "after the whole day")


func _wanted(part: String) -> bool:
	for flag: String in OS.get_cmdline_user_args():
		if flag.begins_with("--part="):
			return part in flag.trim_prefix("--part=").split(",")
	return true


## Every class has its own house at the desks and its professor at work.
func _lesson(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var school: Classmates = stage.pupils
	var table: PupilTimetable = school.life.table
	var begin: float = table.lessons[0].x
	for subject: int in range(4):
		var venue: PupilPlaces.Venue = game.session.paths.pupils.venues["class%d" % subject]
		_clock(begin + 14)
		var origin: Vector3 = venue.centre
		_stand(player, Vector2(origin.x + (1.6 if subject % 2 else -1.6), origin.z))
		_pass(8.2 + fposmod(begin + 14 - game.session.clock, 1))
		var room: Array[Pupil] = school.life.present(venue)
		_expect(room.size() >= 3, "pupils at lesson %d: %d" % [subject, room.size()])
		var houses: Dictionary[int, bool] = {}
		var visible: int = 0
		for person: Pupil in room:
			houses[person.entry.house] = true
			visible += int(stage.people[person.entry.index].visible)
		_expect(houses.size() == 1, "one house in class %d" % subject)
		_expect(visible == room.size(), "the class %d is not empty for the hero" % subject)
		var way: float = 1.0 if subject % 2 else -1.0
		var opposite: SchoolSector = stage.academy.sector("class%d" % (subject ^ 1))
		var lectern: Vector3 = origin + Vector3(way * 9.0, 2.9, 1.0)
		var wall: Vector3 = opposite.to_global(Vector3(0, 1.5, -12.1))
		_expect(opposite.visible, "open view through both doors from class %d" % subject)
		_expect(lectern.distance_to(wall) < stage.camera.far, "far wall from class %d" % subject)
		await _look(player, "lesson_%d" % subject, lectern, origin + Vector3(way * 3.4, 0.8, -0.4))
	var venue: PupilPlaces.Venue = game.session.paths.pupils.venues["class1"]
	var tutor: SchoolActor = stage.people[16]
	# Stand in the aisle and look at the class like the professor does.
	var board: Vector2 = SchoolPaths.flat(tutor.global_position)
	var middle: Vector2 = SchoolPaths.flat(venue.centre)
	var facing: Vector2 = board.direction_to(middle)
	var side: Vector2 = board + facing * 4.0
	_expect(stage.traveller.paths.can_step(side), "room in the aisle")
	stage.traveller.place(side, atan2(side.x - middle.x, side.y - middle.y))
	_pass(0.6)
	var class_view: Array[Vector3] = [
		Vector3(board.x, venue.centre.y + 3.0, board.y), venue.centre + Vector3(0, 0.4, 0)
	]
	_clock(begin + Classmates.BEAT + 4)
	_pass(1.4)
	_expect(tutor.gesture == "point" and tutor.speech >= 0, "the professor explains")
	_clock(begin + Classmates.BEAT + 10.2)
	_pass(3.1)
	var hands: int = 0
	for person: Pupil in school.life.present(venue):
		var actor: SchoolActor = stage.people[person.entry.index]
		if actor.gesture != "raise" or actor.resting <= 0.7:
			continue
		hands += 1
		var tip: StringName = &"arm_0_wrist"
		if actor.rig.find_bone(tip) < 0:
			tip = &"arm_0_hand"
		var hand: Vector3 = actor.to_local(actor.joint(tip))
		var head: Vector3 = actor.to_local(actor.joint(&"head"))
		_expect(hand.y >= head.y and hand.x < head.x - 0.34, "raised hand clear of the face")
		if hands == 1 and player.size.x < player.size.y:
			# A narrow frame down the centre aisle misses both rows of desks.
			class_view[1] = actor.global_position + Vector3.UP * 0.95
			class_view[0] = (
				actor.global_position
				+ Vector3.UP * 1.8
				- actor.global_basis.z.normalized() * 2.98
				- actor.global_basis.x.normalized() * 0.6
			)
	_expect(hands > 0, "somebody knows the answer")
	await _look(player, "lesson_hands", class_view[0], class_view[1])
	_pass(1.8)
	var voices: int = 0
	for person: Pupil in school.life.present(venue):
		voices += int(stage.people[person.entry.index].speech >= 0)
	_expect(voices == 1, "%d voice answers" % voices)
	_clock(begin + Classmates.BEAT * 2 - 3)
	_pass(1.6)
	var notes: int = 0
	for person: Pupil in school.life.present(venue):
		notes += int(stage.people[person.entry.index].gesture == "write")
	_expect(notes >= 3, "the class writes it down")
	await _look(player, "lesson_notes", class_view[0], class_view[1])
	player.command("schedule")
	var listed: String = School.info.houses[school.life.house_in(1)].name
	_expect(player.menu.visible, "the timetable knows about " + listed)
	await _capture("schedule")
	player.command("close")
	# The desks must not take the lesson away from the hero.
	var front: Vector2 = SchoolPaths.flat(stage.people[16].global_position) + Vector2(0, 1.9)
	stage.traveller.place(front, 0)
	_pass(0.5)
	_expect(stage.target == 16, "the professor is addressed before the class")
	player.press(&"use", true)
	_expect(player.menu.activity is LessonSheet, "join the lesson")
	player.command("close")
	_pass(0.4)
	# Somebody at a desk can be asked in a whisper.
	var desk: Pupil = school.life.present(venue)[0]
	var whispered: bool = await _speak(player, desk, "desk")
	_expect(whispered, "a neighbour in class")
	if whispered:
		_expect(player.menu.description in _lines(desk), "a line about the subject of the lesson")
		player.command("close")
		_pass(0.5)
		_expect(desk.resting() and desk.seat > 0.9, "the neighbour never leaves the chair")


## The second half of the day belongs to the new rooms upstairs and below.
func _magic(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var life: SchoolLife = stage.pupils.life
	for block: int in [2, 3]:
		var houses: Dictionary[int, int] = {}
		for room: int in MAGIC:
			# The hero follows the compass to a lesson that has already begun.
			_clock(life.table.lessons[block].x + 6)
			_expect(journey(player, "school/%d" % room, 90), "a way to the class %d" % room)
			var venue: PupilPlaces.Venue = life.paths.pupils.lesson(room)
			var origin: Transform3D = stage.academy.sector("class%d" % room).global_transform
			var lectern: Vector3 = MAGIC[room][0]
			var desks: Vector3 = MAGIC[room][1]
			lectern = origin * lectern
			desks = origin * desks
			_clock(life.table.lessons[block].x + Classmates.BEAT + 4)
			_pass(1.4)
			var label: String = "at lesson %d of class %d" % [block, room]
			var seated: Array[Pupil] = life.present(venue)
			_expect(seated.size() >= 3, "%d pupils %s" % [seated.size(), label])
			var visible: int = 0
			for person: Pupil in seated:
				houses[person.entry.house] = room
				visible += int(stage.people[person.entry.index].visible)
				_expect(person.entry.house == life.house_in(room), "one house " + label)
			_expect(
				visible == seated.size(), "%d of %d are seen %s" % [visible, seated.size(), label]
			)
			var tutor: SchoolActor = stage.people[PupilTimetable.tutor(room)]
			_expect(tutor.visible, "the professor is here " + label)
			_expect(
				(
					stage.name_of(PupilTimetable.tutor(room))
					== str(School.campus.places[room].teacher)
				),
				"the right professor " + label
			)
			_expect(life.house_in(room - 18) < 0, "the old class rests " + label)
			# The middle of the room is empty, and a portrait screen shows
			# nothing beside it. Look at an occupied desk instead.
			var front: Vector2 = SchoolPaths.flat(School.point(life.paths.stop(room)))
			var desk: Vector2 = front
			for person: Pupil in seated:
				if front.distance_to(person.at) > front.distance_to(desk):
					desk = person.at
			if player.size.x < player.size.y:
				desks = Vector3(desk.x, desks.y, desk.y)
			# From the door the hero does not interrupt the professor.
			var back: Vector2 = venue.doors[0]
			stage.traveller.place(back, atan2(back.x - venue.centre.x, back.y - venue.centre.z))
			_pass(1.2)
			_expect(
				tutor.gesture == "point" and tutor.speech >= 0, "the professor explains " + label
			)
			if block == 2:
				await _look(player, "magic_%d" % room, lectern, desks)
				await _look(
					player,
					"magic_%d_door" % room,
					desks + Vector3.UP * 2.6,
					tutor.global_position + Vector3.UP * 1.2
				)
			# From the lectern the hero sees the desks at work.
			stage.traveller.place(front, atan2(front.x - desk.x, front.y - desk.y))
			_clock(life.table.lessons[block].x + Classmates.BEAT + 19.4)
			_pass(1.6)
			# Only the pupils in front of the lens are animated in detail.
			var seen: int = 0
			var busy: int = 0
			for person: Pupil in seated:
				var actor: SchoolActor = stage.people[person.entry.index]
				if stage.camera.is_position_in_frustum(actor.position + Vector3.UP):
					seen += 1
					busy += int(actor.gesture in ["spell", "inspect"])
			_expect(seen >= 1 and busy == seen, "%d of %d practise %s" % [busy, seen, label])
			if block == 2:
				await _look(player, "magic_%d_trial" % room, lectern, desks)
				if await _speak(player, seated[0], "magic_%d" % room):
					_expect(
						player.menu.description in _lines(seated[0]),
						"a line about the subject " + label
					)
					player.command("pupil-plans")
					_expect(venue.where in player.menu.description, "names the lesson " + label)
					player.command("close")
					_pass(0.5)
				else:
					_expect(false, "a neighbour " + label)
		_expect(houses.size() == 4, "four houses in four rooms at lesson %d" % block)
		player.command("schedule")
		for room: int in MAGIC:
			var listed: String = "сейчас «%s»" % School.info.houses[life.house_in(room)].name
			_expect(listed in _entry(player, "school/%d" % room), "the timetable shows " + listed)
			_expect(
				"сейчас" not in _entry(player, "school/%d" % (room - 18)),
				"no lesson in the old class"
			)
		await _capture("schedule_magic_%d" % block)
		player.command("close")


func _entry(player: PlayerScreen, key: String) -> String:
	for entry: SchoolMenu.Option in player.menu.entries:
		if entry.key == key:
			return entry.note
	return ""


## After the bell the corridors fill, people walk through real doors.
func _recess(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var life: SchoolLife = stage.pupils.life
	_clock(life.table.lessons[0].y - 0.5)
	stage.traveller.place(Vector2(0, -66), 0)
	_pass(0.4)
	var before: Dictionary[int, Vector2] = {}
	for person: Pupil in life.pupils:
		before[person.row] = person.at
	_pass(11)
	var walking: int = 0
	var broken: int = 0
	for person: Pupil in life.pupils:
		walking += int(person.moving())
		broken += int(person.moving() and not life.paths.can_step(person.at, person.mask))
	_expect(walking >= 12, "the break moves %d pupils" % walking)
	_expect(broken == 0, "nobody walks through walls")
	await _capture("break")
	var met: Pupil
	for step: int in range(40):
		for guest: Classmates.Guest in stage.pupils.shown:
			var person: Pupil = guest.pupil
			if person.moving() and not person.secret and person.remaining() > 16:
				if _intercept(player, person):
					met = person
					break
		if met:
			break
		_pass(1.0)
	_expect(met != null, "meet somebody on the way")
	if not met:
		return
	_pass(0.5)
	_expect(met.speed < 0.5, "the walker stops to greet the hero")
	await _capture("greeting")
	if stage.pupils.has(stage.target):
		# Friends walk together. Either of them may be the closer one.
		met = stage.pupils.find(stage.target)
	if stage.target != met.entry.index:
		_pass(0.3)
	_expect(stage.target == met.entry.index, "the walker can be addressed")
	var left: float = met.remaining()
	player.press(&"use", true)
	_pass(0.9)
	_expect(stage.talking == met.entry.index, "talk on the way")
	var goal: String = met.current().spot.venue.whither
	player.command("pupil-plans")
	_expect(
		met.current().purpose == &"bed" or goal in player.menu.description, "tell the real errand"
	)
	await _capture("errand")
	_expect(absf(met.remaining() - left) < 0.3, "a talk pauses the walk")
	player.command("close")
	stage.traveller.place(stage.traveller.point, stage.traveller.yaw + PI)
	var target: PupilPlaces.Spot = met.goal
	_pass(ceilf(left / Pupil.SLOWEST) + 14)
	_expect(met.place == target and not met.moving(), "arrive where they said")


func _intercept(player: PlayerScreen, person: Pupil) -> bool:
	var paths: SchoolPaths = game.session.paths
	var ahead: Vector2 = person.at + Vector2(-sin(person.heading), -cos(person.heading)) * 2.0
	if not paths.can_step(ahead) or not paths.clear_segment(person.at, ahead):
		return false
	player.world.traveller.place(ahead, person.heading + PI)
	return true


## A classmate of another house disappears in the closed entrance.
func _entrance(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var life: SchoolLife = stage.pupils.life
	player.save.house = "wing"
	var shots: int = 0
	for person: Pupil in life.pupils:
		if person.entry.house == 0 or shots >= 2:
			continue
		var visit: int = _homecoming(person)
		if visit < 0:
			continue
		var portal: FacultyPortal = _portal(stage, School.HOUSES[person.entry.house])
		_clock(person.day.visits[visit - 1].until - 0.2)
		var front: Vector3 = portal.global_transform * Vector3(1.5, 0, 5.2)
		stage.traveller.place(SchoolPaths.flat(front), portal.global_rotation.y)
		for step: int in range(3600):
			_pass(1.0 / 60)
			if person.secret:
				break
		if not person.secret or not person.moving():
			continue
		shots += 1
		var actor: SchoolActor = stage.people[person.entry.index]
		_pass(0.12)
		await _capture("entrance_%d" % shots)
		_expect(not actor.visible, "the closed gate hides " + person.entry.title)
		_expect(
			stage.traveller.secret_mask & portal.access() == 0 and not stage.lodging.gate,
			"the secret of the other house is kept"
		)
		_expect(
			game.session.paths.route(stage.traveller.point, person.goal.access, 0).is_empty(),
			"the hero cannot follow inside"
		)
	_expect(shots > 0, "somebody went home through the secret door")


func _homecoming(person: Pupil) -> int:
	for row: int in range(1, person.day.night):
		var visit: PupilDay.Visit = person.day.visits[row]
		var before: PupilDay.Visit = person.day.visits[row - 1]
		if not visit.spot.high() and visit.spot.venue.private() and not before.spot.venue.private():
			if before.until < 500:
				return row
	return -1


func _portal(stage: Stage, house: String) -> FacultyPortal:
	for portal: FacultyPortal in stage.lodging.portals:
		if portal.house == house:
			return portal
	return null


func _enter(player: PlayerScreen, house: String) -> FacultyPortal:
	var stage: Stage = player.world
	player.save.house = house
	var portal: FacultyPortal = _portal(stage, house)
	stage.lodging._open(portal)
	stage.lodging.amount = 1
	stage.traveller.secret_mask |= portal.access()
	var origin: Transform3D = portal.global_transform
	var at: Vector3 = origin * Vector3(0, 0, -1.4)
	stage.traveller.place(SchoolPaths.flat(at), origin.basis.get_euler().y)
	_pass(2)
	return portal


## The four common rooms are alive by day and at night.
func _homes(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	for house: int in range(4):
		var id: String = School.HOUSES[house]
		for hour: float in [340.0, 620.0]:
			_clock(minf(hour, School.DAY))
			var portal: FacultyPortal = _enter(player, id)
			_pass(3)
			var origin: Transform3D = portal.global_transform
			var side: float = -1.0 if id in ["grove", "tide"] else 1.0
			var inside: Array[Classmates.Guest] = []
			for guest: Classmates.Guest in stage.pupils.shown:
				if guest.pupil.secret:
					inside.append(guest)
			_expect(inside.size() >= 2, "%s has %d pupils at %d" % [id, inside.size(), hour])
			for guest: Classmates.Guest in inside:
				if guest.pupil.entry.house != house:
					_expect(false, "a stranger in " + id)
			var label: String = "%s_%s" % [id, "night" if hour > 600 else "day"]
			await _capture("home_" + label)
			await _look(
				player,
				"lounge_" + label,
				origin * Vector3(1.6 * side, 3.4, -0.9),
				origin * Vector3(-0.6 * side, 0.5, -7.4)
			)
			if hour > 600:
				await _look(
					player,
					"dorm_" + label,
					origin * Vector3(0.0, 2.9, -11.4),
					origin * Vector3(0.0, 0.3, -14.6)
				)
			elif house in [0, 2]:
				var heard: bool = false
				for guest: Classmates.Guest in inside:
					if guest.pupil.resting() and not guest.pupil.place.high():
						if await _speak(player, guest.pupil, "home_" + id):
							player.command("close")
							_pass(0.5)
							heard = true
							break
				_expect(heard, "a talk by the fire in " + id)
			stage.lodging.reset()
			stage.traveller.home()
			_pass(0.4)


## Workshops, reading tables and benches in the main break.
func _clubs(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var life: SchoolLife = stage.pupils.life
	_clock(226)
	_pass(12)
	var used: Dictionary[String, int] = {}
	var tasks: Dictionary[String, bool] = {}
	for person: Pupil in life.pupils:
		if person.resting() and person.place.venue and not person.place.venue.private():
			used[person.place.venue.key] = used.get(person.place.venue.key, 0) + 1
			tasks[person.place.task] = true
	print("VENUES ", used)
	_expect(used.size() >= 4, "free time in different places")
	_expect(tasks.size() >= 3, "different occupations")
	var shown: int = 0
	for key: String in used:
		if shown >= 4 or key.begins_with("class"):
			continue
		var venue: PupilPlaces.Venue = game.session.paths.pupils.venues.get(key)
		if not venue:
			continue
		# Somebody may have left while the hero was talking elsewhere.
		var company: Array[Pupil] = life.present(venue)
		if company.is_empty():
			continue
		var person: Pupil = company[0]
		if await _speak(player, person, "club_" + key):
			shown += 1
			_expect(not player.menu.description.is_empty(), "a remark in " + key)
			player.command("pupil-plans")
			_expect(venue.where in player.menu.description, "says where we are: " + key)
			if player.menu.has_action("pupil-news"):
				player.command("pupil-news")
				_expect(
					player.menu.description == person.entry.line, "a story of " + person.entry.title
				)
			_expect(player.menu.has_action("ask"), "ask about the story")
			player.command("ask")
			_expect(not player.menu.has_action("ask"), "the story is over")
			player.command("close")
			_pass(0.4)
	_expect(shown >= 3, "talk in different rooms")


## A pupil who waits for the hero leaves the timetable.
func _story(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	player.save.change_day(21)
	stage.sync_season()
	_clock(30)
	_pass(0.5)
	_expect(stage.friends.meeting(10) != null, "Emma waits by the lake")
	var emma: SchoolActor = stage.people[10]
	var spot: Vector2 = SchoolPaths.flat(stage.friends.seat.global_position)
	stage.traveller.place(spot + Vector2(0, 2.4), 0)
	_pass(1)
	_expect(
		SchoolPaths.flat(emma.global_position).distance_to(spot) < 0.1 and emma.seated == 1,
		"Emma is only at the appointment"
	)
	_unique(player, "day 21")
	await _capture("story")
	player.save.change_day(24)
	stage.sync_season()
	_clock(4)
	_pass(0.5)
	var skaters: int = 0
	for step: int in range(120):
		_pass(0.5)
		skaters = 0
		for person: Pupil in stage.pupils.life.pupils:
			skaters += int(person.skating and person.entry.index == 10)
		if skaters:
			break
	_expect(skaters == 1, "Emma skates in winter")
	_expect(stage.friends.meeting(10) == null or player.save.reunited, "back to the errands")
	player.save.change_day(1)
	stage.sync_season()


func _night(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	player.save.house = "wing"
	_clock(School.DAY)
	_pass(1)
	var life: SchoolLife = stage.pupils.life
	var outside: Array[Pupil] = []
	var asleep: int = 0
	for person: Pupil in life.pupils:
		if not person.place.venue.private():
			outside.append(person)
		elif person.current().purpose == &"bed":
			asleep += 1
	_expect(outside.size() >= 3 and outside.size() <= 16, "evening watch: %d" % outside.size())
	_expect(asleep >= 16, "%d pupils are in their rooms" % asleep)
	if outside and await _speak(player, outside[0], "watch"):
		player.command("close")
		_pass(0.4)
	# The clock stands at midnight, the night still goes on.
	var places: Dictionary[int, PupilPlaces.Spot] = {}
	for person: Pupil in life.pupils:
		places[person.row] = person.place
	_pass(life.table.night_cycle / 4.0 + 30, 1.0 / 20)
	var changed: int = 0
	for person: Pupil in life.pupils:
		changed += int(person.place != places[person.row])
	_expect(changed >= 12, "%d pupils changed places in the night" % changed)
	for person: Pupil in life.pupils:
		_expect(person.missed == 0, "routes of " + person.entry.title)


## Two screens look at one school while their calendars agree.
func _pair(first: PlayerScreen, second: PlayerScreen) -> void:
	_clock(158)
	first.world.traveller.place(Vector2(-1.2, -60), 0)
	second.world.traveller.place(Vector2(1.2, -72), PI)
	_pass(9)
	var left: Classmates = first.world.pupils
	var right: Classmates = second.world.pupils
	_expect(left.life == right.life, "one school for two screens")
	var apart: float = 0
	var shared: int = 0
	for row: int in range(left.guests.size()):
		var here: Classmates.Guest = left.guests[row]
		var there: Classmates.Guest = right.guests[row]
		if here.actor.visible and there.actor.visible and here.gap > 4 and there.gap > 4:
			shared += 1
			apart = maxf(apart, here.actor.position.distance_to(there.actor.position))
	_expect(shared >= 3 and apart < 0.2, "%d pupils at the same places: %.2f" % [shared, apart])
	await _capture("pair_break")
	var clock: float = left.life.time
	_pass(5)
	_expect(absf(left.life.time - clock - 5) < 0.1, "two screens do not double the time")
	var met: Pupil
	for guest: Classmates.Guest in left.shown:
		if guest.pupil.moving() and guest.pupil.remaining() > 14 and _intercept(first, guest.pupil):
			met = guest.pupil
			break
	_expect(met != null, "the first player meets a pupil")
	if met:
		_pass(0.8)
		first.press(&"use", true)
		_pass(1)
		if first.world.pupils.has(first.world.talking):
			met = left.find(first.world.talking)
		var at: Vector2 = met.at
		_expect(first.world.talking == met.entry.index, "a talk on one screen")
		_expect(not second.menu.visible, "the other screen is free")
		_pass(2)
		_expect(met.at.distance_to(at) < 0.05, "both see the pupil waiting")
		await _capture("pair_talk")
		first.command("close")
	second.save.change_day(second.save.day + 1)
	second.world.sync_season()
	_pass(1)
	_expect(left.life != right.life and right.life.day == second.save.day, "own calendar day")
	_unique(first, "first screen")
	_unique(second, "second screen")


func _unique(player: PlayerScreen, label: String) -> void:
	var titles: Dictionary[String, int] = {}
	var stage: Stage = player.world
	for index: int in stage.pupils.indices():
		var title: String = stage.name_of(index)
		titles[title] = titles.get(title, 0) + 1
	var twins: int = 0
	for title: String in titles:
		twins += titles[title] - 1
	var taken: Dictionary[PupilPlaces.Spot, bool] = {}
	for person: Pupil in stage.pupils.life.pupils:
		if person.resting():
			twins += int(taken.has(person.place))
			taken[person.place] = true
	_expect(twins == 0, "every pupil is in one place, " + label)


func _lines(person: Pupil) -> PackedStringArray:
	var result: PackedStringArray = person.current().spot.venue.lines.duplicate()
	result.append(person.entry.line)
	result.append(person.current().spot.line)
	return result


## Walks up to a resting pupil and starts the conversation with the button.
func _speak(player: PlayerScreen, person: Pupil, label: String) -> bool:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var mask: int = walker.secret_mask
	for ring: float in [1.3, 1.7, 2.1, 2.5]:
		for i: int in range(16):
			var angle: float = person.heading + i * TAU / 16
			var at: Vector2 = person.at + Vector2(-sin(angle), -cos(angle)) * ring
			if not walker.paths.can_step(at, mask):
				continue
			if absf(walker.paths.height(at, mask) - person.place.level) > 0.5:
				continue
			walker.place(at, angle + PI)
			_pass(0.3)
			if stage.target != person.entry.index:
				continue
			var name: String = person.entry.title
			_expect(name in player.hint(), "prompt for " + name)
			player.press(&"use", true)
			_pass(1.1)
			_expect(stage.talking == person.entry.index, "talk to " + name)
			await _capture("talk_" + label)
			return stage.talking == person.entry.index
	return false


func _look(player: PlayerScreen, id: String, from: Vector3, to: Vector3) -> void:
	var camera: Camera3D = player.world.camera
	var before: Transform3D = camera.global_transform
	var angle: float = camera.fov
	camera.look_at_from_position(from, to)
	camera.fov = 66
	player.world.traveller.hero.hide()
	player.world.traveller.pet.hide()
	player.ui.hide()
	await _capture(id)
	player.ui.show()
	player.world.traveller.hero.show()
	player.world.traveller.pet.show()
	camera.global_transform = before
	camera.fov = angle


func _stand(player: PlayerScreen, at: Vector2) -> void:
	player.world.traveller.place(at, 0)
	_pass(0.6)


func _clock(clock: float) -> void:
	game.session.clock = clock
	_pass(0.3)


func _pass(seconds: float, step: float = 1.0 / 60) -> void:
	for i: int in range(ceili(seconds / step - 0.001)):
		for player: PlayerScreen in game.players:
			player.tick(step)
		game.session.tick(step)
