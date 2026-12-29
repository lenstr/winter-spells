@tool
class_name Shoals
extends Node3D

## Each marker can be moved without breaking the four animated batches.
@export_range(0, 65, 0.01) var preview_time: float = 0:
	set(value):
		preview_time = value
		if is_inside_tree() and Engine.is_editor_hint():
			animate(value)
@export_range(0, 1, 0.01) var orbit_speed: float = 0.13
var _schools: Array[SeaSeed] = []
var _jellies: Array[SeaSeed] = []
var _pearls: Array[SeaSeed] = []
var _fish: MultiMesh
var _caps: MultiMesh
var _threads: MultiMesh
var _stones: MultiMesh
var _assets: ArtPack
var _fish_reach: float
var _jelly_reach: float
## Extra height along the round of each fish, so that no school ever swims
## through a dwelling. ARC samples per fish cover one full circle.
const ARC: int = 72
var _lift: PackedFloat32Array = []


func _ready() -> void:
	_assets = ArtPack.get_pack("pearllake")
	_rebuild()
	if Engine.is_editor_hint():
		child_order_changed.connect(_refresh)
		set_process(true)
	else:
		set_process(false)


func _refresh() -> void:
	var count: int = 0
	var fish_count: int = 0
	for child: Node in get_children():
		if child is SeaSeed:
			var spot: SeaSeed = child
			count += 1
			fish_count += spot.seeds.size()
	if (
		count != _schools.size() + _jellies.size() + _pearls.size()
		or fish_count != _fish.instance_count
	):
		_rebuild.call_deferred()


func _process(_delta: float) -> void:
	if Engine.is_editor_hint():
		animate(preview_time)


func _rebuild() -> void:
	var count: int = 0
	_schools.clear()
	_jellies.clear()
	_pearls.clear()
	for child: Node in get_children():
		if child is SeaSeed:
			var spot: SeaSeed = child
			match spot.species:
				SeaSeed.Kind.SCHOOL:
					_schools.append(spot)
					count += spot.seeds.size()
				SeaSeed.Kind.JELLY:
					_jellies.append(spot)
				SeaSeed.Kind.PEARL:
					_pearls.append(spot)
	if not _fish:
		_fish = _assets.batch("fish", count, self).multimesh
		_caps = _assets.batch("cap", _jellies.size(), self).multimesh
		_threads = _assets.batch("threads", _jellies.size(), self).multimesh
		_stones = _assets.batch("pearl", _pearls.size(), self).multimesh
		_fish_reach = _reach(_fish)
		# The pulsing top and all tentacles must enter the frame together.
		_jelly_reach = maxf(_reach(_caps), _reach(_threads)) * 1.15
	_fish.instance_count = count
	_caps.instance_count = _jellies.size()
	_threads.instance_count = _jellies.size()
	_stones.instance_count = _pearls.size()
	animate(preview_time)


## Every roof is given as X, top, Z in local coordinates and a radius.
func pass_over(roofs: Array[Vector4]) -> void:
	_lift.clear()
	for group: SeaSeed in _schools:
		for seed: Vector4 in group.seeds:
			for i: int in range(ARC):
				var turn: float = i * TAU / ARC
				var phase: float = group.rotation.y + turn
				var distance: float = seed.y + sin(3 * phase + seed.x)
				var at: Vector3 = group.transform * Vector3(
					sin(turn) * distance, seed.z, cos(turn) * distance
				)
				var rise: float = 0
				for roof: Vector4 in roofs:
					var gap: float = Vector2(at.x - roof.x, at.z - roof.z).length() - roof.w
					var climb: float = 1 - smoothstep(0.4, 6.5, gap)
					rise = maxf(rise, (roof.y + 0.9 - at.y) * climb)
				_lift.append(rise)


func _rise(fish: int, turn: float) -> float:
	var at: float = fposmod(turn, TAU) / TAU * ARC
	var first: int = floori(at) % ARC
	var line: int = fish * ARC
	return lerpf(_lift[line + first], _lift[line + (first + 1) % ARC], at - floorf(at))


func positions() -> PackedVector3Array:
	var result: PackedVector3Array = []
	for i: int in range(_fish.visible_instance_count):
		result.append(_fish.get_instance_transform(i).origin)
	return result


## Godot tests the bounds of a whole MultiMesh, large enough to enclose
## the entire lake. Submit a compact prefix of the same animated instances
## for this camera. Keep orbit phases tied to the original seed numbers.
static func _reach(batch: MultiMesh) -> float:
	var bounds: AABB = batch.mesh.get_aabb()
	return bounds.get_center().length() + bounds.size.length() * 0.5


static func _stretch(basis: Basis) -> float:
	var scale: Vector3 = basis.get_scale().abs()
	return maxf(scale.x, maxf(scale.y, scale.z))


static func _in_view(planes: Array[Plane], centre: Vector3, radius: float) -> bool:
	for side: Plane in planes:
		if side.distance_to(centre) > radius:
			return false
	return true


func animate(t: float, eye: Camera3D = null) -> void:
	if not _fish:
		return
	var planes: Array[Plane] = []
	if eye:
		planes = eye.get_frustum()
	var frame: Transform3D = global_transform if eye else Transform3D.IDENTITY
	_swim(t, frame, planes)
	_pulse(t, frame, planes)
	_glitter(t)


func _swim(t: float, frame: Transform3D, planes: Array[Plane]) -> void:
	var drawn: int = 0
	var i: int = 0
	for group: SeaSeed in _schools:
		if not is_instance_valid(group):
			continue
		var seed_pose: Transform3D = group.transform
		var reach: float = _fish_reach * _stretch(frame.basis * seed_pose.basis)
		for seed: Vector4 in group.seeds:
			if i >= _fish.instance_count:
				_rebuild.call_deferred()
				return
			var turn: float = seed.x + t * orbit_speed
			var phase: float = group.rotation.y + turn
			var distance: float = seed.y + sin(3 * phase + seed.x)
			var pos: Vector3 = Vector3(
				sin(turn) * distance, seed.z + 0.49 * sin(5 * phase + i), cos(turn) * distance
			)
			if i * ARC < _lift.size():
				pos.y += _rise(i, turn)
			var phase_id: int = i
			i += 1
			if (
				not planes.is_empty()
				and not _in_view(planes, frame * (seed_pose * pos), reach * absf(seed.w))
			):
				continue
			var rotation_now: Basis = Basis.from_euler(
				Vector3(0, turn + 0.19 * sin(10 * t + phase_id), 0.17 * cos(5 * phase + phase_id))
			)
			_fish.set_instance_transform(
				drawn, seed_pose * Transform3D(rotation_now.scaled(Vector3.ONE * seed.w), pos)
			)
			_fish.set_instance_color(drawn, group.tint * 1.14)
			drawn += 1
	_fish.visible_instance_count = drawn


func _pulse(t: float, frame: Transform3D, planes: Array[Plane]) -> void:
	var drawn: int = 0
	for j: int in range(_jellies.size()):
		var spot: SeaSeed = _jellies[j]
		if not is_instance_valid(spot):
			continue
		var wave: float = t * 1.73 + j * 3.1
		var angle: float = 0.16 * sin(t * 0.69 + j)
		var pulse: float = 0.09 * sin(wave)
		var at: Vector3 = (
			spot.position
			+ Vector3(0.67 * sin(t * 0.32 + j), 0.59 * sin(t * 0.59 + j) - 0.115 * cos(wave), 0)
		)
		if not planes.is_empty():
			var reach: float = _jelly_reach * _stretch(frame.basis * spot.basis)
			if not _in_view(planes, frame * at, reach):
				continue
		var form: Vector3 = Vector3(1 + pulse, 1 - 1.6 * pulse, 1 + pulse)
		var cap: Basis = spot.basis * Basis(Vector3.BACK, angle) * Basis.from_scale(form)
		form.y = 1 + 0.07 * sin(wave + 0.94)
		var silk: Basis = (
			spot.basis
			* Basis(Vector3.BACK, angle + 0.12 * sin(wave - 0.55))
			* Basis.from_scale(form)
		)
		_caps.set_instance_transform(drawn, Transform3D(cap, at))
		_threads.set_instance_transform(drawn, Transform3D(silk, at))
		_caps.set_instance_color(drawn, spot.tint * 1.52)
		_threads.set_instance_color(drawn, spot.tint * 1.33)
		drawn += 1
	_caps.visible_instance_count = drawn
	_threads.visible_instance_count = drawn


func _glitter(t: float) -> void:
	for j: int in range(_pearls.size()):
		var pearl: SeaSeed = _pearls[j]
		if not is_instance_valid(pearl):
			continue
		var flash: float = pow(maxf(0, cos(t * 2.7 - floorf(j * 0.5) * 0.67)), 8)
		var form: Transform3D = pearl.transform.scaled_local(Vector3.ONE * (1 + 0.44 * flash))
		_stones.set_instance_transform(j, form)
		_stones.set_instance_color(j, pearl.tint * (1.17 + 2.35 * flash))


func pearls() -> MultiMesh:
	return _stones
