class_name SevenLights
extends Node3D

## Three players in a short performance. The normal traveller and camera state
## are kept intact so that a skip and a complete showing restore the same view.
signal finished

const DURATION: float = 14.75
const TAIL: int = 69
const TURN: Array[float] = [-0.57, 0.68, 0.281]
var pending: bool = false
var active: bool = false
var elapsed: float = 0
var cast: Array[SchoolActor] = []
var tips: PackedVector3Array = []
var emitted: int = 0
var set_design: FinaleStage
var _world: Stage
var _view: Transform3D
var _field: float
var _leads: Glints
var _tail: Glints
var _mist: Glints
var _power: PackedFloat32Array = []
var _first: Vector3
var _goal: Vector2
var _rest: Vector3
var _illuminators: Array[OmniLight3D] = []
var _audience: Array[SchoolActor] = []
var _actor_visible: bool
var _pet_visible: bool
var _wand_visible: bool


func setup(world: Stage) -> void:
	_world = world
	set_design = world.court.get_node_or_null("Finale") as FinaleStage
	hide()


func request(player: PlayerScreen) -> void:
	if not player.save.has_all() or not set_design:
		return
	if _world.depths.active or _world.rail.riding() or _world.flight.active:
		player.command("close")
		player.ui.toast("Посмотреть финал можно на земле, во дворе замка.")
		return
	var site: Dictionary = player.context.paths.site("yard")
	if site.is_empty():
		return
	_goal = SchoolPaths.flat(School.point(site))
	player.command("close")
	if _world.traveller.point.distance_to(_goal) > 0.92:
		player.go_to("yard", "Семь огней", site)
	else:
		_world.traveller.cancel()
	pending = true


func on_approach() -> void:
	if not pending:
		return
	var walker: Traveller = _world.traveller
	if _world.rail.place != RailJourney.Place.GROUNDS:
		return
	if walker.destination:
		if walker.destination != "yard":
			pending = false
		return
	if walker.air_time > 0:
		return
	pending = false
	if walker.point.distance_to(_goal) < 0.93 and not _world.flight.active:
		_begin()


func _batch(capacity: int, power: float, stars: float) -> Glints:
	var batch: Glints = Glints.new()
	batch.setup(capacity, power, stars)
	add_child(batch)
	return batch


func _prepare() -> void:
	if _tail:
		return
	_leads = _batch(10, 1.29, 1.34)
	_mist = _batch(10, 0.93, 0)
	_tail = _batch(7 * TAIL, 1.28, 0.28)
	for step: int in range(TAIL):
		_power.append(pow(1.0 - float(step) / TAIL, 2.4))
	for index: int in range(set_design.actors.size()):
		var actor: SchoolActor = SchoolActor.new()
		actor.name = "Soloist%d" % (index + 1)
		add_child(actor)
		cast.append(actor)
		tips.append(Vector3.ZERO)
		var light: OmniLight3D = OmniLight3D.new()
		light.omni_range = 3.36
		light.omni_attenuation = 0.89
		light.light_color = Color("ffca9d")
		light.light_energy = 0.0
		add_child(light)
		_illuminators.append(light)


func _begin() -> void:
	_prepare()
	active = true
	elapsed = 0
	emitted = 0
	_view = _world.camera.transform
	_field = _world.camera.fov
	var walker: Traveller = _world.traveller
	walker.controls.clear()
	walker.restore()
	walker.cancel()
	walker.velocity = Vector2.ZERO
	_actor_visible = walker.hero.visible
	_pet_visible = walker.pet.visible
	_wand_visible = _world.effects.show_wand
	walker.hero.hide()
	walker.pet.hide()
	_world.effects.show_wand = false
	if _world.partner:
		_world.partner.hide()
		_world.partner_pet.hide()
	for person: SchoolActor in _world.people:
		if (
			person.visible
			and person.global_position.distance_to(set_design.actors[2].global_position) < 6.7
		):
			_audience.append(person)
			person.hide()
	_first = set_design.orbit.global_position
	_rest = set_design.ring.global_position
	var role: Progress = Progress.decode(_world.save.encode(), _world.save.player)
	for index: int in range(cast.size()):
		role.hero = index
		var actor: SchoolActor = cast[index]
		actor.outfit(role, walker.season)
		actor.offset = 0.67 * index
		actor.time = _world.time
		actor.target = _first
		actor.spell = 0
		actor.global_transform = set_design.actors[index].global_transform
	for star: Node3D in _world.stars:
		star.hide()
	show()
	_world.sound.play("lift", 0.58, 0.86)
	advance(0)


func stop() -> void:
	if not active:
		return
	active = false
	hide()
	_world.lens.hide()
	for person: SchoolActor in _audience:
		person.show()
	_audience.clear()
	_world.camera.transform = _view
	_world.camera.fov = _field
	_world.traveller.hero.visible = _actor_visible
	_world.traveller.pet.visible = _pet_visible
	_world.effects.show_wand = _wand_visible
	_world.traveller.controls.clear()
	_world._update_stars()
	_world.contact.update(_world)
	finished.emit()


static func smoother_step(from: float, to: float, value: float) -> float:
	var x: float = clampf((value - from) / (to - from), 0.0, 1.0)
	return x * x * x * (x * (x * 6.0 - 15.0) + 10.0)


func _frame() -> void:
	var camera: Camera3D = _world.camera
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	var portrait: bool = aspect < 0.92
	var base: float = set_design.vertical_fov
	if aspect < 1.17:
		base = clampf(rad_to_deg(2 * atan(0.399 / aspect)), 64, 96)
	var zoom: float
	var centre: Vector3
	var eye: Vector3
	if elapsed < 2.592:
		var pan: float = smoother_step(0, 2.6, elapsed)
		eye = set_design.start.global_position.lerp(set_design.approach.global_position, pan)
		centre = set_design.face.global_position.lerp(set_design.eyes.global_position, pan)
		zoom = 1.31 if portrait else 1.074
	else:
		var reveal: float = smoother_step(2.592, 7.51, elapsed)
		var lift: float = smoother_step(7.3, 14.73, elapsed)
		eye = set_design.wide.global_position.lerp(set_design.arc.global_position, reveal)
		eye += (set_design.tower.global_position - set_design.arc.global_position) * lift
		if portrait:
			var side: Vector3 = set_design.global_basis.x.normalized()
			var offset: float = side.dot(eye - set_design.arc.global_position)
			eye -= side * 0.69 * offset
		centre = set_design.group.global_position.lerp(set_design.wands.global_position, reveal)
		centre += (set_design.clock.global_position - set_design.wands.global_position) * lift
		zoom = 0.86 if portrait else 1 + lift * 0.17
	camera.fov = rad_to_deg(2 * atan(tan(deg_to_rad(base) * 0.5) / zoom))
	camera.look_at_from_position(eye, centre)
	if not _world.save.economy and elapsed < 2.592:
		_world.lens.focus(eye.distance_to(centre), 1.04)
	else:
		_world.lens.hide()


func _performer(index: int, delta: float) -> void:
	var role: SchoolActor = cast[index]
	var cue: float = elapsed - 0.236 * index
	var lift: float = smoother_step(2.086, 3.33, cue) * (1 - smoothstep(8.77, 10.3, cue))
	var shift: float = 1 - smoother_step(1.31, 2.76, cue)
	role.global_basis = (
		set_design.actors[index].global_basis * Basis(Vector3.UP, TURN[index] * shift)
	)
	var glance: float = smoother_step(1.6, 3.54, cue)
	role.target = set_design.approach.global_position.lerp(_first, glance)
	role.spell = lift / 6.0 + delta
	role.animate(delta)
	var at: Vector3 = role.joint(&"arm_1_tip")
	tips[index] = at
	var light: OmniLight3D = _illuminators[index]
	var face: Vector3 = role.global_position + role.global_basis * Vector3(0, 1.76, -1.47)
	light.global_position = face.lerp(at, 0.28 + 0.72 * lift)
	light.light_energy = (0.59 + lift * 0.52) * (1 - smoothstep(7.1, 10.6, elapsed))
	_mist.put(at, 0.39 + lift * 0.41, Color("ffc653"))
	_leads.put(at, 0.32 + lift * (0.317 + 0.06 * sin(elapsed * 13)), Color("ffecb2"))


func _shoot(index: int, start: float) -> void:
	if elapsed <= start or elapsed >= 12.5:
		return
	var origin: Vector3 = tips[index % 3]
	var turn: float = TAU * (index / 7.0 + 0.25)
	var destination: Vector3 = _rest + set_design.ring.global_basis * set_design.ring_point(index)
	var size_now: float = (
		(0.684 + 0.13 * sin(elapsed * 5.13 + turn) + 1.4 * smoothstep(8.2, 10.38, elapsed))
		* (1 - smoothstep(11.76, 12.5, elapsed))
	)
	var tint: Color = (
		set_design.colours[index] if index < set_design.colours.size() else Color("ffcf56")
	)
	var basis_now: Basis = set_design.orbit.global_basis
	for step: int in range(TAIL):
		var age: float = maxf(0, elapsed - start - step * (0.542 / TAIL))
		var orbit: float = smoother_step(0.01, 2.09, age)
		var release: float = smoother_step(8.52, 12.41, age + start)
		var angle: float = turn + 0.48 * (age + start) - 0.936 * sin(0.7 * age)
		var radius: float = 2.066 + 0.57 * sin(age * 2.7) + release * 2.92
		var loop: Vector3 = Vector3(
			radius * cos(angle), 1.12 * orbit + radius * sin(angle), 1.21 * sin(angle * 2.23)
		)
		var at: Vector3 = origin.lerp(_first + basis_now * loop, orbit).lerp(destination, release)
		if step == 0:
			_leads.put(at, size_now * 1.41, tint)
			_mist.put(at, size_now * 2.42, Color(tint, 0.74))
		_tail.put(at, size_now * 0.417, Color(tint, _power[step]))


func _music(before: float) -> void:
	if before < 2.634 and elapsed >= 2.634:
		_world.sound.play("wand", 0.58, 0.92)
	for index: int in range(7):
		var start: float = 3.15 + index * 0.238
		if before < start and elapsed >= start:
			emitted += 1
			_world.sound.play("star", 0.455, 0.94 + index * 0.088)
	if before < 8.63 and elapsed >= 8.63:
		_world.sound.play("lift", 0.58, 0.968)
	if before < 11.62 and elapsed >= 11.62:
		_world.sound.play("seal")
		_world.sound.play("fireworks", 0.58, 0.97)


func advance(delta: float) -> void:
	var before: float = elapsed
	elapsed += delta
	_music(before)
	_mist.begin()
	_leads.begin()
	_tail.begin()
	for index: int in range(cast.size()):
		_performer(index, delta)
	for index: int in range(7):
		_shoot(index, 3.15 + index * 0.238)
	_mist.end()
	_leads.end()
	_tail.end()
	_frame()
	if elapsed >= DURATION:
		stop()
