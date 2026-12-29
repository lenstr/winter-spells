class_name ReefArena
extends RefCounted

## This view drives the same articulated model for rendering, pointer hits
## and the gamepad reticle. An encounter never moves the other camera.
var cave: MoonGrotto
var zone: EncounterZone
var fight: ReefFight
var picked: int = 0
var aimed: bool = false
var won_age: float = 0
var _stage: Stage
var _lens: Camera3D
var _start: Transform3D
var _last: Transform3D
var _escape: Transform3D
var _glint: Glints
var _warning: OmniLight3D
var _leaving: bool = false
var _stick: float = 0


func _init(world: Stage, root: MoonGrotto) -> void:
	_stage = world
	_lens = world.camera
	cave = root
	_glint = Glints.new()
	_glint.setup(3, 1.94, 0.05)
	cave.add_child(_glint)
	_warning = OmniLight3D.new()
	_warning.light_color = Color("ff713b")
	_warning.omni_range = 6
	_warning.light_energy = 0
	cave.add_child(_warning)


func start(event: EncounterZone) -> void:
	stop()
	zone = event
	_start = _lens.global_transform
	_last = _start
	picked = 0
	aimed = _stage.traveller.controls.device >= 0
	_stick = 0
	fight = ReefFight.new(zone == cave.shark_area, event.warning_time)
	_stage.traveller.cancel()
	_stage.traveller.controls.clear()


func stop() -> void:
	if zone:
		zone.clear()
	fight = null
	zone = null
	won_age = 0
	_leaving = false
	_glint.hide()
	_warning.light_energy = 0


func cycle(direction: int) -> void:
	aimed = true
	if not fight or fight.shark or fight.shield <= 0:
		return
	for i: int in range(fight.energy.size()):
		picked = posmod(picked + direction, fight.energy.size())
		if fight.energy[picked] > 0:
			return


func aim() -> Vector3:
	if not fight or fight.hidden or not zone.actors[picked].visible:
		return Vector3.INF
	return zone.actors[picked].aim()


func _shoot(index: int, at: Vector3) -> bool:
	if not fight:
		return false
	var parry: bool = fight.warning and index == fight.attacker
	if fight.age < 0.42 or not fight.strike(index):
		return false
	picked = index
	_stage.effects.cast(_stage.traveller.hero, at, Conjuring.BLUE, Callable(), 0.165)
	_stage.sound.play("wand", 0.86, 1.04 + index * 0.12)
	if parry:
		_stage.sound.play("bell", 0.47, 1.41)
	if fight.energy[picked] == 0 and not fight.won:
		cycle(1)
	return true


func fire_at(index: int = -1) -> bool:
	if not fight:
		return false
	if index < 0:
		index = picked
	if index >= zone.actors.size() or not zone.actors[index].visible:
		return false
	return _shoot(index, zone.actors[index].aim())


func click(cursor: Vector2) -> bool:
	if not fight or fight.hidden or fight.age < 0.42 or fight.shield <= 0:
		return false
	var eye: Vector3 = _lens.project_ray_origin(cursor)
	var ray: Vector3 = _lens.project_ray_normal(cursor)
	var distance: float = INF
	var closest: Vector3 = Vector3.INF
	var index: int = -1
	for i: int in range(zone.actors.size()):
		if not fight.energy[i]:
			continue
		var point: Vector3 = zone.actors[i].intersect(eye, ray)
		if not point.is_finite():
			continue
		var gap: float = eye.distance_squared_to(point)
		if gap < distance:
			distance = gap
			closest = point
			index = i
	return index >= 0 and _shoot(index, closest)


func _frame() -> void:
	var aspect: float = _lens.get_viewport().get_visible_rect().size.aspect()
	var eye: Vector3 = zone.narrow.global_position if aspect < 0.92 else zone.wide.global_position
	eye.y += fight.hurt * 0.086 * sin(fight.age * 39)
	var focus: Vector3 = zone.focus.global_position
	var finish: Transform3D = Transform3D(Basis.IDENTITY, eye).looking_at(focus)
	var weight: float = School.smooth(0, zone.arrival_time, fight.age)
	_lens.global_transform = _start.interpolate_with(finish, weight)
	_last = _lens.global_transform


func _shark(actor: ReefFoe) -> float:
	var seconds: float = fight.elapsed
	var even: bool = fight.cycle % 2 == 0
	var from: WorldAnchor = cave.left if even else cave.right
	var to: WorldAnchor = cave.right if even else cave.left
	var home: Vector3 = zone.to_local(from.global_position)
	var end: Vector3 = zone.to_local(to.global_position)
	var appear: float = smoothstep(1.31, 2.4, seconds)
	var leave: float = smoothstep(fight.impact + 0.12, fight.period - 0.21, seconds)
	var walk: float = smoothstep(1.76, fight.impact - 0.36, seconds)
	var effort: float = smoothstep(fight.impact - fight.lead, fight.impact - 0.51, seconds)
	var middle: Vector3 = zone.to_local(zone.station.global_position)
	var rest: Vector3 = actor.position
	var next: Vector3 = rest
	next.x = lerpf(home.x, rest.x + (1.7 if even else -1.7), walk)
	next.x = lerpf(lerpf(next.x, middle.x, fight.charge), end.x, leave)
	# Approach above the hat. On a portrait screen a direct dive to
	# head height hides the shark's face behind the pupil at impact.
	next.y += 0.39 * sin(seconds * 2.17) + 1.36 * fight.charge
	next.z = lerpf(lerpf(home.z, rest.z, appear), end.z, leave) + fight.charge * 5.27
	actor.rig.position = actor.transform.affine_inverse() * next
	var yaw: float = (1 if even else -1) * (1.12 * appear * (1 - effort) + 2.57 * leave)
	var bank: float = (0.18 if even else -0.18) * sin(PI * effort)
	actor.rig.rotation = Vector3(0.07 * sin(seconds * 2.4) + 0.1 * fight.charge, yaw, bank)
	return minf(appear, 1 - leave)


func _crab(actor: ReefFoe, index: int) -> void:
	var t: float = fight.elapsed + fight.cycle * fight.period
	var charge: float = fight.charge if index == fight.attacker else 0
	var aspect: float = _lens.get_viewport().get_visible_rect().size.aspect()
	var spread: float = lerpf(2.57 / 3.54, 1, smoothstep(0.64, 1.24, aspect))
	var x: float = actor.position.x * spread + 0.47 * sin(t * 1.42 + index)
	var target: Vector3 = actor.position
	target.x = lerpf(x, zone.station.position.x, charge)
	target.y += 0.31 * sin(t * 1.95 + index * 2) + 0.72 * charge
	target.z += 0.59 * cos(t * 1.65 + index) + charge * 4.29
	actor.rig.position = actor.transform.affine_inverse() * target
	actor.rig.rotation = Vector3(0.09 * sin(t * 2.1), -x * 0.092, 0.09 * sin(t * 2.6 + index))


func _pose(index: int, t: float) -> void:
	var creature: ReefFoe = zone.actors[index]
	var strength: float = fight.hit[index]
	var alive: bool = fight.energy[index] > 0
	creature.visible = not fight.hidden and (alive or strength > 0.01)
	if not creature.visible:
		return
	var span: float = 1.0
	if fight.shark:
		span = _shark(creature)
	else:
		_crab(creature, index)
	creature.rig.position.z -= strength * 0.46
	creature.rig.rotation.z += sin(strength * PI) * 0.27
	creature.rig.scale = Vector3.ONE * maxf(0.001, span * (1.0 if alive else strength))
	var attacker: bool = index == fight.attacker
	var threat: bool = attacker and fight.warning
	var windup: float = fight.charge if attacker else 0.0
	if threat:
		var start: float = fight.impact - fight.lead
		windup = maxf(windup, smoothstep(start, start + 0.18, fight.elapsed))
	creature.animate(t, windup, strength)
	if threat:
		var point: Vector3 = cave.to_local(creature.aim())
		var back: float = 1.15 if fight.shark else 0.38
		var colour: Color = Color(1.0, 0.167, 0.054, 0.83 + 0.17 * sin(16 * t))
		_glint.put(point - Vector3.BACK * back, 5.8 if fight.shark else 4.75, colour)
		_warning.position = point + Vector3.BACK * 1.67
		_warning.light_energy = 4.61 + 2.67 * sin(t * 14)


func advance(delta: float, t: float) -> void:
	_warning.light_energy = 0
	_glint.hide()
	if not fight:
		return
	var horizontal: float = _stage.traveller.controls.analog.x
	if absf(horizontal) > 0.52 and absf(_stick) < 0.4:
		cycle(signi(roundi(horizontal)))
	_stick = horizontal
	var shield: int = fight.shield
	fight.advance(delta)
	if fight.shield < shield:
		_stage.sound.play("wand", 0.71, 0.57)
	_frame()
	_glint.begin()
	for i: int in range(zone.actors.size()):
		_pose(i, t)
	_glint.end()
	_glint.visible = fight.warning


func victory() -> void:
	won_age = 0
	_escape = zone.actors[0].rig.global_transform
	fight = null
	_warning.light_energy = 0
	_glint.hide()
	_leaving = true


func finish(delta: float, t: float) -> void:
	if not _leaving:
		return
	var large: bool = zone == cave.shark_area
	won_age += delta
	var progress: float = won_age / (1.4 if large else 0.62)
	if progress >= 1:
		stop()
		return
	var blend: float = smoothstep(0.14, 1.0, progress)
	_lens.global_transform = _last.interpolate_with(_lens.global_transform, blend)
	if large:
		var shark: ReefFoe = zone.actors[0]
		var side: float = zone.to_local(_escape.origin).x
		var target: Vector3 = cave.right.global_position if side > 0 else cave.left.global_position
		target -= zone.global_basis.z * 3.8
		var turn: Transform3D = Transform3D(Basis.IDENTITY, _escape.origin).looking_at(
			target, Vector3.UP, true
		)
		var pose: Transform3D = _escape.interpolate_with(turn, smoothstep(0, 0.4, progress))
		pose.origin = _escape.origin.lerp(target, smoothstep(0.06, 1, progress))
		pose.basis = pose.basis.orthonormalized().scaled(
			Vector3.ONE * maxf(0.001, 1 - smoothstep(0.51, 1.0, progress))
		)
		shark.rig.global_transform = pose
		shark.show()
		shark.animate(t * 1.65, 0, 1 - smoothstep(0, 0.4, progress))
	else:
		for foe: ReefFoe in zone.actors:
			if foe.visible:
				foe.rig.position.y -= delta * 2.8
				foe.rig.scale = Vector3.ONE * maxf(0.001, 1 - progress)
