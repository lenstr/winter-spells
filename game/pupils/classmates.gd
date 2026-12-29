class_name Classmates
extends RefCounted

## Shows the shared school life through one camera. People, routes and hours
## belong to SchoolLife. Poses, greetings and doors belong to this screen.
const RANGE: float = 62.0
const PHONE_RANGE: float = 27.0
const CROWD: int = 28
const PHONE_CROWD: int = 11
const LOOK: float = 3.2
const TURN: float = 4.4
const BEAT: float = 28.0
const BADGES: int = 3

var stage: Stage
var life: SchoolLife
var guests: Array[Guest] = []
var shown: Array[Guest] = []
## A remark that can be overheard: a person, the text and its opacity.
var speaker: int = -1
var remark: String = ""
var remark_weight: float = 0
var remark_at: Vector3 = Vector3.ZERO
var talk: PupilTalk
var _rows: Dictionary[int, Guest] = {}
var _rooms: Dictionary[String, SchoolSector] = {}
var _circles: Dictionary[String, Array] = {}
var _doors: Array[SchoolDoor] = []
var _door_at: Array[Vector2] = []
var _refresh: float = 0
var _door_refresh: float = 0
var _hour: float = -1
## Uniforms fitted during this step. The first one of a kind uploads a mesh.
var _fitted: int = 0


class Guest:
	var pupil: Pupil
	var actor: SchoolActor
	var feet: Footwork
	var book: Node3D
	var gap: float = INF
	var allowed: bool = false
	var secret: bool = false
	var fresh: bool = true
	var elapsed: float = 0
	var salute: float = 30
	var greeting: float = 0
	var attention: float = 0
	var offset: Vector2 = Vector2.ZERO
	var side: Vector2 = Vector2.ZERO
	var charm: int = -1
	var height: float = 0
	var measured: Vector2 = Vector2.INF
	var before: Vector2 = Vector2.INF
	## Everybody of the same circle, looked up in the crowd.
	var circle: String = ""


func _init(world: Stage) -> void:
	stage = world
	talk = PupilTalk.new(world)
	life = world.context.school_life(world.save.day)
	ArtPack.get_pack("hero_school")
	for pupil: Pupil in life.pupils:
		var guest: Guest = Guest.new()
		var index: int = pupil.entry.index
		guest.pupil = pupil
		if index < stage.people.size():
			guest.actor = stage.people[index]
		else:
			guest.actor = SchoolActor.new()
			guest.actor.name = pupil.entry.title
			guest.actor.hide()
			stage.people.append(guest.actor)
			stage.add_child(guest.actor)
		guests.append(guest)
		_rows[index] = guest
	for campus: Campus in world.zones:
		for sector: SchoolSector in campus.sectors:
			for child: Node in sector.get_children():
				if child is PupilVenue:
					_rooms[(child as PupilVenue).key] = sector
	for door: SchoolDoor in world.traveller.doors:
		_doors.append(door)
		_door_at.append(SchoolPaths.flat(door.global_position))


func has(index: int) -> bool:
	return _rows.has(index)


func indices() -> Array[int]:
	return _rows.keys()


func find(index: int) -> Pupil:
	return _rows[index].pupil if _rows.has(index) else null


func title(index: int) -> String:
	return _rows[index].pupil.entry.title


## Uniforms follow the season of this player.
func dress() -> void:
	for guest: Guest in guests:
		guest.fresh = true


func _join(date: int) -> void:
	life = stage.context.school_life(date)
	for row: int in range(guests.size()):
		guests[row].pupil = life.pupils[row]
		guests[row].fresh = true
		guests[row].secret = life.pupils[row].secret
	_circles.clear()
	_refresh = 0
	_hour = -1


func advance(delta: float, free: bool) -> void:
	if life.day != stage.save.day or stage.context.school_life(life.day) != life:
		_join(stage.save.day)
	var hero: Vector3 = stage.traveller.hero.position
	if stage.talking >= 0 and has(stage.talking):
		find(stage.talking).pause = 0.3
	life.advance(stage.save.player, delta, stage.context.clock, hero)
	_ring()
	_refresh -= delta
	if _refresh <= 0:
		_refresh = 0.2
		_select(SchoolPaths.flat(hero))
		_gather()
		_overhear(hero)
	remark_weight = move_toward(remark_weight, 1.0 if speaker >= 0 else 0.0, delta * 4)
	if speaker >= 0:
		remark_at = _head(_rows[speaker]) + Vector3.UP * 0.52
	_open_doors(delta)
	shown.clear()
	_fitted = 0
	for guest: Guest in guests:
		_show(guest, delta, hero, free)


## A small bell calls to lessons. The great clock is still silent.
func _ring() -> void:
	var now: float = life.clock
	if _hour >= 0 and now > _hour and now < _hour + 1.0:
		var lesson: int = life.table.bell(_hour, now)
		var end: bool = false
		for hours: Vector2 in life.table.lessons:
			end = end or (_hour < hours.y and now >= hours.y)
		if (lesson >= 0 or end) and _in_school():
			stage.sound.play("star", 0.3, 0.84 if end else 1.12)
	_hour = now


func _in_school() -> bool:
	return (
		stage.rail.place == RailJourney.Place.GROUNDS
		and not stage.traveller.paths.zone(stage.traveller.point, stage.traveller.secret_mask).is_empty()
	)


func _inside(house: int) -> bool:
	var home: HouseLife = stage.lodging
	return home.suite and home.gate and home.gate.house == School.HOUSES[house] and home.amount > 0.05


func _visible(pupil: Pupil) -> bool:
	if pupil.secret:
		return _inside(pupil.entry.house)
	if pupil.moving() or not pupil.place or not pupil.place.venue:
		return true
	var room: SchoolSector = _rooms.get(pupil.place.venue.key)
	return not room or room.visible


func _select(hero: Vector2) -> void:
	var limit: float = PHONE_RANGE if PhoneGraphics.enabled else RANGE
	var near: Array[Guest] = []
	for guest: Guest in guests:
		guest.gap = hero.distance_to(guest.pupil.at)
		guest.allowed = guest.gap < limit and _visible(guest.pupil)
		if guest.allowed:
			near.append(guest)
	var most: int = PHONE_CROWD if PhoneGraphics.enabled else CROWD
	if near.size() <= most:
		return
	near.sort_custom(func(a: Guest, b: Guest) -> bool: return a.gap < b.gap)
	for i: int in range(most, near.size()):
		near[i].allowed = false


func _gather() -> void:
	_circles.clear()
	for guest: Guest in guests:
		guest.circle = ""
		var place: PupilPlaces.Spot = guest.pupil.place
		if not guest.allowed or not guest.pupil.resting() or not place.venue:
			continue
		if place.circle == 0 and not place.venue.key.begins_with("walk"):
			continue
		var key: String = "%s/%s/%d" % [place.venue.key, place.storey, place.circle]
		if not _circles.has(key):
			var members: Array[Guest] = []
			_circles[key] = members
		_circles[key].append(guest)
		guest.circle = key


func _group(guest: Guest) -> Array[Guest]:
	if _circles.has(guest.circle):
		return _circles[guest.circle]
	return []


## Which member of a circle is speaking now. -1 is a friendly silence.
func _turn(group: Array[Guest]) -> int:
	if group.size() < 2:
		return -1
	var step: int = floori((life.time + group[0].pupil.row * 1.7) / TURN)
	return posmod(step, 3) if posmod(step, 3) < 2 else -1


func _overhear(hero: Vector3) -> void:
	speaker = -1
	if stage.in_dialogue() or not _circles or stage.flight.active:
		return
	var best: float = 6.4
	for key: String in _circles:
		var group: Array[Guest] = _circles[key]
		var turn: int = _turn(group)
		if turn < 0:
			continue
		var guest: Guest = group[turn]
		var venue: PupilPlaces.Venue = guest.pupil.place.venue
		if venue.chatter.is_empty() or _lesson(guest.pupil) >= 0:
			continue
		var gap: float = guest.actor.position.distance_to(hero)
		if gap >= best or not guest.actor.visible:
			continue
		best = gap
		var talk: int = floori((life.time + group[0].pupil.row * 1.7) / TURN / 3.0)
		var pair: PackedStringArray = venue.chatter[posmod(talk, venue.chatter.size())].split("|")
		if turn < pair.size():
			if remark != pair[turn]:
				remark_weight = 0
			speaker = guest.pupil.entry.index
			remark = pair[turn]


## A portrait stays free of passers-by and of the neighbours in class.
func clear_lens(face: Vector3, eye: Vector3) -> void:
	var view: Vector3 = face - eye
	for guest: Guest in shown:
		if guest.pupil.entry.index == stage.talking or guest.gap > 7:
			continue
		var head: Vector3 = _head(guest) - eye
		var distance: float = maxf(0.1, head.length())
		# A head close to the lens covers more of the picture.
		var covered: float = 0.24 + atan(0.5 / distance)
		if distance > view.length() - 0.25:
			continue
		if distance < 1.3 or view.angle_to(head) < covered:
			guest.actor.hide()


func _open_doors(delta: float) -> void:
	_door_refresh -= delta
	if _door_refresh > 0:
		return
	_door_refresh = 0.12
	for guest: Guest in guests:
		var pupil: Pupil = guest.pupil
		if not pupil.moving() or pupil.secret or guest.gap > 48:
			continue
		for i: int in range(_doors.size()):
			if _door_at[i].distance_squared_to(pupil.at) < 42:
				_doors[i].approach(Vector3(pupil.at.x, _doors[i].global_position.y, pupil.at.y))


func _show(guest: Guest, delta: float, hero: Vector3, free: bool) -> void:
	var pupil: Pupil = guest.pupil
	var actor: SchoolActor = guest.actor
	if stage.friends and stage.friends.meeting(pupil.entry.index):
		# The story has asked this person to wait somewhere else.
		guest.fresh = true
		return
	if guest.before.distance_squared_to(pupil.at) > 9:
		# The clock has jumped. Nobody walked from there to here.
		guest.fresh = true
		guest.secret = pupil.secret
	guest.before = pupil.at
	if guest.secret != pupil.secret:
		guest.secret = pupil.secret
		_veil(guest, hero)
	if not guest.allowed or (pupil.secret and not _inside(pupil.entry.house)):
		actor.hide()
		guest.fresh = true
		if guest.book:
			guest.book.hide()
		return
	guest.salute += delta
	guest.elapsed += delta
	var speaking: bool = stage.talking == pupil.entry.index
	if speaking:
		_place(guest)
		_book(guest, false)
		shown.append(guest)
		return
	if guest.fresh:
		if PhoneGraphics.enabled and _fitted > 0 and guest.gap > 6:
			actor.hide()
			return
		_dress(guest)
		_fitted += 1
	shown.append(guest)
	_yield(guest, hero, delta, free)
	_place(guest)
	actor.show()
	var eye: Vector3 = actor.position + Vector3.UP
	if guest.gap > 5 and not guest.fresh and not stage.camera.is_position_in_frustum(eye):
		return
	var pause: float = 0.0
	if guest.gap > (9.0 if PhoneGraphics.enabled else 24.0):
		pause = 0.06 if guest.gap > (17.0 if PhoneGraphics.enabled else 40.0) else 0.03
	if guest.elapsed < pause and not guest.fresh:
		return
	_perform(guest, minf(guest.elapsed, 0.25), hero, free)
	guest.elapsed = 0
	guest.fresh = false


func _dress(guest: Guest) -> void:
	var pupil: Pupil = guest.pupil
	var actor: SchoolActor = guest.actor
	var season: String = School.season(stage.save.day)
	if pupil.entry.resident < 0:
		actor.schoolmate(pupil.entry, season)
	actor.rotation.y = pupil.heading
	actor.greet = 0
	actor.stowed = 1
	# Somebody who was reading before the door opened is already reading.
	var busy: bool = pupil.resting() and pupil.place.task in ["write", "read"]
	actor.resting = 1.0 if busy else 0.0
	actor.gesture = pupil.place.task if busy else "default"
	actor.speech = -1
	actor.sad = false
	actor.riding = 0
	actor.target = Vector3.INF
	actor.pace = 0
	guest.offset = Vector2.ZERO
	guest.measured = Vector2.INF
	guest.attention = 0


func _place(guest: Guest) -> void:
	var pupil: Pupil = guest.pupil
	var point: Vector2 = pupil.at + pupil.sway + guest.offset
	if guest.measured.distance_squared_to(point) > 0.0004:
		guest.measured = point
		guest.height = life.paths.height(point, pupil.mask)
	var place: Vector3 = Vector3(point.x, guest.height, point.y)
	var depth: float = 0.0
	if not pupil.secret and pupil.seat <= 0 and stage._season != "winter":
		depth = life.paths.immersion(point)
	guest.actor.swimming = lerpf(guest.actor.swimming, depth, 0.2)
	place.y -= guest.actor.swimming * guest.actor.scale.y * 0.79
	guest.actor.position = place


## A walker steps aside for the hero instead of walking through.
func _yield(guest: Guest, hero: Vector3, delta: float, free: bool) -> void:
	var pupil: Pupil = guest.pupil
	var desired: Vector2 = Vector2.ZERO
	var near: Vector2 = SchoolPaths.flat(hero)
	if free and pupil.seat <= 0 and guest.gap < 3.0:
		var gap: float = pupil.at.distance_to(near)
		if gap < 1.45 and absf(guest.actor.position.y - hero.y) < 1.25:
			var distance: float = 1.04 * (1 - smoothstep(0.42, 1.45, gap))
			if guest.side == Vector2.ZERO:
				guest.side = pupil.at.direction_to(near).orthogonal()
				if guest.side == Vector2.ZERO:
					guest.side = Vector2.RIGHT
			for side: Vector2 in [guest.side, -guest.side]:
				var test: Vector2 = pupil.at + side * distance
				if (
					life.paths.clear_segment(pupil.at, test, pupil.mask)
					and absf(life.paths.height(test, pupil.mask) - guest.height) < 0.42
				):
					guest.side = side
					desired = side * distance
					break
		else:
			guest.side = Vector2.ZERO
	if guest.offset == Vector2.ZERO and desired == Vector2.ZERO:
		return
	guest.offset = guest.offset.lerp(desired, 1 - exp(-delta * 11))
	if guest.offset.length_squared() < 0.0001 and desired == Vector2.ZERO:
		guest.offset = Vector2.ZERO
	elif not life.paths.can_step(pupil.at + pupil.sway + guest.offset, pupil.mask):
		guest.offset = Vector2.ZERO


## The secret entrance opens only for its own house. From the corridor a
## classmate steps into a curtain of sparks and is gone.
func _veil(guest: Guest, hero: Vector3) -> void:
	var pupil: Pupil = guest.pupil
	if _inside(pupil.entry.house) or not pupil.moving() or guest.gap > 26:
		return
	var at: Vector3 = Vector3(pupil.at.x, life.paths.height(pupil.at, pupil.mask) + 1.0, pupil.at.y)
	var color: Color = School.color(School.info.houses[pupil.entry.house].tint)
	stage.effects.burst(at, color, 34 if PhoneGraphics.enabled else 58, 1.15, 1.05, 0.62)
	if at.distance_to(hero) < 9:
		stage.sound.play("star", 0.2, 1.36)


func _lesson(pupil: Pupil) -> int:
	if not pupil.resting() or not pupil.place.venue:
		return -1
	if pupil.place.venue.kind != PupilVenue.Kind.LESSON:
		return -1
	return life.table.lesson(life.clock)


func _perform(guest: Guest, delta: float, hero: Vector3, free: bool) -> void:
	var pupil: Pupil = guest.pupil
	var actor: SchoolActor = guest.actor
	var spot: PupilPlaces.Spot = pupil.place
	var lesson: int = _lesson(pupil)
	var close: bool = (
		free
		and lesson < 0
		and guest.gap < LOOK
		and absf(actor.position.y - hero.y) < 1.4
	)
	guest.greeting = guest.greeting + delta if close else maxf(0, guest.greeting - delta * 0.4)
	if close and guest.salute > 24.0:
		guest.salute = 0
	var attentive: bool = close and guest.greeting < 5.5
	if attentive and pupil.moving() and guest.greeting < 3.6 and _approached(guest, hero):
		pupil.pause = 0.2
	guest.attention = lerpf(guest.attention, 1.0 if attentive else 0.0, 1 - exp(-delta * 4.4))
	actor.greet = (
		smoothstep(0, 0.37, guest.salute) * (1 - smoothstep(1.18, 1.78, guest.salute))
		if pupil.seat < 0.5
		else 0.0
	)
	actor.seated = pupil.seat
	actor.rug = 1.0 if spot.pose == PupilSpot.Pose.RUG else 0.0
	actor.perch = SchoolActor.CARPET if actor.rug > 0 else SchoolActor.CHAIR
	actor.bearing = spot.yaw if pupil.seat > 0.5 else INF
	var gait: float = pupil.speed / (1.49 * actor.scale.y)
	actor.pace = lerpf(actor.pace, minf(1, gait), 1 - exp(-delta * 10))
	var skates: float = 1.0 if pupil.skating and pupil.speed > 0.1 else 0.0
	actor.glide = lerpf(actor.glide, skates, 1 - exp(-delta * 6))
	var role: Role = Role.new()
	role.yaw = pupil.heading
	if lesson >= 0:
		_study(guest, role)
	elif pupil.resting():
		_idle(guest, role)
	if attentive:
		role.target = hero + Vector3.UP * 1.41
		role.rest *= 0.25 if role.task in ["write", "read"] else 0.0
		if pupil.seat < 0.5 and not pupil.moving():
			role.yaw = atan2(actor.position.x - hero.x, actor.position.z - hero.z)
	actor.target = role.target
	actor.speech = role.speech
	var wand: bool = role.task == "spell"
	actor.stowed = move_toward(actor.stowed, 0.0 if wand else 1.0, delta * 3.2)
	if actor.gesture != role.task:
		actor.resting = move_toward(actor.resting, 0, delta * 3.4)
		if actor.resting <= 0.02:
			actor.gesture = role.task
	else:
		actor.resting = move_toward(actor.resting, role.rest, delta * 2.3)
	actor.rotation.y = lerp_angle(
		actor.rotation.y, role.yaw, 1 - exp(-delta * (3.4 if pupil.resting() else 7.0))
	)
	actor.animate(delta)
	_book(guest, role.task == "read" and pupil.resting())
	if guest.gap < (7.0 if PhoneGraphics.enabled else 16.0) and pupil.seat <= 0:
		if not guest.feet:
			guest.feet = Footwork.new()
		guest.feet.apply(actor, life.paths, pupil.mask, delta)


class Role:
	var task: String = "default"
	var rest: float = 0
	var target: Vector3 = Vector3.INF
	var speech: float = -1
	var yaw: float = 0


## The hero has come up and stands in front of a walking pupil.
func _approached(guest: Guest, hero: Vector3) -> bool:
	if guest.gap > 2.4 or stage.traveller.velocity.length_squared() > 1.6:
		return false
	var way: Vector2 = Vector2(-sin(guest.pupil.heading), -cos(guest.pupil.heading))
	return (SchoolPaths.flat(hero) - guest.pupil.at).dot(way) > -0.4


func _head(guest: Guest) -> Vector3:
	var actor: SchoolActor = guest.actor
	var height: float = 1.42 * actor.scale.y
	height += (actor.perch - 0.56 * actor.scale.y) * actor.seated
	return actor.position + Vector3.UP * height


func _idle(guest: Guest, role: Role) -> void:
	var pupil: Pupil = guest.pupil
	var spot: PupilPlaces.Spot = pupil.place
	var group: Array[Guest] = _group(guest)
	var night: bool = pupil.current().purpose == &"watch"
	role.task = spot.evening_task if night and spot.evening_task else spot.task
	var cycle: float = fposmod(life.time * 0.8 + pupil.row * 2.3, 9.6)
	var turn: int = _turn(group)
	if role.task == "chat" and group.size() < 2:
		role.task = "listen" if spot.pose == PupilSpot.Pose.STAND else "read"
	if turn >= 0 and role.task not in ["write", "read", "spell"]:
		var talker: Guest = group[turn]
		if talker == guest:
			var other: Guest = group[posmod(turn + 1, group.size())]
			role.speech = fposmod(life.time + group[0].pupil.row * 1.7, TURN)
			role.target = _head(other)
			role.task = "default"
		else:
			role.target = _head(talker)
			role.task = "listen"
			role.rest = 0.5 * smoothstep(1.0, 1.8, cycle) * (1 - smoothstep(4.0, 5.0, cycle))
		if spot.pose == PupilSpot.Pose.STAND:
			var gaze: Vector3 = role.target - guest.actor.position
			var turned: float = angle_difference(spot.yaw, atan2(-gaze.x, -gaze.z))
			role.yaw = spot.yaw + clampf(turned, -0.8, 0.8)
		return
	match role.task:
		"write", "read":
			role.rest = 1
		"spell":
			var number: int = floori(life.time / 5.2 + pupil.row * 0.37)
			_cast(guest, role, number, fposmod(life.time + pupil.row * 1.92, 5.2))
		"chat":
			role.task = "default"
		_:
			role.rest = smoothstep(0, 0.9, cycle) * (1 - smoothstep(4.6, 6.0, cycle))


## Twenty-eight seconds of a lesson: a story, a question, a trial, a note.
func _study(guest: Guest, role: Role) -> void:
	var pupil: Pupil = guest.pupil
	var venue: PupilPlaces.Venue = pupil.place.venue
	var subject: int = venue.key.trim_prefix("class").to_int()
	var hours: float = _lesson_time()
	var beat: float = fposmod(hours, BEAT)
	var part: int = floori(hours / BEAT)
	var tutor: SchoolActor = stage.people[PupilTimetable.tutor(subject)]
	role.target = tutor.position + Vector3.UP * 1.5
	if pupil.place.task == "point":
		role.task = "point" if beat < 17 else "inspect"
		role.rest = 0.85
		return
	if beat < 10:
		if posmod(pupil.row + part, 3) == 0:
			_note(role)
		return
	if beat < 17:
		role.task = "raise"
		var bright: bool = posmod(pupil.row * 5 + part * 3, 7) < 3
		var chosen: int = _answering(venue, part)
		if beat < 14:
			role.rest = 1.0 if bright and beat > 10.6 + (pupil.row % 4) * 0.4 else 0.0
		elif pupil.row == chosen:
			role.speech = beat - 14
		elif chosen >= 0:
			role.target = _head(guests[chosen])
		return
	if beat < 24:
		match subject:
			0, 20, 21:
				# Herbs, crystal balls and cauldrons are studied without a wand.
				role.task = "inspect"
				role.rest = 1
				role.target = Vector3.INF
			2:
				role.task = "lookout"
				role.rest = 0.9
			_:
				var moment: float = beat - 17 - (pupil.row % 4) * 0.55
				_cast(guest, role, part * 2 + floori(moment / 3.4), fposmod(moment, 3.4))
		return
	_note(role)


func _lesson_time() -> float:
	return life.clock - life.table.lessons[maxi(0, life.table.lesson(life.clock))].x


func _note(role: Role) -> void:
	role.task = "write"
	role.rest = 1
	role.target = Vector3.INF


func _answering(venue: PupilPlaces.Venue, part: int) -> int:
	var brave: Array[int] = []
	for guest: Guest in guests:
		if guest.allowed and guest.pupil.resting() and guest.pupil.place.venue == venue:
			if posmod(guest.pupil.row * 5 + part * 3, 7) < 3:
				brave.append(guest.pupil.row)
	return brave[posmod(part, brave.size())] if not brave.is_empty() else -1


func _cast(guest: Guest, role: Role, number: int, moment: float) -> void:
	var actor: SchoolActor = guest.actor
	role.task = "spell"
	role.rest = 0
	var front: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, guest.pupil.place.yaw)
	role.target = _head(guest) + front * 1.7 + Vector3.UP * 0.32
	if moment < 0.7 or moment > 1.4 or guest.charm == number or guest.pupil.pause > 0:
		return
	guest.charm = number
	actor.spell = 0.66
	if guest.gap > (9.0 if PhoneGraphics.enabled else 19.0):
		return
	var color: Color = School.color(School.info.houses[guest.pupil.entry.house].tint)
	stage.effects.burst(role.target, color, 9 if PhoneGraphics.enabled else 15, 0.44, 0.8, 0.42)


## The professor leads the same rhythm. Returns false in an empty room.
func teach(subject: int, tutor: SchoolActor) -> bool:
	if not life or not life.table.held(subject, life.clock):
		return false
	var beat: float = fposmod(_lesson_time(), BEAT)
	tutor.speech = -1
	if beat < 10:
		tutor.gesture = "point"
		tutor.speech = fposmod(beat, 5.0)
		tutor.resting = smoothstep(1.0, 2.0, beat) * (1 - smoothstep(8.0, 9.4, beat))
	elif beat < 17:
		tutor.gesture = "listen"
		tutor.resting = 0.8 * smoothstep(10.2, 11.2, beat) * (1 - smoothstep(16.0, 16.9, beat))
		var room: PupilPlaces.Venue = life.paths.pupils.lesson(subject)
		var chosen: int = _answering(room, floori(_lesson_time() / BEAT))
		if chosen >= 0 and beat > 14:
			tutor.target = _head(guests[chosen])
	else:
		tutor.gesture = "inspect" if beat > 24 else "point"
		tutor.resting = 0.7 * smoothstep(17.2, 18.4, beat) * (1 - smoothstep(26.4, 27.8, beat))
	return true


func _book(guest: Guest, reading: bool) -> void:
	var actor: SchoolActor = guest.actor
	if not reading or actor.gesture != "read" or guest.gap > 18:
		if guest.book:
			guest.book.hide()
		return
	if not guest.book:
		guest.book = ArtPack.get_pack("hero_school").make("book_%d" % guest.pupil.entry.house)
		actor.add_child(guest.book)
	var weight: float = smoothstep(0.35, 0.8, actor.resting)
	guest.book.visible = weight > 0.02
	var pelvis: float = lerpf(0.56, actor.perch / actor.scale.y, actor.seated)
	guest.book.position = Vector3(0, pelvis + 0.37, -0.37)
	guest.book.rotation = Vector3(0.72, 0, 0)
	guest.book.scale = Vector3.ONE * maxf(0.01, weight) * 1.25


## The nearest people that may be addressed, closest first.
func around(hero: Vector3) -> Array[Guest]:
	var result: Array[Guest] = []
	for guest: Guest in shown:
		if guest.gap < 5.6 and absf(guest.actor.position.y - hero.y) < 1.65:
			result.append(guest)
	result.sort_custom(func(a: Guest, b: Guest) -> bool: return _reach(a) < _reach(b))
	return result.slice(0, BADGES)


## In a crowd the hero addresses the person in front, not behind the back.
func _reach(guest: Guest) -> float:
	var hero: SchoolActor = stage.traveller.hero
	var way: Vector2 = Vector2(-sin(hero.rotation.y), -cos(hero.rotation.y))
	return guest.gap - way.dot(SchoolPaths.flat(hero.position).direction_to(guest.pupil.at)) * 0.7


## Common rooms and workshops have prompts of their own. Somebody right in
## front of the hero comes first, a neighbour of the exhibit does not.
func addressed() -> bool:
	if not has(stage.target):
		return false
	var guest: Guest = _rows[stage.target]
	var busy: bool = (
		stage.studios.nearby != null
		or stage.lodging.spot != null
		or stage.clock.room != null
		or stage.playroom.near_toys()
	)
	if guest.gap > (1.65 if busy else 2.15):
		return false
	var hero: SchoolActor = stage.traveller.hero
	var way: Vector2 = Vector2(-sin(hero.rotation.y), -cos(hero.rotation.y))
	var gaze: float = SchoolPaths.flat(hero.position).direction_to(guest.pupil.at).dot(way)
	return gaze > (0.88 if busy else 0.5)
