class_name Traveller
extends Node3D

signal arrived(id: String)
signal footstep(snow: bool)
signal landed(at: Vector3)
signal form_changed(id: String)

const JUMP: float = 5.4
const PET_SPOTS: Array[Vector2] = [
	Vector2(1.76, -1.62),
	Vector2(1.27, -0.95),
	Vector2(0.8, 0.97),
	Vector2(-0.74, 0.89),
	Vector2(0, 1.16)
]

var wind: WindMagic
var feet: Footwork = Footwork.new()
var snow: SnowTracks = SnowTracks.new()
var hero: SchoolActor
## Animal shape of the hero, empty for the wizard. See change_form().
var form: String:
	get:
		return hero.guise.id if hero and hero.guise else ""
var pet: SchoolActor
var camera: Camera3D
var save: Progress
var session: SchoolSession
var paths: SchoolPaths
var controls: Controls
var point: Vector2
var velocity: Vector2
var yaw: float = 0.0
var tilt: float = 0.207
## Turns the lens further down without moving it, so the picture rises.
var view_drop: float = 0.0
var distance: float = 4.814
var heading: float = 0.0
var floor_y: float = 0
var location: String = ""
var room: String = ""
var highroad: bool = false
var area: int = 0
var secret_mask: int = 0
var season: String = ""
var route: PackedVector2Array = []
var destination: String = ""
var goal: Vector2
var goal_name: String
var goal_angle: float = 0
var goal_tilt: float = 0.036
var air_time: float = 0.0
var jump_height: float = 0
var swimming: float = 0.0
var skating: float = 0.0
var opening: IceOpening
var jetty: MeetingSpot
var now: float = 0
var _takeoff: float = 0
var _spring: float = JUMP
var _float_down: bool = false
## Displacement still owed by a blow, measured along the ground.
var _recoil: Vector2
var _recovery: float = 0.2
var boom: GroundLens = GroundLens.new()
var doors: Array[SchoolDoor] = []
var _pet_point: Vector2
var _pet_speed: float = 0
var _trail: Array[Vector2] = []
var _replan: float = 0.0
var _planned_from: Vector2 = Vector2.INF
var _planned_mask: int = -1
var _planned_map: int = 0
var _automatic: bool = false
var _pet_mask: int = 0
var _span: StairEngine.Span
var _span_angle: float = 0
var _awaited: StairEngine.Link


func setup(context: SchoolSession, record: Progress, input: Controls, lens: Camera3D) -> void:
	session = context
	paths = session.paths
	save = record
	controls = input
	camera = lens
	hero = SchoolActor.new()
	hero.name = "Wizard"
	hero.disguise()
	pet = SchoolActor.new()
	pet.name = "Companion"
	add_child(hero)
	add_child(pet)
	show_pet()
	add_child(snow)
	dress()
	home()


func dress() -> void:
	if save.hero == 1:
		secret_mask |= SchoolPaths.STUDENT
	else:
		secret_mask &= ~(SchoolPaths.STUDENT | SchoolPaths.UPSTAIRS)
	if season != School.season(save.day):
		snow.reset()
	season = School.season(save.day)
	hero.outfit(save, season)
	pet.show_model("mounts", "fox_" + season)
	_dye_scarf()


## A landing, a return from the lake or a conversation can restore
## a companion, but only the rescue can introduce one.
func show_pet(present: bool = true) -> void:
	pet.visible = present and save.fox == "friend"


func call_pet() -> void:
	show_pet()
	_pet_point = _pet_goal()
	_pet_mask = secret_mask
	_pet_speed = 0
	_trail.clear()
	pet.position = paths.ground(_pet_point, _pet_mask)
	pet.rotation.y = yaw + 2.2
	pet.pace = 0
	pet.swimming = 0
	pet.animate(0)


## Turn into one of HeroForm.IDS, or back into the wizard with an empty id.
## The caller decides whether the hero knows the spell. Position, route and
## speed stay as they are, only the picture and the gait change.
func change_form(id: String) -> void:
	if id == form:
		return
	if not id.is_empty() and id not in HeroForm.IDS:
		push_error("Нет облика " + id)
		return
	if wind:
		wind.dispel()
	_dye_scarf()
	hero.disguise().become(id)
	form_changed.emit(id)


## The wizard at once, with no sparks. For a scene that needs the hands.
func restore() -> void:
	if not hero.guise or (form.is_empty() and not hero.guise.changing):
		return
	var changed: bool = not form.is_empty()
	hero.guise.drop()
	if changed:
		form_changed.emit("")


func habit() -> HeroForm.Habit:
	return HeroForm.habit(form)


## The fish glides slowly on land but can outrun a swimmer even in the shallows.
func form_speed(depth: float) -> float:
	var speed: float = habit().speed
	if form == "fish":
		return lerpf(speed, 1.65, smoothstep(0.0, 0.8, depth))
	return speed


func _dye_scarf() -> void:
	if save.house:
		var house: Dictionary = School.house(save.house)
		hero.disguise().dye(Color(str(house.velvet)), School.color(house.tint))


func home() -> void:
	restore()
	var start: Vector2 = SchoolPaths.flat(paths.spawns[save.player])
	place(start, paths.spawn_yaw[save.player])
	tilt = 0.207
	distance = 4.814
	follow(0)


func place(at: Vector2, angle: float = 0, storey: int = 0) -> void:
	cancel()
	if wind:
		wind.dispel()
	secret_mask = secret_mask & ~StairEngine.TRANSIENT | StairEngine.LEVELS[storey]
	if storey == 0 and paths.galleries and at.is_equal_approx(paths.passage):
		secret_mask |= StairEngine.GROUND
	_span = null
	feet.reset()
	point = at
	yaw = angle
	heading = angle
	tilt = 0.02
	velocity = Vector2.ZERO
	_recoil = Vector2.ZERO
	air_time = 0
	jump_height = 0
	swimming = 0
	skating = 0
	hero.seated = 0
	hero.target = Vector3.INF
	hero.rotation = Vector3(0, heading, 0)
	update_location()
	hero.position = Vector3(point.x, floor_y, point.y)
	_pet_point = _pet_goal()
	_pet_mask = secret_mask
	pet.position = paths.ground(_pet_point, secret_mask)
	pet.rotation.y = yaw + 2.2
	_trail.clear()
	follow(0)


func update_location() -> void:
	if secret_mask & SchoolPaths.FAMILY:
		var tile: SceneLayout.Shape = paths.surface(point, secret_mask)
		if tile and tile.zone == "inside_stairs":
			if tile.level(point) > tile.elevation:
				secret_mask |= SchoolPaths.UPSTAIRS
			else:
				secret_mask &= ~SchoolPaths.UPSTAIRS
	secret_mask = paths.settle(point, secret_mask)
	floor_y = paths.height(point, secret_mask)
	area = paths.flags(point, secret_mask)
	location = paths.name_at(point, secret_mask)
	room = paths.chamber(point, secret_mask)
	highroad = paths is CountryPaths and paths.zone(point, secret_mask) == "highroad"


## Magic only changes a pupil's own jump. A trampoline supplies its own arc.
func jump(spring: float = JUMP) -> void:
	if air_time > 0 or swimming > 0.1:
		return
	hero.lead = 1 if sin(hero.phase) > 0 else 0
	_takeoff = floor_y
	_spring = spring * habit().spring if spring == JUMP else spring
	_float_down = spring == JUMP and wind and wind.grants("starstep")
	if _float_down:
		_spring = WindMagic.SPRING
	air_time = 0.0001


## Arc for half a second on level ground, also when a late jump caught
## the blow. Horizontal motion goes through the usual walls and slopes.
func knock_back(displacement: Vector2) -> void:
	cancel()
	_recoil = displacement
	_takeoff = floor_y + jump_height
	_spring = 4.2
	_float_down = false
	air_time = 0.0001


func orbit(pixels: Vector2) -> void:
	yaw -= pixels.x * 0.0056
	tilt = clampf(tilt - pixels.y * 0.0047, -0.82, 0.44)


func zoom(amount: float) -> void:
	distance = clampf(distance + amount, 2.25, 8.7)


func guide(
	id: String, title: String, target: Vector2, angle: float, inclination: float = 0.036
) -> bool:
	var path: PackedVector2Array = paths.route(point, target, secret_mask)
	if path.is_empty():
		return false
	goal = target
	destination = id
	goal_name = title
	goal_angle = angle
	goal_tilt = inclination
	route = path
	_awaited = paths.awaited()
	_remember_plan()
	return true


func _remember_plan() -> void:
	_planned_from = point
	_planned_mask = secret_mask
	_planned_map = paths.get_instance_id()
	_replan = 0.38


func cancel() -> void:
	route.clear()
	destination = ""
	_automatic = false
	_awaited = null


func remaining() -> float:
	var length: float = 0.0
	var last: Vector2 = point
	for turn: Vector2 in route:
		length += last.distance_to(turn)
		last = turn
	return length


func _turn_to(direction: float, rate: float, delta: float) -> void:
	# A route can reverse immediately after arriving at an arch. Bound
	# the turn even when the new destination is directly behind the hero.
	var angle: float = angle_difference(yaw, direction)
	var change: float = angle * (1 - exp(-rate * delta))
	var maximum: float = delta * 3.1
	yaw += clampf(change, -maximum, maximum)


func guidance(delta: float) -> bool:
	if destination.is_empty():
		return false
	_replan -= delta
	# The landing immediately above the minute has the same plan coordinates.
	var below: bool = destination != "hour-gate" or (secret_mask & StairEngine.GROUND) != 0
	if below and point.distance_to(goal) < (0.13 if _automatic else 0.58):
		var id: String = destination
		if _automatic:
			_turn_to(goal_angle, 10.0, delta)
			heading = goal_angle
			tilt = lerpf(tilt, goal_tilt, 1 - exp(-delta * 8))
			velocity = Vector2.ZERO
			if absf(angle_difference(yaw, goal_angle)) > 0.032:
				return true
		cancel()
		arrived.emit(id)
		return false
	var steering: bool = (
		controls.movement().length_squared() > 0.01 or absf(controls.look().x) > 0.01
	)
	var guiding: bool = controls.held(&"guide") and not steering
	if not guiding and _automatic:
		velocity = Vector2.ZERO
	if guiding and _wait_for_flight():
		_automatic = true
		return true
	var arrival: bool = _awaited != null and _replan <= 0
	if (
		guiding != _automatic
		or arrival
		or (_replan <= 0 and not guiding and velocity.length_squared() > 0.04)
	):
		# A fresh map command has already solved this exact route. Replan
		# only after a step, a change of destination, floor or permission.
		if (
			route.is_empty()
			or point != _planned_from
			or goal != route[-1]
			or secret_mask != _planned_mask
			or paths.get_instance_id() != _planned_map
		):
			route = paths.route(point, goal, secret_mask)
			_awaited = paths.awaited()
			_remember_plan()
	elif guiding and _replan <= 0 and not route.is_empty():
		# Rounding a corner can leave the next straight line a few
		# centimetres inside a rock. Look ahead and go around it.
		_replan = 0.38
		var ahead: Vector2 = point.move_toward(route[0], 2.4)
		if not paths.clear_segment(point, ahead, secret_mask):
			var detour: PackedVector2Array = paths.route(point, goal, secret_mask)
			if not detour.is_empty():
				route = detour
				_awaited = paths.awaited()
				_remember_plan()
	_automatic = guiding
	while not route.is_empty() and route[0].distance_to(point) < 0.11:
		route.remove_at(0)
	if guiding and route.is_empty() and _awaited:
		# Stand at the gate, face the well and ask for this flight.
		velocity = Vector2.ZERO
		paths.machine().call_link(_awaited)
		var centre: Vector2 = _awaited.span.centre - point
		_turn_to(atan2(-centre.x, -centre.y), 4.0, delta)
		return true
	if route.is_empty() or not guiding:
		return false
	var turn: Vector2 = route[0] - point
	var speed: float = (11.0 if highroad else 8.5) * (1.0 - 0.42 * swimming)
	if wind and wind.grants("tailwind"):
		speed *= WindMagic.QUICKEN
	# On a U-turn the camera must come around with the body before the
	# next doorway. Keep moving, but take short steps until facing forward.
	if turn.length() > 1.5 or route.size() > 1:
		var course: float = atan2(-turn.x, -turn.y)
		var behind: float = absf(angle_difference(yaw, course))
		speed *= 1.0 - 0.8 * smoothstep(0.94, 2.2, behind)
	velocity = turn.normalized() * minf(speed, turn.length() / maxf(0.0001, delta))
	var sight: Vector2 = turn
	var look_ahead: float = 1.68 if area & SchoolPaths.INSIDE else 4.25
	if route.size() > 1 and turn.length() < look_ahead:
		var next: Vector2 = route[1] - route[0]
		var offset: float = minf(next.length(), look_ahead - turn.length())
		sight += next.normalized() * offset
	var facing: float = (
		goal_angle if route.size() == 1 and turn.length() < 1.5 else atan2(-sight.x, -sight.y)
	)
	_turn_to(facing, 6.0, delta)
	var target_tilt: float = goal_tilt
	if destination == "yard":
		target_tilt += 0.18 * (1 - smoothstep(0.75, 7.5, point.distance_to(goal)))
	tilt = lerpf(tilt, target_tilt, 1 - exp(-delta * 5))
	return true


## A route continues only after the flight below the hero has stopped.
func _wait_for_flight() -> bool:
	if not _span or not _span.wheel.moving():
		return false
	velocity = Vector2.ZERO
	route.clear()
	_planned_mask = -1
	_replan = 0
	_awaited = null
	for link: StairEngine.Link in paths.machine().links:
		if link.span == _span:
			_awaited = link
	return true


## Whatever stands on a turning flight keeps its place on the steps. The
## camera and the companion travel with the hero instead of catching up.
func _ride(delta: float) -> void:
	var engine: StairEngine = paths.machine()
	var span: StairEngine.Span = engine.span_for(secret_mask) if engine else null
	if span != _span:
		_span = span
		if span:
			_span_angle = span.angle
	if not span:
		if engine and engine.holds(point):
			point = engine.clear_gate(point, floor_y, delta)
		return
	var angle: float = span.angle - _span_angle
	_span_angle = span.angle
	if angle != 0:
		point = span.centre + (point - span.centre).rotated(-angle)
		yaw += angle
		heading += angle
		hero.rotation.y += angle
		velocity = velocity.rotated(-angle)
		boom.turn(span.centre, angle)
		if _pet_mask & span.ride:
			_pet_point = span.centre + (_pet_point - span.centre).rotated(-angle)
			pet.rotation.y += angle
		for i: int in range(_trail.size()):
			_trail[i] = span.centre + (_trail[i] - span.centre).rotated(-angle)
	point = engine.clear_gate(point, floor_y, delta)


func _jump_frame(delta: float) -> void:
	hero.jump = 0
	hero.landing = 0
	if air_time > 0.0:
		# Slow the arc past its apex, where the vertical speed is zero.
		# A spell expiring in mid-air still carries this jump to the ground.
		if _float_down:
			var rise: float = clampf(_spring / 16.8 - air_time, 0, delta)
			air_time += rise + (delta - rise) * 0.52
		else:
			air_time += delta
		jump_height = _takeoff + air_time * (_spring - 8.4 * air_time) - floor_y
		if jump_height <= 0.0:
			jump_height = 0
			air_time = 0
			_recovery = 0
			landed.emit(Vector3(point.x, floor_y, point.y))
		else:
			var speed: float = _spring - 16.8 * air_time
			var impact: float = sqrt(speed * speed + 33.6 * jump_height)
			hero.jump = air_time / (air_time + (speed + impact) / 16.8)
	elif _recovery < 0.2:
		_recovery = minf(_recovery + delta, 0.2)
		var u: float = _recovery / 0.2
		hero.landing = sin(PI * u) * (1.0 - u * 0.45)


func immersion(at: Vector2) -> float:
	if season == "winter" and not highroad:
		if not opening:
			return 0
		return minf(opening.depth(at), paths.immersion(at))
	return paths.immersion(at)


func walk(delta: float) -> void:
	now += delta
	_ride(delta)
	var right: Vector2 = controls.look()
	orbit(right * Vector2(445, 340) * delta)
	var run: bool = controls.held(&"sprint") or controls.stick.length() > 0.87
	var old: Vector2 = point
	var thrown: bool = not _recoil.is_zero_approx()
	var guided: bool = not thrown and guidance(delta)
	if thrown:
		var displacement: Vector2 = _recoil.limit_length(10.0 * delta)
		_recoil -= displacement
		velocity = displacement / maxf(delta, 0.0001)
	elif not guided:
		var step: Vector2 = controls.movement().rotated(-yaw)
		var sprint: float = 10.2 if highroad else 7.35
		var speed: float = (sprint if run else 4.12) * (1.0 - 0.42 * swimming)
		speed *= form_speed(swimming)
		if wind and wind.grants("tailwind"):
			speed *= WindMagic.QUICKEN
		var traction: float = 3.4 if air_time > 0 else 14.0 - 10.43 * skating
		velocity = velocity.lerp(step * speed, 1.0 - exp(-traction * delta))
	var floor_piece: SceneLayout.Shape = paths.surface(point, secret_mask)
	if air_time == 0 and floor_piece and floor_piece.treads > 0:
		# Keep vertical speed manageable on a long or steep flight.
		var grade: float = absf(floor_piece.rise) * floor_piece.units / (floor_piece.extent.y * 2)
		var cap: float = clampf(2.6 / maxf(0.05, grade), 2.65, 4.35)
		velocity = velocity.limit_length(cap)
	var next: Vector2 = point + velocity * delta
	if not guided and not thrown:
		next = paths.align_stride(next, floor_y, velocity, delta)
	# On a slow frame a gust can move a pupil farther than the thickness
	# of a shut door. Sample the step halfway as well, even in mid-jump.
	var long_step: bool = old.distance_squared_to(next) > 0.7 * 0.7
	var halfway: Vector2 = (old + next) * 0.5
	for door: SchoolDoor in doors:
		door.advance(hero.position, delta, velocity)
		if (
			door.blocks(Vector3(next.x, floor_y, next.y))
			or (long_step and door.blocks(Vector3(halfway.x, floor_y, halfway.y)))
		):
			next = old
			velocity = Vector2.ZERO
			long_step = false
	point = paths.slide(point, next - old, secret_mask)
	if thrown and _recoil.is_zero_approx():
		velocity = Vector2.ZERO
	update_location()
	var was_airborne: bool = air_time > 0
	_jump_frame(delta)
	var lake: bool = (area & SchoolPaths.LAKE) != 0
	var depth: float = immersion(point) if lake and air_time == 0 else 0
	var ice: bool = season == "winter" and not highroad and lake and depth <= 0.1
	swimming = lerpf(swimming, depth, 1 - exp(-delta * 12))
	var pace: float = minf(1, old.distance_to(point) / maxf(0.0001, delta * 5.4))
	var glide: float = pace if ice and (run or guided) else 0
	skating = lerpf(skating, glide, 1 - exp(-delta * (5.8 if ice else 15.0)))
	if air_time > 0:
		skating = 0
	hero.pace = lerpf(hero.pace, pace, 1 - exp(-delta * 13))
	hero.swimming = swimming
	hero.glide = skating
	if velocity.length_squared() > 0.05:
		heading = atan2(-velocity.x, -velocity.y)
	if hero.spell > 0.1 and hero.target.is_finite():
		heading = atan2(point.x - hero.target.x, point.y - hero.target.z)
	elif hero.spell <= 0:
		hero.target = Vector3.INF
	hero.rotation = Vector3(0, lerp_angle(hero.rotation.y, heading, 1 - exp(-delta * 16)), 0)
	var deck: float = 0.027 if not ice and area & SchoolPaths.PIER else 0.0
	var drop: float = swimming * (habit().draft + 0.032 * sin(now * 3.1))
	hero.position = Vector3(point.x, floor_y + jump_height + deck - drop, point.y)
	if form:
		_level_paws(delta)
	hero.animate(delta)
	feet.apply(hero, paths, secret_mask, delta)
	var down: bool = was_airborne and air_time == 0
	var strike: int = hero.guise.strike if form else feet.strike
	if not down and strike >= 0 and pace > 0.18 and air_time == 0 and swimming < 0.1:
		footstep.emit(season == "winter" and not ice and paths.snowy(point, secret_mask))
	_follow_pet(delta)
	if season == "winter":
		snow.step(self, down)
	follow(delta)


## Lay the body along a slope or a flight, measured under both pairs of paws.
func _level_paws(delta: float) -> void:
	var guise: HeroForm = hero.guise
	var half: float = HeroForm.SIZE[form].z * 0.27
	var ahead: Vector2 = Vector2(0, -half).rotated(-hero.rotation.y)
	var tilted: float = 0
	if air_time == 0 and swimming < 0.1 and form != "eagle":
		var front: float = paths.height(point + ahead, secret_mask) - floor_y
		var back: float = paths.height(point - ahead, secret_mask) - floor_y
		# A ledge or another storey beside the paws is not a slope.
		if absf(front) < half and absf(back) < half:
			tilted = clampf(atan2(front - back, half * 2), -0.6, 0.6)
	var soft: float = 1 - exp(-delta * 12)
	guise.slope = lerpf(guise.slope, tilted, soft)
	if not guise.gait:
		return
	var tile: SceneLayout.Shape = paths.surface(point, secret_mask)
	for leg: BeastGait.Leg in guise.gait.legs:
		var step: float = 0
		if tile and tile.treads > 0 and air_time == 0:
			var paw: Vector2 = SchoolPaths.flat(hero.basis * leg.home) + point
			step = tile.step_surface(paw) - tile.level(paw)
		leg.step = lerpf(leg.step, step, soft)


func _pet_goal() -> Vector2:
	for offset: Vector2 in PET_SPOTS:
		var next: Vector2 = point + offset.rotated(-yaw)
		if paths.clear_segment(point, next, secret_mask):
			return next
	return point


func _follow_pet(delta: float) -> void:
	if not pet.visible:
		return
	var aim: Vector2 = _pet_goal()
	if paths.clear_segment(_pet_point, aim, _pet_mask):
		_trail.clear()
	else:
		if _trail.is_empty() or _trail[-1].distance_to(point) > 0.26:
			_trail.append(point)
		while _trail.size() > 1 and paths.clear_segment(_pet_point, _trail[1], _pet_mask):
			_trail.pop_front()
		aim = _trail[0]
	var gap: float = aim.distance_to(_pet_point)
	_pet_speed = lerpf(_pet_speed, minf(11.9, maxf(0, gap - 0.09) * 4.19), 1 - exp(-delta * 13.8))
	var old: Vector2 = _pet_point
	var delta_point: Vector2 = _pet_point.direction_to(aim) * minf(_pet_speed * delta, gap)
	_pet_point = paths.slide(old, delta_point, _pet_mask)
	if _pet_point.distance_to(point) > 9.0:
		_pet_point = _pet_goal()
		_pet_mask = secret_mask
		_trail.clear()
	# On the stairs a companion can still be one storey behind the hero.
	_pet_mask = paths.settle(
		_pet_point, secret_mask & ~StairEngine.TRANSIENT | _pet_mask & StairEngine.TRANSIENT
	)
	var moved: Vector2 = _pet_point - old
	if moved.length_squared() > 0.000001:
		pet.rotation.y = lerp_angle(
			pet.rotation.y, atan2(-moved.x, -moved.y), 1 - exp(-delta * 9.3)
		)
	pet.position = paths.ground(_pet_point, _pet_mask)
	pet.pace = minf(1, moved.length() / maxf(0.001, delta * 4.5))
	pet.swimming = immersion(_pet_point)
	pet.position.y -= 0.24 * pet.swimming
	pet.animate(delta)


func field_of_view() -> float:
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	return clampf(rad_to_deg(2.0 * atan(0.399 / aspect)), 64, 96) if aspect < 1.17 else 56.0


func follow(delta: float) -> void:
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	var floor_piece: SceneLayout.Shape = paths.surface(point, secret_mask)
	var bridge: bool = floor_piece != null and floor_piece.open_sides
	var upper: bool = (area & SchoolPaths.INSIDE) != 0
	var shoulder: float = 0.27 if upper or bridge else (1.42 if aspect > 1.17 else 0.5)
	var pivot: Vector3 = Vector3(point.x, floor_y + 1.63 + jump_height - swimming * 0.61, point.y)
	# A mouse is seen from its own height. The lens comes down and closer.
	# Over the lake it stays clear of the waves.
	var low: float = minf(hero.guise.crouch, 1.21 - 0.61 * swimming)
	pivot.y -= low
	if session.ledger.duo:
		var apart: float = smoothstep(
			2.1, 6.6, point.distance_to(SchoolPaths.flat(paths.spawns[0]))
		)
		shoulder = lerpf(-0.7 if save.player else 0.7, shoulder, apart)
	var reach: float = (distance + hero.pace * hero.pace * 0.58) * hero.guise.closeness
	shoulder *= hero.guise.closeness
	var cover: SceneLayout.Shape = paths.layout_at(point).approaching(point, floor_y, secret_mask)
	var settling: float = 0
	var lift: float = -0.1 if bridge else 0.0
	var side: float = floor_piece.side_view(point, yaw) if bridge else 0.0
	if cover:
		settling = cover.focus_at(point)
		lift = settling * cover.camera_lift
		reach = lerpf(reach, minf(distance, cover.camera_reach), settling)
	elif upper and floor_piece:
		var clearance: float = floor_piece.clearance_inside(point)
		var inward: float = smoothstep(0, 1.65, clearance)
		var offset_limit: float = 2.4 if aspect > 1.17 else 0.5
		shoulder = lerpf(shoulder, minf(offset_limit, floor_piece.camera_shoulder), inward)
		lift += inward * floor_piece.camera_lift
		if floor_piece.camera_reach > 0:
			reach = lerpf(
				reach, minf(reach, floor_piece.camera_reach), smoothstep(0, 0.75, clearance)
			)
	var offset: Vector2 = Vector2(shoulder, reach * cos(tilt)).rotated(-yaw)
	var eye: Vector3 = Vector3(point.x + offset.x, floor_y + 2.16, point.y + offset.y)
	eye.y += jump_height * 0.21 - swimming * 0.53 - sin(tilt) * (reach - 1)
	eye.y += lift - low * 0.86
	eye = paths.align_eye(eye, hero.position, yaw)
	if cover:
		eye = cover.keep_inside(eye, point)
	if paths.zone(point, secret_mask) == "station_stair":
		eye.y += clampf(paths.height(SchoolPaths.flat(eye), secret_mask) - floor_y, 0, 3.21)
	boom.follow(self, pivot, eye, reach, delta, settling, side)
