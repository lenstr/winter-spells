class_name TownTrip
extends RefCounted

## Each camera has its own visit and time base. The other player can still
## explore the town, pause or board a different vehicle while this one runs.
const BOARDING: float = 1.85
const RAMP: float = 2.24
var route: TourRoute
var active: bool = false
var elapsed: float = 0
var wake: SeaWake
var _walker: Traveller
var _camera: Camera3D
var _landing: Vector3
var _heading: float
var _eye: Transform3D
var _view_angle: float
var _striding: float = 0
var _partner_craft: Node3D


func _init(site: TourRoute, walker: Traveller, sea: Tide) -> void:
	route = site
	_walker = walker
	_camera = walker.camera
	if sea and route.journey == TourRoute.Journey.LAUNCH:
		wake = SeaWake.new()
		route.add_child(wake)
		wake.setup(route, sea)


func hint() -> String:
	if active:
		return route.leave_text
	if route.arrival and route.entry and route.entry.contains(_walker.hero.position):
		return route.entry.caption
	return ""


func board() -> void:
	if active or not route or hint().is_empty():
		return
	_heading = route.arrival.global_rotation.y
	_landing = route.arrival.global_position
	_walker.restore()
	_walker.cancel()
	_walker.velocity = Vector2.ZERO
	_walker.air_time = 0
	_walker.hero.target = Vector3.INF
	_walker.hero.jump = 0
	_walker.location = route.subtitle
	_eye = _camera.global_transform
	_view_angle = _camera.fov
	active = true
	elapsed = 0


func return_home() -> void:
	if not active:
		return
	active = false
	elapsed = route.duration
	route.sample(0, 0)
	_walker.place(SchoolPaths.flat(_landing), _heading)
	_walker.hero.pace = 0
	_walker.pet.pace = 0
	_walker.pet.rotation.x = 0
	_walker.pet.rotation.z = 0
	if wake:
		wake.reset()


func advance(delta: float) -> void:
	if not active:
		return
	elapsed = minf(elapsed + delta, route.duration)
	if elapsed >= route.duration:
		return_home()
		return
	var start: float = _smooth(elapsed, 0, 0.76)
	_camera.fov = lerpf(_view_angle, _walker.field_of_view(), start)
	match route.journey:
		TourRoute.Journey.BALLOON:
			_fly()
		TourRoute.Journey.LAUNCH:
			_sail()
	_camera.global_transform = _eye.interpolate_with(_camera.global_transform, start)
	_walker.hero.pace = _striding
	_walker.pet.pace = _striding
	_walker.hero.animate(delta)
	_walker.pet.animate(delta)


func _fly() -> void:
	var t: float = elapsed / route.duration
	var progress: float = t - sin(t * TAU) / TAU
	route.sample(progress)
	route.transport.art.position.y = 0
	var passenger: Vector3 = route.hero.global_position
	var orientation: Basis = route.global_basis
	var lift: float = smoothstep(1, 19, route.transport.position.y + route.position.y)
	var angle: float = sin(t * TAU) * 1.48
	var radius: float = (7.8 + lift * 8.6) * _zoom()
	var eye: Vector3 = Vector3(-sin(angle) * radius, 4 + lift * 6.8, -cos(angle) * radius)
	var on_board: float = _smooth(minf(elapsed, route.duration - elapsed), 0, 0.84)
	_walker.hero.position = _landing.lerp(passenger, on_board)
	_walker.hero.position.y += 0.53 * sin(on_board * PI)
	_walker.hero.rotation.y = lerp_angle(_heading, route.hero.global_rotation.y, on_board)
	_walker.pet.position = (_landing + orientation * Vector3.RIGHT).lerp(
		route.pet.global_position, on_board
	)
	_walker.pet.position.y += 0.93 * sin(on_board * PI)
	_walker.pet.rotation.y = route.hero.global_rotation.y - 0.87
	_striding = sin(on_board * PI)
	_camera.position = passenger + orientation * eye
	_camera.look_at(passenger + Vector3.UP * (3.8 - lift * 0.7))


func _sail() -> void:
	var passage: float = route.duration - BOARDING * 2
	var t: float = clampf(elapsed - BOARDING, 0, passage)
	var ramp: float = minf(RAMP, passage * 0.48)
	var speed: float = minf(1, minf(t, passage - t) / ramp)
	var progress: float = _distance(t, passage, ramp)
	var steering: float = smoothstep(0, 1.32, t) * smoothstep(0, 1.32, passage - t)
	var riding: float = (
		_smooth(elapsed, 0, BOARDING) - _smooth(elapsed, route.duration - BOARDING, route.duration)
	)
	var wave: float = elapsed * 2.18
	var lean: Vector3 = Vector3(
		0.023 * cos(wave) * riding - 0.017 * speed,
		0.058 * sin(wave) * riding,
		0.037 * sin(wave * 0.78) * riding
	)
	route.sample(progress, steering, lean)
	_cross_deck(riding, lean)
	_film_launch(progress, speed)
	if wake:
		wake.trace(route, elapsed, speed)


func _cross_deck(riding: float, lean: Vector3) -> void:
	_walker.hero.position = _landing.lerp(route.hero.global_position, riding)
	_walker.hero.position.y += 0.71 * pow(sin(riding * PI), 2)
	var walking_back: float = -1 if elapsed < route.duration * 0.5 else 1
	var across: float = (1 - _smooth(riding, 0.66, 1)) * _smooth(riding, 0, 0.12)
	var angle: float = route.transport.global_rotation.y + walking_back * PI * 0.5 * across
	_walker.hero.rotation = Vector3(lean.x, angle, lean.z)
	_striding = sin(PI * riding) * 0.95
	var pet: float = (
		_smooth(elapsed, 0.32, BOARDING)
		- _smooth(elapsed, route.duration - BOARDING + 0.29, route.duration)
	)
	var ashore: Vector3 = _landing + route.global_basis * Vector3(-0.81, 0, 0.58)
	_walker.pet.position = ashore.lerp(route.pet.global_position, pet)
	_walker.pet.position += (
		route.global_basis * Vector3(0, 0.93 * pow(sin(pet * PI), 2), 0.76 * sin(pet * PI))
	)
	_walker.pet.rotation = Vector3(lean.x, angle + 0.19, lean.z)


func _film_launch(progress: float, speed: float) -> void:
	var lighthouse: float = (
		smoothstep(0.126, 0.212, progress) * (1 - smoothstep(0.242, 0.313, progress))
	)
	var blend: float = (
		_smooth(elapsed, 0, BOARDING + 0.29) * _smooth(route.duration - elapsed, 0, BOARDING + 0.18)
	)
	var curve: Curve3D = route.view.curve
	var offset: Vector3 = curve.samplef(progress * (curve.point_count - 1))
	var eye: Vector3 = route.transport.global_position + route.view.global_basis * offset * _zoom()
	var aim: Vector3 = (
		route.transport.global_position
		+ (
			route.global_basis
			* (
				route.direction * 1.28 * speed
				+ Vector3(0, 0.97 + 7.74 * lighthouse, 2 * lighthouse)
			)
		)
	)
	var ashore: Vector3 = _landing + route.global_basis * Vector3(0, 2.46, 4.85)
	_camera.position = ashore.lerp(eye, blend)
	_camera.look_at((_landing + Vector3.UP * 1.1).lerp(aim, blend))


func _zoom() -> float:
	var aspect: float = _camera.get_viewport().get_visible_rect().size.aspect()
	return clampf(1.09 / aspect, 1, 1.28)


func mirror(other: TownTrip, show_partner: bool) -> void:
	var needed: bool = (
		show_partner and other and other.active and route.journey == other.route.journey
	)
	if needed and _partner_craft == null:
		_partner_craft = route.transport.pack.make(route.transport.model)
		route.add_child(_partner_craft)
	if _partner_craft:
		if needed:
			_partner_craft.global_transform = other.route.transport.global_transform
			needed = (
				_partner_craft.global_position.distance_to(route.transport.global_position) > 3.4
			)
		_partner_craft.visible = needed


static func _smooth(value: float, start: float, end: float) -> float:
	var t: float = clampf((value - start) / (end - start), 0, 1)
	return t * t * t * (t * (t * 6 - 15) + 10)


static func _distance(t: float, passage: float, ramp: float) -> float:
	var pace: float = 1.0 / (passage - ramp)
	if t < ramp:
		return pace * t * t / (2 * ramp)
	if t > passage - ramp:
		return 1 - pace * (passage - t) * (passage - t) / (2 * ramp)
	return pace * (t - ramp * 0.5)
