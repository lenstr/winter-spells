extends SceneTree

var _checks: int = 0
var _failures: int = 0
var _open: int = 0
var _samples: int = 0
var _paths: SchoolPaths


class Visits:
	extends SchoolPaths
	var count: int = 0

	func route(_start: Vector2, target: Vector2, _mask: int = 0) -> PackedVector2Array:
		count += 1
		return PackedVector2Array([target])


class OriginalPaths:
	extends SchoolPaths

	func clear_segment(start: Vector2, end: Vector2, mask: int = 0) -> bool:
		var steps: int = maxi(1, ceili(start.distance_to(end) * 12.0))
		return _sample_range(start, end, mask, steps, 1, steps)


func _initialize() -> void:
	_paths = SchoolPaths.new()
	_shapes()
	_seams()
	_density()
	_orders()
	_guidance()
	_expect(_open > 500 and _checks - _open > 500, "clear and blocked paths")
	print(
		"Line of travel ",
		_checks,
		" checks, ",
		_samples,
		" point samples, ",
		_open,
		" clear, failures ",
		_failures
	)
	quit(1 if _failures else 0)


func _expect(condition: bool, why: String) -> void:
	_checks += 1
	if not condition:
		if _failures < 10:
			print("FAIL ", why)
		_failures += 1


func _sample(first: Vector2, last: Vector2, mask: int) -> void:
	var steps: int = maxi(1, ceili(first.distance_to(last) * 12.0))
	var allowed: bool = true
	for i: int in range(1, steps + 1):
		_samples += 1
		if not _paths.can_step(first.lerp(last, float(i) / steps), mask):
			allowed = false
			break
	if allowed:
		_open += 1
	_expect(
		_paths.clear_segment(first, last, mask) == allowed,
		"%s to %s, mask %d expected %s" % [first, last, mask, allowed]
	)


func _shapes() -> void:
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 684165
	for shape: SceneLayout.Shape in _paths.layout._shapes:
		var frame: Transform2D = shape.inverse.affine_inverse()
		var centre: Vector2 = frame.origin
		var active: int = shape.required_mask
		var across: Vector2 = (
			Vector2.from_angle(random.randf_range(0, TAU)) * random.randf_range(0.61, 7.23)
		)
		_sample(centre - across, centre + across, active)
		var rim: float = shape.extent.x + shape.margin * shape.units
		for delta: float in [-0.0001, 0.0, 0.0001]:
			var first: Vector2 = frame * Vector2(rim + delta, -1.47)
			var last: Vector2 = frame * Vector2(rim + delta, 1.52)
			_sample(first, last, active)
		_sample(centre + across, centre - across, random.randi_range(0, 255))


func _seams() -> void:
	for index: int in range(-23, 78):
		var origin: Vector2 = Vector2(0, index * 4)
		_sample(origin + Vector2.LEFT * 8, origin + Vector2.RIGHT * 8, 0)
		_sample(origin + Vector2.UP * 4, origin + Vector2.DOWN * 8, 255)
		_sample(origin + Vector2(-3.99999, 0.00001), origin + Vector2(4, 4), index & 255)


func _density() -> void:
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 7942
	for part: GroundProfile.Tile in _paths.soil.tiles:
		for index: int in range(164):
			var ratio: float = random.randf()
			var x: float = ratio if index % 2 else roundf(ratio)
			var y: float = roundf(ratio) if index % 2 else ratio
			var point: Vector2 = part.bounds.position + part.bounds.size * Vector2(x, y)
			var across: Vector2 = Vector2.from_angle(random.randf_range(0, TAU)) * 11.6
			_sample(point - across, point + across, index % 8)
			_sample(point + across, point - across, index % 8)


func _orders() -> void:
	var original: OriginalPaths = OriginalPaths.new()
	for stops: String in [
		"hall stars bells class0 class5 class11 class8 yard lake hut brew mill meadow pitch station yard forest",
		"lake hut brew mill pitch station meadow yard hall class4 class9 class6 stars bells class10 yard",
	]:
		var at: Vector2 = SchoolPaths.flat(School.point(_paths.site("yard")))
		for id: String in stops.split(" "):
			var spot: Dictionary = (
				_paths.waypoints[id] if id.begins_with("class") else _paths.site(id)
			)
			var goal: Vector2 = SchoolPaths.flat(School.point(spot))
			var path: PackedVector2Array = _paths.route(at, goal, 4)
			_expect(not path.is_empty() and path == original.route(at, goal, 4), "bends to " + id)
			at = goal


func _guidance() -> void:
	var traveller: Traveller = Traveller.new()
	traveller.add_child(traveller.snow)
	var map: Visits = Visits.new()
	traveller.paths = map
	traveller.controls = Controls.new()
	_expect(traveller.guide("far", "", Vector2(32, -7), 0), "new order")
	traveller.controls.keys[&"guide"] = true
	_expect(traveller.guidance(0.016) and map.count == 1, "one search when setting off")
	traveller.point += Vector2.RIGHT
	traveller.controls.keys.clear()
	traveller.guidance(0.016)
	_expect(map.count == 2, "recompute after moving")
	traveller.secret_mask = 1
	traveller.controls.keys[&"guide"] = true
	traveller.guidance(0.016)
	_expect(map.count == 3, "different access")
	traveller.free()
