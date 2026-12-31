class_name Pilot
extends RefCounted

## Shared flight dynamics for the griffin, brooms and the eagle.
const CEILING: float = 720.0
const PRACTICE_CEILING: float = 72.0

var stage: Stage
var walker: Traveller
var paths: SchoolPaths
var mount: SkyRider
var view: FlightView = FlightView.new()
var field: BroomCourse
var race: AirRace
var active: bool = false
var broom: bool = false
var eagle: bool = false
var uniform: String = ""
var age: float = 0.0
var at: Vector3
var yaw: float = 0.0
var speed: float = 0.0
var climb: float = 0.0
var bank: float = 0.0
var lift: float = 0.0
var momentum: float = 0.0
var boost: float = 0
var velocity: Vector2
var landing: Vector2 = Vector2.INF
var voyage: int = -2
var target_height: float
var returning: float = 0
var _return_view: Transform3D
var _return_pose: Transform3D
var _dismount: bool = false
var _base: float = 0
var _gust: float = 0
var _controls: Controls
var _perch: WorldAnchor
## Moving air of a practical lesson, in metres per second.
var breeze: Vector3 = Vector3.ZERO
var neighbouring_griffin: Vector3 = Vector3.INF


func _init(world: Stage) -> void:
	stage = world
	walker = world.traveller
	paths = walker.paths
	_controls = walker.controls
	field = BroomCourse.new(world)
	race = AirRace.new(world)
	_perch = world.valley.destination("perch")
	mount = SkyRider.new()
	world.add_child(mount)
	mount.setup(world.save.player == 1, world.valley.find(WorldAnchor.Kind.GRIFFIN))


func broom_key() -> String:
	if uniform:
		return uniform
	if stage.save.borrowed_broom and not stage.airschool.active:
		return "lada"
	return stage.save.house if stage.save.broom and stage.save.house else "school"


func altitude() -> float:
	return maxf(0, at.y - _base)


func title() -> String:
	if voyage >= -1:
		return Skyway.TITLES[voyage + 1]
	if landing.is_finite():
		return "Приземление"
	if race.active:
		return "Выше шпилей"
	if eagle:
		return "Орёл"
	if broom:
		if broom_key() == "lada":
			return "Метла Лады"
		var school: String = (
			"учебная" if broom_key() == "school" else str(School.house(broom_key()).name)
		)
		return "Метла · " + school
	return mount.mount_name


func hint() -> String:
	if stage.cup.playing:
		return stage.cup.hint()
	if stage.airschool.active:
		return stage.airschool.action_label()
	if voyage >= -1 and landing.distance_to(SchoolPaths.flat(at)) > 7:
		return "Взять управление"
	if race.active or landing.is_finite():
		return ""
	if active:
		if stage.rail.place == RailJourney.Place.ROAD:
			return "Сесть поблизости"
		if stage.rail.place == RailJourney.Place.TOWN:
			return "Сесть · " + stage.rail.stop_name()
		return "Приземлиться" if broom or eagle else "Начать гонку"
	if paths.on_field(walker.point):
		if not stage.airschool.can_summon("broom"):
			return ""
		return "Сыграть в квиддич" if stage.cup.available() else "Взлететь на метле"
	if (
		mount.griffin.visible
		and stage.airschool.can_summon("griffin")
		and walker.air_time <= 0
		and paths.takeoff(walker.point, walker.secret_mask)
	):
		if (
			walker.hero.position.distance_to(mount.griffin.position) < 3.2
			or (_perch and walker.hero.position.distance_to(_perch.global_position) < _perch.radius)
		):
			return "Взлететь на Инее" if stage.save.player == 0 else "Взлететь на Сумраке"
	return ""


func use() -> bool:
	if voyage >= -1:
		steer()
		_controls.clear()
		return true
	if active:
		if stage.rail.place == RailJourney.Place.TOWN and not landing.is_finite():
			travel(stage.rail.town)
		elif broom or eagle or stage.rail.place == RailJourney.Place.ROAD:
			land()
		elif not landing.is_finite():
			race.begin()
		return true
	if hint():
		toggle(paths.on_field(walker.point))
		return true
	return false


func toggle(on_broom: bool) -> void:
	if active:
		steer()
		land()
	elif not stage.airschool.can_summon("broom" if on_broom else "griffin"):
		stage.notice.emit("Сначала пройди урок ветра")
	elif not launch(on_broom):
		stage.notice.emit("Для взлёта выйдите на открытое место")


func launch(on_broom: bool, team: String = "") -> bool:
	return _launch(on_broom, team, false)


func spread_wings() -> bool:
	if walker.form != "eagle" or not stage.save.knows("eagle"):
		return false
	if stage.airschool.active or stage.depths.active or walker.swimming > 0.1:
		return false
	return _launch(false, "", true)


func _launch(on_broom: bool, team: String, as_eagle: bool) -> bool:
	if not stage.skyway.available():
		return false
	if stage.rail.place in [RailJourney.Place.TOWN, RailJourney.Place.ROAD]:
		stage.skyway.take_paths()
	if active or walker.air_time > 0 or stage.clock.current or stage.errands.lake.active:
		return false
	if (
		not (on_broom and paths.on_field(walker.point))
		and not paths.takeoff(walker.point, walker.secret_mask)
	):
		return false
	if walker.area & SchoolPaths.INSIDE:
		return false
	at = walker.hero.position
	_base = walker.floor_y
	yaw = walker.yaw
	_take_seat(on_broom, team, as_eagle)
	target_height = at.y + (6 if broom else 17)
	_pose(0)
	stage.sound.play("lift", 0.73, 1.14 if broom else 0.96)
	stage.effects.burst(at + Vector3.UP * 0.5, Color("79f6ff"), 61, 1.4, 1.2)
	return true


func _take_seat(on_broom: bool, team: String, as_eagle: bool) -> void:
	eagle = as_eagle
	if not eagle:
		walker.restore()
	active = true
	uniform = team
	broom = on_broom
	# Keep the takeoff button held for a continuous climb, including touch.
	if not eagle:
		_controls.clear()
	if broom:
		walker.cancel()
	walker.velocity = Vector2.ZERO
	walker.swimming = 0
	walker.skating = 0
	walker.room = ""
	walker.area = 0
	walker.pet.hide()
	walker.hero.target = Vector3.INF
	walker.hero.spell = 0
	stage.guided_star = -1
	stage.target = -1
	stage.reachable.clear()
	stage.effects.show_wand = not broom and not eagle
	view.launch(self)
	age = 0
	returning = 0
	bank = 0
	speed = 0
	lift = 0
	boost = 0
	momentum = 0
	_gust = 0
	climb = 0
	velocity = Vector2.ZERO
	landing = Vector2.INF
	voyage = -2
	mount.show()
	if not eagle:
		mount.start(self)


## The floating island has its own paths. Keep the point and heading of
## arrival in the pilot while the traveller walks around the palace.
func visit_clouds() -> void:
	_controls.clear()
	walker.cancel()
	active = false
	returning = 0
	voyage = -2
	landing = Vector2.INF
	race.cancel()
	field.reset()
	mount.settle(self)
	mount.griffin.hide()
	mount.hide()
	_reset_hero()
	walker.show_pet()


func depart_clouds() -> void:
	walker.cancel()
	at.y = CEILING
	yaw = wrapf(yaw + PI, -PI, PI)
	walker.point = SchoolPaths.flat(at)
	walker.floor_y = _base
	walker.yaw = yaw
	walker.heading = yaw
	walker.air_time = 0
	walker.jump_height = 0
	_take_seat(false, "", false)
	target_height = CEILING
	# The griffin is already airborne. Skip the leap up from the ground
	# and the camera blend from the island's coordinate system.
	age = 1.2
	lift = 1
	_pose(0)
	view.follow(self, 0)


func travel(stop: int) -> bool:
	if not active or field.confined or stage.airschool.active or race.active or (voyage < -1 and landing.is_finite()):
		return false
	_controls.clear()
	walker.cancel()
	voyage = stop
	landing = stage.skyway.destination(stop)
	return true


func steer() -> void:
	if voyage < -1 or landing.distance_to(SchoolPaths.flat(at)) < 7:
		return
	voyage = -2
	landing = Vector2.INF
	target_height = at.y
	stage.notice.emit("Свободный полёт")


func guide(id: String, label: String, point: Vector2, angle: float) -> void:
	if landing.is_finite():
		return
	race.cancel()
	walker.cancel()
	walker.destination = id
	walker.goal_name = label
	walker.goal = point
	walker.goal_angle = angle
	walker.route = PackedVector2Array([point])


func land(guided: bool = false) -> void:
	if not active or landing.is_finite():
		return
	var candidate: Vector2 = SchoolPaths.flat(at)
	if guided and walker.destination:
		candidate = walker.goal + Vector2.LEFT.rotated(-walker.goal_angle) * 4.1
	if paths is CountryPaths and stage.rail.place == RailJourney.Place.ROAD:
		var trail: CountryPaths = paths
		landing = trail.clearing(candidate)
	elif stage.rail.place == RailJourney.Place.TOWN:
		travel(stage.rail.town)
		return
	elif broom and paths.on_field(candidate) and (not guided or field.confined):
		candidate = field.spot(at)
		landing = paths.nearest(candidate, 5)
	else:
		landing = paths.nearest(candidate, 66, true)
	if not landing.is_finite():
		stage.notice.emit("Здесь нет места для посадки. Подлетите к поляне.")
		return
	_controls.clear()
	race.cancel()
	stage.sound.play("lift", 0.56, 0.87)


func orbit(pixels: Vector2) -> void:
	if pixels.length_squared() > 0.05:
		steer()
	yaw -= pixels.x * 0.0056
	_gust = clampf(_gust - pixels.x * 0.017, -1, 1)
	view.pitch = clampf(view.pitch + pixels.y * 0.004, -0.22 if broom else -0.12, 1.04)


func roof(point: Vector2) -> float:
	var limit: float = paths.altitude(point)
	if broom and (not landing.is_finite() or paths.on_field(landing)):
		return field.clearance(point, limit)
	return limit


func ground(point: Vector2) -> float:
	return paths.height(point, walker.secret_mask)


func _ceiling() -> float:
	if broom and field.confined:
		return 19.0
	if eagle or race.active or stage.airschool.active or stage.cup.playing:
		return PRACTICE_CEILING
	return CEILING


func _change_height(rise: float, delta: float) -> void:
	var limit: float = _ceiling()
	var rate: float = 8.0 if broom else 14.0
	if limit == CEILING:
		# Fine control around the hoops and trees, then a faster climb.
		# Ease off again on the final approach to the island.
		rate = lerpf(rate, 55.0 if rise > 0 else 66.0, smoothstep(25, 113, at.y))
		if rise > 0:
			rate = lerpf(rate, 19.0, smoothstep(650, CEILING, target_height))
	var initial: float = target_height
	if rise > 0 and (broom or limit == CEILING):
		initial = maxf(initial, at.y)
	target_height = clampf(initial + rise * delta * rate, 0.78 if broom else 5.0, limit)


func _manual(turn: float, forward: float, rise: float, cruise: float, delta: float) -> Vector3:
	var rate: float = turn * (2.05 if broom else 1.72)
	if race.active and forward > 0 and absf(turn) < 0.035:
		var gap: float = race.bearing(self)
		if absf(gap) < 0.48:
			rate = gap * 3.1
	var heading: float = yaw + rate * delta
	var speed_goal: float = clampf(forward, -0.68 if broom else -0.65, 1) * cruise
	if race.active and is_zero_approx(rise):
		target_height = lerpf(target_height, race.target().y - 1.6, 1 - exp(-delta * 2.4))
	else:
		_change_height(rise, delta)
	return Vector3(-sin(heading) * speed_goal, rate, -cos(heading) * speed_goal)


func _approach(point: Vector2, gap: float) -> Vector3:
	var target: Vector2 = landing
	var road: CountryPaths = paths as CountryPaths
	if road:
		var home: bool = road.road.region(point) == 0
		var ending: bool = road.road.region(landing) == 0
		if (home and point.y > 100 and not ending) or (not home and landing.y > 100 and ending):
			target = Vector2(48, 33)
	var heading: Vector2 = target - point
	var rate: float = 0
	var keep_heading: float = 12 if voyage >= -1 else 2 if broom else 1.5
	if gap > keep_heading:
		rate = clampf(angle_difference(yaw, atan2(-heading.x, -heading.y)) * 4, -2.8, 2.8)
	var pace: float = 19
	if voyage >= -1 or stage.rail.away():
		pace += 36 * smoothstep(28, 139, gap)
	var move: Vector2 = heading.limit_length(pace / 3.0) * 3
	return Vector3(move.x, rate, move.y)


func _steer(delta: float, point: Vector2, rise: float, gap: float) -> void:
	var stick: Vector2 = _controls.movement()
	var turn: float = (
		-stick.x + int(_controls.held(&"look_left")) - int(_controls.held(&"look_right"))
	)
	var fast: bool = _controls.held(&"sprint") or _controls.stick.length() > 0.92
	boost = maxf(0, boost - delta)
	var surge: float = smoothstep(0, 1.14, boost)
	var wind: float = smoothstep(78, 228, point.x) * (1 - smoothstep(80, 113, point.y))
	var cruise: float = (25 + 35 * wind if fast else 16 + 21 * wind) + 3.85 * surge
	if broom:
		cruise = field.pace(delta, age, fast, wind)
	elif eagle:
		cruise = (19.0 if fast else 12.0) + 18.0 * wind
	var aim: Vector3 = (
		_approach(point, gap)
		if landing.is_finite()
		else _manual(clampf(turn, -1, 1), -stick.y, rise, cruise, delta)
	)
	yaw += aim.y * delta
	_gust = lerpf(_gust, 0, 1 - exp(-delta * 6.2))
	var inertia: float = (aim.y / 1.82 + _gust * 0.82) * minf(1, speed + 0.07)
	if broom:
		inertia = clampf(aim.y / 2.05 + _gust, -1, 1) * (0.18 + 0.82 * speed)
	bank = lerpf(bank, clampf(inertia, -1, 1), 1 - exp(-delta * (6.0 if broom else 4.6)))
	var response: float = 8 if landing.is_finite() else 6 if broom else 4
	velocity = velocity.lerp(Vector2(aim.x, aim.z), 1 - exp(-delta * response))


func _move(point: Vector2) -> Vector2:
	var z: float = clampf(point.y, -124, 337)
	var half_width: float = CountryRoad.half_width(z)
	var country: CountryPaths = paths as CountryPaths
	if (
		not country
		or race.active
		or point.x <= half_width
		or (z > 100 and country.road.region(SchoolPaths.flat(at)) == 0)
	):
		return Vector2(clampf(point.x, -half_width, half_width), z)
	var east: float = country.road.gates[3].x + 144
	var x: float = minf(point.x, east)
	var width: float = smoothstep(78, 190, x)
	return Vector2(x, clampf(point.y, -124 - 42 * width, 100 + 20 * width))


func _wing_space(point: Vector2, delta: float) -> Vector2:
	# Two simultaneous takeoffs from the same courtyard need room
	# to unfurl both pairs of wings. Keep existing lanes on the field.
	if broom or eagle or landing.is_finite() or race.active or age > 3 or altitude() < 6:
		return point
	if not neighbouring_griffin.is_finite():
		return point
	var peer: Vector3 = neighbouring_griffin
	if absf(at.y - peer.y) > 4:
		return point
	var offset: Vector2 = point - SchoolPaths.flat(peer)
	if offset.length_squared() > 64 or velocity.length_squared() > 2:
		return point
	var side: Vector2 = Vector2.RIGHT.rotated(-yaw)
	var lane: float = 1.0 if stage.save.player == 1 else -1.0
	if absf(offset.dot(side)) > 0.1:
		lane = signf(offset.dot(side))
	var margin: float = maxf(0, 8 - offset.length())
	return _move(point + side * lane * minf(4.0, margin * 2) * delta)


func _ahead(start: Vector2, top: float) -> float:
	var pace: float = velocity.length()
	if pace < 0.25 or (broom and field.confined):
		return top
	if broom and paths.on_field(start):
		return maxf(top, roof(start + velocity * 0.5))
	# A narrow finial can pass between the rider and a single look-ahead
	# sample. Keep its peak in view until the mount has crossed it.
	var forward: float = minf(0.74, 18.5 / pace)
	if race.active:
		var distance: float = start.distance_to(SchoolPaths.flat(race.target()))
		forward = minf(forward, maxf(0.22, distance / pace))
	var peak: float = top
	for i: int in range(1, 6):
		var ahead: Vector2 = start + velocity * (forward * i / 5.0)
		peak = maxf(peak, roof(ahead))
	var climb_lead: float = minf(peak - top, minf(2.75, pace * 0.128))
	return peak + climb_lead


func _glide(delta: float) -> bool:
	var start: Vector2 = SchoolPaths.flat(at)
	var gap: float = landing.distance_to(start) if landing.is_finite() else INF
	var rise: float = float(_controls.held(&"jump")) - float(_controls.held(&"cast"))
	_steer(delta, start, rise, gap)
	if not landing.is_finite():
		target_height += breeze.y * delta
	var top: float = roof(start + velocity * delta if broom else start)
	var minimum: float = _ahead(start, top)
	var descend: bool = gap < 0.7
	var next: Vector2 = start
	if descend:
		next = start.lerp(landing, 1 - exp(-delta * 6))
	elif at.y > top - 0.8 and age > (0.29 if broom else 0.4) and not stage.clouds.on_final(self):
		var drift: Vector2 = Vector2.ZERO if landing.is_finite() else SchoolPaths.flat(breeze)
		next = _move(start + (velocity + drift) * delta)
	next = _wing_space(next, delta)
	var initial: Vector3 = at
	at.x = next.x
	at.z = next.y
	var plan: float = target_height
	if voyage >= -1:
		plan = lerpf(21, 56, smoothstep(18, 141, gap))
		if gap < 12:
			yaw = lerp_angle(yaw, 0, 1 - exp(-delta * 3))
	elif landing.is_finite() and plan > PRACTICE_CEILING:
		# Lose height on the way to the clearing. The normal roof check
		# still applies until the mount is directly over the landing site.
		plan = minf(plan, maxf(31, gap))
	if broom and not landing.is_finite():
		plan = field.align(self, initial, plan, rise, delta)
	_base = ground(SchoolPaths.flat(at))
	var aim: float = _base if descend else maxf(plan, minimum)
	_vertical(aim, delta)
	var full_speed: float = 13.0 if eagle else 21.0 if broom else 25.0
	speed = minf(1, velocity.length() / full_speed)
	var spread: float = School.smooth(0.21, 0.8, age)
	lift = maxf(
		smoothstep(0, 3.8, altitude()), spread * 0.74 if age < 0.92 and not descend else 0.0
	)
	momentum = lerpf(momentum, speed * lift, 1 - exp(-3.6 * delta))
	return descend and altitude() < 0.12


func _vertical(aim: float, delta: float) -> void:
	var power: float = smoothstep(0.08, 0.45, age) if broom else School.smooth(0.35, 0.77, age)
	# Use absolute height, so crossing a ridge or entering a town cannot
	# abruptly change the climb rate. A race begun up high also descends.
	var sky: float = 0.0
	if _ceiling() == CEILING:
		sky = smoothstep(25, 113, at.y)
	elif race.active:
		sky = smoothstep(PRACTICE_CEILING, 134, at.y)
	var response: float = lerpf(5.0 if broom else 3.0, 5.0, sky)
	var ascent: float = lerpf(23, 66, sky) * power
	var descent: float = lerpf(13, 96, sky)
	var desired: float = clampf((aim - at.y) * response, -descent, ascent)
	# A landing request can come while still climbing at full speed.
	var eased: float = move_toward(climb, desired, 265 * delta)
	climb = lerpf(desired, eased, sky)
	at.y = clampf(at.y + climb * delta, _base, CEILING)
	if aim == CEILING and at.y > CEILING - 0.01:
		at.y = CEILING
		climb = 0


func advance(delta: float) -> void:
	age += delta
	if (
		voyage >= -1
		and (
			_controls.movement().length_squared() > 0.02
			or _controls.held(&"jump")
			or _controls.held(&"cast")
		)
	):
		steer()
	if _controls.held(&"guide") and walker.destination and not race.active:
		land(true)
	orbit(Controls.axes(_controls.camera) * Vector2(411, 317) * delta)
	var landed: bool = _glide(delta)
	walker.now += delta
	walker.point = SchoolPaths.flat(at)
	walker.floor_y = _base
	walker.location = paths.pitch.title if paths.on_field(walker.point) else "Над долиной"
	if paths is CountryPaths and stage.rail.away():
		var nearest: int = stage.skyway.nearest_stop(walker.point)
		walker.location = "Горный перевал"
		if nearest >= 0 and absf(stage.skyway.destination(nearest).x - walker.point.x) < 87:
			walker.location = "Над Цветогорьем" if nearest == 0 else "Над Лунной Гаванью"
	elif walker.point.y > 111 and not paths.on_field(walker.point):
		walker.location = "За виадуком"
	walker.yaw = yaw
	walker.heading = yaw
	walker.velocity = velocity
	_pose(delta)
	view.follow(self, delta)
	race.advance(self, delta)
	if field.crossed:
		stage.effects.burst(field.crossed.center(), Color("ffcc75"), 36, 1.5, 0.78)
		stage.sound.play("star", 0.57)
	if landed:
		_touchdown()


func _pose(delta: float) -> void:
	if not eagle:
		mount.ride(self, delta)
		return
	mount.idle(walker.hero, delta)
	var hero: SchoolActor = walker.hero
	hero.position = at
	var pitch: float = clampf(climb * 0.018, -0.21, 0.32)
	hero.rotation = Vector3(pitch, yaw, bank * 0.35)
	hero.pace = speed
	hero.swimming = 0
	hero.glide = 0
	hero.landing = 0
	hero.guise.slope = 0
	hero.guise.soaring = not landing.is_finite() or altitude() > 0.8
	hero.animate(delta)


func _touchdown() -> void:
	_return_pose = walker.hero.transform
	_return_view = stage.camera.transform
	returning = 0.62
	at = paths.ground(landing)
	_dismount = not eagle
	if _dismount:
		mount.settle(self)
	var next: Vector2 = landing if broom or eagle else paths.dismount(landing, yaw)
	if voyage >= -1:
		var spot: Vector2 = landing + Vector2(-2.95, 0.6)
		if not broom and not eagle and paths.can_step(spot):
			next = spot
		stage.notice.emit("Прибыли · " + Skyway.TITLES[voyage + 1])
		voyage = -2
	var id: String = walker.destination
	var destination: Vector2 = walker.goal
	var name: String = walker.goal_name
	var facing: float = walker.goal_angle
	active = false
	landing = Vector2.INF
	field.reset()
	_reset_hero()
	walker.place(next, yaw)
	walker.hero.transform = _return_pose
	# Keep the mounted pose for the first frame of the dismount.
	walker.hero.riding = 1.0 if _dismount else 0.0
	walker.hero.broom = broom
	walker.show_pet()
	stage.camera.transform = _return_view
	stage.effects.burst(at, Color("ffc26a"), 31, 0.74, 0.79)
	if not id.is_empty():
		walker.guide(id, name, destination, facing)


func _reset_hero() -> void:
	if eagle:
		walker.hero.guise.soaring = false
		eagle = false
	uniform = ""
	walker.hero.carrying_ball = false
	walker.hero.riding = 0
	walker.hero.bank = 0
	walker.hero.broom = false
	walker.hero.pace = 0
	stage.effects.show_wand = true


func idle(delta: float) -> void:
	if mount.visible:
		mount.idle(walker.hero, delta)
	if returning <= 0:
		return
	returning = maxf(0, returning - delta)
	var weight: float = School.smooth(0, 0.62, returning)
	var hop: float = sin(PI * weight) if _dismount else 0.0
	walker.hero.transform = walker.hero.transform.interpolate_with(_return_pose, weight)
	walker.hero.position.y += 0.417 * hop
	walker.hero.rotate_object_local(Vector3.BACK, -0.114 * hop)
	walker.hero.riding = weight if _dismount else 0.0
	walker.hero.broom = broom and weight > 0
	stage.camera.transform = stage.camera.transform.interpolate_with(_return_view, weight)


func reset() -> void:
	stage.airschool.clear()
	voyage = -2
	active = false
	landing = Vector2.INF
	returning = 0
	race.cancel()
	field.reset()
	_reset_hero()
	walker.show_pet()
	mount.show()
	mount.settle(self)
	if mount.roost:
		mount.griffin.global_transform = mount.roost.global_transform
