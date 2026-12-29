@tool
class_name PalacePatrol
extends SchoolTrigger

## The stops, the pool of light and its movement limits all belong to
## this area. Translate or rotate the area to move them together. Every
## Marker3D below the area is a stop, in the order of the scene tree.
@export var east: bool = false
## Обходить точки по кругу. Без галочки дозорный ходит туда и обратно.
@export var loop: bool = false
@export_range(0.5, 8, 0.01) var reach: float = 3.4
@export_range(5, 88, 0.1) var half_angle: float = 40.0
@export_range(0.5, 6.0, 0.01) var speed: float = 1.45
## Медленнее шага ученика (4,15 м/с), чтобы от погони можно было уйти.
@export_range(0.5, 9.0, 0.01) var chase_speed: float = 3.2
## За сколько секунд тревога доходит от дозорного до края луча. Чем
## дальше ученик, тем больше у него времени выйти из света.
@export_range(0.0, 6.0, 0.05) var warning: float = 1.6
@export_range(0.0, 6.0, 0.05) var search_seconds: float = 1.9
@export_range(0.0, 6.0, 0.05) var pause_seconds: float = 1.0
@export_range(0.0, 1.0, 0.01) var start_fraction: float = 0.5
@export var preview_path: bool = true

const TOUCH: float = 1.0
const SENSE: float = 1.05
const LURE_SECONDS: float = 5.2
var soldier: TideFigure
var glow: MeshInstance3D
var light: ShaderMaterial
var alert: bool = false
var cooldown: float = 0
## How far the alarm has spread along the beam, from zero to one.
var notice: float = 0
var seen: bool = false
var search_time: float = 0
var lure_time: float = 0
var facing: float = 0
var catches: int = 0
var distance: float = INF
var _zone: CollisionShape3D
var _border: Rect2
var _bounds: Transform2D
var _stops: Array[WorldAnchor] = []
var _next: int = 0
var _way: int = 1
var _rest: float = 0
var _pursuit: float = 0
var _last_known: Vector2
var _lure: Vector2
var _via: Vector2
var _via_for: Vector2 = Vector2.INF
var _via_age: float = 0
var _trail: MeshInstance3D
var _path: MeshInstance3D
var _previous: int = 0


func _ready() -> void:
	super._ready()
	_zone = get_node_or_null("Bounds1") as CollisionShape3D
	for child: Node in get_children():
		if child is WorldAnchor:
			_stops.append(child as WorldAnchor)
	if _stops.size() < 2 or not _zone:
		set_process(false)
		return
	soldier = TideFigure.new(5 if east else 4)
	add_child(soldier.model)
	soldier.model.scale = Vector3.ONE * 0.82
	light = ShaderMaterial.new()
	light.shader = preload("res://game/shaders/watchlight.gdshader")
	glow = MeshInstance3D.new()
	glow.material_override = light
	glow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(glow)
	_trail = MeshInstance3D.new()
	_trail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_trail)
	set_process(Engine.is_editor_hint())
	_fit()


func _process(_delta: float) -> void:
	if not Engine.is_editor_hint() or not is_instance_valid(_zone):
		return
	var box: BoxShape3D = _zone.shape as BoxShape3D
	if not box:
		return
	var state: Array = [
		_zone.transform, box.size, reach, half_angle, start_fraction, loop, east, enabled
	]
	state.append(preview_path)
	for stop: WorldAnchor in _stops:
		if not is_instance_valid(stop):
			return
		state.append(stop.position)
	var current: int = hash(state)
	if current != _previous:
		_previous = current
		_fit()


func _flat(at: Vector3) -> Vector2:
	return Vector2(at.x, at.z)


func _limited(point: Vector2) -> Vector2:
	var local: Vector2 = _bounds.affine_inverse() * point
	return _bounds * local.clamp(_border.position, _border.end)


func _stop_at(index: int) -> Vector2:
	return _limited(_flat(_stops[index].position))


func _fit() -> void:
	var shape: BoxShape3D = _zone.shape as BoxShape3D
	if not shape:
		glow.hide()
		return
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = Vector2(shape.size.x, shape.size.z) * _flat(_zone.scale).abs()
	glow.mesh = plane
	glow.position = Vector3(_zone.position.x, 0.046, _zone.position.z)
	glow.rotation.y = _zone.rotation.y
	_bounds = Transform2D(-_zone.rotation.y, _flat(_zone.position))
	var half: Vector2 = (plane.size * 0.5 - Vector2(0.85, 0.88)).max(Vector2.ZERO)
	_border = Rect2(-half, half * 2)
	light.set_shader_parameter("reach", reach)
	light.set_shader_parameter("angle", cos(deg_to_rad(half_angle)))
	_shade()
	var a: Vector2 = _stop_at(0)
	var b: Vector2 = _stop_at(1)
	var at: Vector2 = a.lerp(b, start_fraction)
	soldier.model.position = Vector3(at.x, 1.85, at.y)
	# The two galleries mirror each other.
	_next = 1 if east else 0
	_way = 1 if east else -1
	var heading: Vector2 = _stop_at(_next) - at
	if heading.length_squared() < 0.0001:
		heading = b - a if east else a - b
	facing = atan2(heading.x, heading.y)
	_draw_trail()
	_show(0, 0, false)
	if Engine.is_editor_hint():
		_draw_route()


## Solid furniture below the patrol cuts the pool of light, so the red
## floor is exactly the floor that the guard can see.
func _shade() -> void:
	var blocks: PackedVector4Array = []
	var inverse: Transform3D = glow.transform.affine_inverse()
	for piece: Node in get_children():
		if not piece is WorldPiece:
			continue
		for node: Node in piece.find_children("*", "CollisionShape3D", true, false):
			var solid: CollisionShape3D = node as CollisionShape3D
			var body: StaticBody3D = solid.get_parent() as StaticBody3D
			var box: BoxShape3D = solid.shape as BoxShape3D
			if not body or not box or not body.collision_layer & 2 or blocks.size() == 4:
				continue
			var pose: Transform3D = (
				inverse * (piece as Node3D).transform * body.transform * solid.transform
			)
			var area: AABB = pose * AABB(-box.size * 0.5, box.size)
			var centre: Vector3 = area.get_center()
			blocks.append(Vector4(centre.x, centre.z, area.size.x * 0.5, area.size.z * 0.5))
	light.set_shader_parameter("shade_count", blocks.size())
	blocks.resize(4)
	light.set_shader_parameter("shades", blocks)


## Bright scales on the floor show where the guard is going to walk.
func _draw_trail() -> void:
	var ink: StandardMaterial3D = StandardMaterial3D.new()
	ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ink.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ink.albedo_color = Color(1.0, 0.86, 0.5, 0.62)
	var line: ImmediateMesh = ImmediateMesh.new()
	line.surface_begin(Mesh.PRIMITIVE_TRIANGLES, ink)
	var count: int = _stops.size() if loop else _stops.size() - 1
	for i: int in range(count):
		var a: Vector2 = _stop_at(i)
		var b: Vector2 = _stop_at((i + 1) % _stops.size())
		var steps: int = maxi(1, roundi(a.distance_to(b) / 0.56))
		var along: Vector2 = a.direction_to(b)
		var across: Vector2 = along.orthogonal() * 0.075
		for j: int in range(steps):
			var at: Vector2 = a.lerp(b, (j + 0.5) / steps)
			for corner: Vector2 in [
				at - along * 0.13, at + across, at + along * 0.13,
				at - along * 0.13, at + along * 0.13, at - across
			]:
				line.surface_add_vertex(Vector3(corner.x, 0.034, corner.y))
	line.surface_end()
	_trail.mesh = line


func _draw_route() -> void:
	if not _path:
		_path = MeshInstance3D.new()
		_path.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(_path)
	_path.visible = preview_path
	if not preview_path:
		return
	var line: ImmediateMesh = ImmediateMesh.new()
	var ink: StandardMaterial3D = StandardMaterial3D.new()
	ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ink.albedo_color = Color("ffce70")
	ink.no_depth_test = true
	line.surface_begin(Mesh.PRIMITIVE_LINES, ink)
	for i: int in range(_stops.size()):
		var a: Vector2 = _stop_at(i)
		if i + 1 < _stops.size() or loop:
			var b: Vector2 = _stop_at((i + 1) % _stops.size())
			line.surface_add_vertex(Vector3(a.x, 0.14, a.y))
			line.surface_add_vertex(Vector3(b.x, 0.14, b.y))
		line.surface_add_vertex(Vector3(a.x, 0.14, a.y))
		line.surface_add_vertex(Vector3(a.x, 1.25, a.y))
	line.surface_end()
	_path.mesh = line


func _show(time: float, delta: float, friendly: bool) -> void:
	var actor: Skeleton3D = soldier.model
	actor.rotation = Vector3(0.31 if alert else 0.11, facing, 0)
	actor.position.y = 1.85 + 0.11 * sin(time * 3.1)
	soldier.animate(time, delta, false, 0 if alert else 1)
	_trail.visible = enabled and not friendly
	glow.visible = enabled and not friendly and cooldown <= 0
	if not glow.visible:
		return
	var inverse: Transform2D = _bounds.affine_inverse()
	var look: Vector2 = Vector2(sin(facing), cos(facing))
	light.set_shader_parameter("source", inverse * _flat(actor.position))
	light.set_shader_parameter("looking", inverse.basis_xform(look))
	light.set_shader_parameter("notice", 1.0 if alert else notice)
	light.set_shader_parameter("searching", search_time > 0)


## Repeated catches make the same guard slower and more patient.
func patience() -> float:
	return 1.0 + 0.4 * mini(catches, 3)


## Zero is unseen and one is a pursuit, for the sign above the helmet.
func suspicion() -> float:
	if alert:
		return 1
	return clampf(notice * reach / maxf(distance, SENSE), 0, 1)


## A bell brings the guard to its side of the gallery for a few seconds.
func distract(world: Vector3) -> bool:
	if alert or cooldown > 0 or not soldier:
		return false
	_lure = _limited(_flat(to_local(world)))
	lure_time = LURE_SECONDS
	search_time = 0
	notice = 0
	_rest = 0
	return true


func _observe(
	delta: float, visitor: Vector3, here: Vector2, hero: Vector2, friendly: bool, clear: Callable
) -> void:
	seen = false
	cooldown = maxf(0, cooldown - delta)
	search_time = maxf(0, search_time - delta)
	distance = here.distance_to(hero)
	if friendly or cooldown > 0 or not contains(visitor):
		_lose(friendly or cooldown > 0)
		notice = maxf(0, notice - delta * 1.4)
		return
	var toward: Vector2 = hero - here
	var forward: float = toward.dot(Vector2(sin(facing), cos(facing)))
	var in_light: bool = (
		distance < reach
		and (distance < SENSE or forward > distance * cos(deg_to_rad(half_angle)))
	)
	# A closed door breaks contact even after the pursuit has begun.
	# Search only as far as the last point that was actually visible.
	if in_light or alert:
		seen = clear.call(soldier.model.global_position, visitor)
	if not seen:
		_lose(false)
		notice = maxf(0, notice - delta * 0.65)
		return
	_last_known = hero
	search_time = 0
	lure_time = 0
	if alert:
		_pursuit += delta
		return
	notice = minf(1, notice + delta / maxf(0.01, warning * patience()))
	if notice * reach >= maxf(distance, SENSE):
		alert = true
		_pursuit = 0


func _lose(forget: bool) -> void:
	if alert:
		search_time = 0.0 if forget else search_seconds
		notice = 0
	if forget:
		search_time = 0
	alert = false


## Go straight if the way is open, otherwise along the stops.
func _detour(here: Vector2, goal: Vector2, delta: float, clear: Callable) -> Vector2:
	_via_age += delta
	if goal.distance_squared_to(_via_for) < 0.04 and _via_age < 0.3 and _via.is_finite():
		if here.distance_to(_via) > 0.16:
			return _via
	_via_for = goal
	_via_age = 0
	_via = goal
	if _open(here, goal, clear):
		return _via
	var cost: Array[float] = []
	var first: Array[int] = []
	var open: Array[int] = []
	for i: int in range(_stops.size()):
		var at: Vector2 = _stop_at(i)
		var direct: bool = here.distance_to(at) > 0.16 and _open(here, at, clear)
		cost.append(here.distance_to(at) if direct else INF)
		first.append(i)
		open.append(i)
	while not open.is_empty():
		var best: int = open[0]
		for i: int in open:
			if cost[i] < cost[best]:
				best = i
		if cost[best] == INF:
			break
		open.erase(best)
		var from: Vector2 = _stop_at(best)
		if _open(from, goal, clear):
			_via = _stop_at(first[best])
			return _via
		for i: int in open:
			var length: float = cost[best] + from.distance_to(_stop_at(i))
			if length < cost[i] and _open(from, _stop_at(i), clear):
				cost[i] = length
				first[i] = first[best]
	_via = here
	return here


func _open(a: Vector2, b: Vector2, clear: Callable) -> bool:
	return clear.call(to_global(Vector3(a.x, 1.4, a.y)), to_global(Vector3(b.x, 1.4, b.y)))


func _turn(direction: Vector2, rate: float, delta: float) -> void:
	if direction.length_squared() < 0.0001:
		return
	var angle: float = angle_difference(facing, atan2(direction.x, direction.y))
	facing = wrapf(facing + clampf(angle, -rate * delta, rate * delta), -PI, PI)


func _advance_stop() -> void:
	var count: int = _stops.size()
	if loop:
		_next = posmod(_next + _way, count)
		return
	if _next + _way < 0 or _next + _way >= count:
		_way = -_way
	_next = clampi(_next + _way, 0, count - 1)


func advance(
	delta: float,
	t: float,
	visitor: Vector3,
	friendly: bool,
	clear: Callable,
	concealed: bool = false
) -> bool:
	if not soldier or not glow.mesh:
		return false
	var actor: Skeleton3D = soldier.model
	var hero: Vector2 = _flat(to_local(visitor))
	var here: Vector2 = _flat(actor.position)
	if concealed:
		# The shell closes around a pupil, even in the middle of a chase.
		_lose(false)
		seen = false
		cooldown = maxf(0, cooldown - delta)
		search_time = maxf(0, search_time - delta)
		notice = maxf(0, notice - delta)
		distance = here.distance_to(hero)
	else:
		_observe(delta, visitor, here, hero, friendly, clear)
	var after: Vector2 = _move(delta, t, here, hero, clear)
	actor.position.x = after.x
	actor.position.z = after.y
	actor.visible = here.distance_squared_to(hero) < 34 * 34
	if actor.visible:
		_show(t, delta, friendly)
	else:
		glow.hide()
		_trail.hide()
	if not alert or not seen or _pursuit < 0.25 or after.distance_to(hero) >= TOUCH:
		return false
	cooldown = 4
	catches += 1
	alert = false
	notice = 0
	seen = false
	glow.hide()
	return true


func _move(delta: float, t: float, here: Vector2, hero: Vector2, clear: Callable) -> Vector2:
	var goal: Vector2
	var pace: float = speed
	var watching: Vector2 = Vector2.ZERO
	if alert:
		goal = _limited(_last_known)
		pace = chase_speed / (1.0 + 0.1 * mini(catches, 3))
	elif seen:
		# Stop and look first. This is the moment to leave the light.
		_turn(hero - here, 2.6, delta)
		return here
	elif search_time > 0:
		goal = _limited(_last_known)
		pace = speed * 1.3
	elif lure_time > 0:
		lure_time = maxf(0, lure_time - delta * (1.0 if here.distance_to(_lure) < 0.5 else 0.35))
		goal = _lure
		pace = speed * 1.7
	else:
		goal = _stop_at(_next)
		if _rest > 0:
			_rest -= delta
			_glance(t, delta, 0.42)
			return here
	if here.distance_to(goal) < 0.1:
		if not alert and search_time <= 0 and lure_time <= 0:
			_advance_stop()
			_rest = pause_seconds
		else:
			_glance(t, delta, 0.8)
		return here
	var aim: Vector2 = goal if alert else _detour(here, goal, delta, clear)
	watching = aim - here
	_turn(watching, 9.0 if alert else 3.4, delta)
	# Do not slide sideways out of a turn, the light would lag behind.
	var ahead: float = Vector2(sin(facing), cos(facing)).dot(watching.normalized())
	if not alert:
		pace *= clampf(ahead * 1.4, 0, 1)
	var after: Vector2 = _limited(here.move_toward(aim, pace * delta))
	# A gate can close between the guard and the goal at any moment.
	if watching.length_squared() < 0.0001 or not _open(here, after, clear):
		if not alert and search_time <= 0 and lure_time <= 0:
			_way = -_way
			_advance_stop()
		return here
	return after


func _glance(t: float, delta: float, width: float) -> void:
	var look: float = facing + width * cos(t * 2.3) * 2.3 * delta
	facing = wrapf(look, -PI, PI)
