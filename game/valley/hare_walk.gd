class_name HareWalk
extends RefCounted

var site: HareHome
var home: Vector2
var point: Vector2
var jumping: bool = false
var startled: bool = false
var hops: int = 0
var _from: Vector2
var _to: Vector2
var _yaw: float
var _phase: float
var _age: float = 0
var _delay: float = 0
var _pattern: int
var _paths: SchoolPaths
var _meadow: SchoolTrigger
var _gardens: Array[SchoolTrigger] = []
var _safe: bool = false
var _elapsed: float = 0


func _init(
	origin: HareHome, paths: SchoolPaths, territory: SchoolTrigger, exclusions: Array[SchoolTrigger]
) -> void:
	site = origin
	_paths = paths
	_meadow = territory
	_gardens = exclusions
	_pattern = origin.pattern
	# The first draw is the original scale, now editable on the home.
	_next()
	_delay = 1.2 + _next() * 3.2
	_yaw = _next() * TAU + origin.global_rotation.y
	_phase = _next() * TAU
	var start: Vector2 = SchoolPaths.flat(origin.global_position)
	home = start
	for i: int in range(24):
		if dry(home):
			_safe = true
			break
		home = start + Vector2(sin(i * 1.1), cos(i * 1.1)) * i * 0.16
	point = home


func _next() -> float:
	_pattern = (_pattern * 1664525 + 1013904223) & 0xffffffff
	return _pattern / 4294967296.0


func dry(at: Vector2) -> bool:
	var land: Vector3 = _paths.ground(at)
	if _meadow and not _meadow.contains(land):
		return false
	if not _paths.can_step(at) or _paths.layout.blocked(at, land.y, false, 0.14):
		return false
	for water: LakeSurface.Basin in _paths.lakes:
		if water.on_pier(at) or ((water.origin * at) / Vector2(18, 14)).length_squared() <= 1:
			return false
	for bed: SchoolTrigger in _gardens:
		if bed.contains(land):
			return false
	return true


func _choose(hero: Vector2) -> void:
	var direction: Vector2
	if startled:
		direction = point - hero
	elif point.distance_to(home) > site.home_radius * 0.588:
		direction = home - point
	var heading: float = (
		atan2(direction.x, direction.y) if not direction.is_zero_approx() else _next() * TAU
	)
	for i: int in range(7):
		var angle: float = heading + (_next() - 0.5) * (0.81 + i * 0.51)
		var step: float = 1.64 if startled else 0.76 + _next() * 0.57
		_from = point
		_to = point + Vector2(sin(angle), cos(angle)) * step
		if _to.distance_to(home) > site.home_radius or _to.distance_to(hero) < 1.17:
			continue
		if not dry(_to) or not dry(_from.lerp(_to, 0.5)):
			continue
		if not _paths.clear_segment(_from, _to):
			continue
		_yaw = angle + PI
		jumping = true
		_age = 0
		hops += 1
		return
	_delay = 0.25


func advance(time: float, delta: float, hero: Vector3, colour: String) -> void:
	# Most hares are outside the current meadow. Skip the terrain lookup
	# when horizontal distance alone already exceeds the visibility limit.
	var gap: float = SchoolPaths.flat(hero).distance_squared_to(point)
	# Keep jumps smooth near the camera. Spend less time on distant poses
	# while preserving their elapsed time and immediate changes of coat.
	if PhoneGraphics.enabled and delta > 0:
		_elapsed += delta
		if gap > 37 * 37 and _elapsed < 0.12:
			return
		delta = _elapsed
		_elapsed = 0
	if gap < 37 * 37:
		gap = hero.distance_squared_to(_paths.ground(point))
	if gap >= 37 * 37 or not _safe:
		if site.joints.rig:
			site.joints.rig.hide()
		return
	if site.season != colour:
		site.apply_coat(colour)
	var actor: Skeleton3D = site.joints.rig
	actor.show()
	var body: MeshInstance3D = actor.get_child(0)
	body.cast_shadow = (
		GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if gap < 17 * 17
		else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	)
	startled = gap < site.alert_distance * site.alert_distance
	if not jumping:
		_delay -= delta
		if _delay <= 0 or (startled and _delay > 0.25):
			_choose(SchoolPaths.flat(hero))
	var fraction: float = 0
	if jumping:
		_age += delta
		fraction = minf(1, _age / site.hop_duration)
		point = _from.lerp(_to, fraction)
		if fraction >= 1:
			jumping = false
			_delay = 0.098 if startled else (0.093 if _next() < 0.51 else 1.55 + _next() * 3.37)
	actor.global_position = _paths.ground(point)
	actor.rotation.y = lerp_angle(
		actor.rotation.y, _yaw - site.global_rotation.y, 1 - exp(-delta * 17.72)
	)
	site.pose(time + _phase, fraction)
