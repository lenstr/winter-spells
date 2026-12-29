extends SceneTree

var failures: int = 0
var comparisons: int = 0
var random: RandomNumberGenerator = RandomNumberGenerator.new()


func _initialize() -> void:
	random.seed = 12480
	for yaw: float in [0.0, 0.43, 1.52, PI, -2.62]:
		_probe(yaw, false)
		_probe(yaw, true)
	_bounds()
	print("Continuous box and cylinder sweeps ", comparisons, ", failures ", failures)
	quit(1 if failures else 0)


func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		if failures <= 9:
			print("FAIL ", label)


func _probe(yaw: float, round_post: bool) -> void:
	var shape: SceneLayout.Shape = SceneLayout.Shape.new()
	var frame: Transform2D = Transform2D(yaw, Vector2(12, 5))
	shape.inverse = frame.affine_inverse()
	shape.extent = Vector2(0.52, 0.18)
	shape.radius = 0.24 if round_post else 0.0
	shape.elevation = 0.44
	shape.half_height = 0.445
	shape.margin = 0.28
	shape.camera_margin = 0.13
	for i: int in range(90):
		var first: Vector2 = frame * _random_point()
		var end: Vector2 = frame * _random_point()
		var y: float = 0.0 if i % 2 == 0 else 0.61
		var a: Vector3 = Vector3(first.x, y, first.y)
		var b: Vector3 = Vector3(end.x, y, end.y)
		var role: int = SceneLayout.ACTOR if i % 2 == 0 else SceneLayout.LENS
		var margin: float = shape.margin if role == SceneLayout.ACTOR else shape.camera_margin
		var hit: bool = shape.intersects(a, b, role)
		_impact(shape, a, b, role, margin)
		var below: Vector3 = a - Vector3.UP * random.randf_range(-1, 4)
		var above: Vector3 = b + Vector3.UP * random.randf_range(-1, 4)
		_impact(shape, below, above, role, margin)
		_expect(shape.intersects(b, a, role) == hit, "same cross-section both ways")
		var sample: bool = false
		var near: bool = false
		for j: int in range(101):
			var at: Vector2 = first.lerp(end, j / 100.0)
			if shape.covers(at, margin):
				sample = true
				break
			if not near:
				near = shape.covers(at, margin + first.distance_to(end) / 200.0)
		_expect(not sample or hit, "every contained point intersects")
		_expect(not hit or sample or near, "finite reach")
		comparisons += 1
	var edge: float = (shape.radius if round_post else shape.extent.y) + shape.margin
	var middle: Vector2 = Vector2.ZERO if round_post else Vector2(shape.extent.x, 0)
	var a: Vector2 = frame * (middle + Vector2(-0.04, edge - 0.0005))
	var b: Vector2 = frame * (middle + Vector2(0.04, edge - 0.0005))
	if round_post:
		_expect(
			not shape.covers(a, shape.margin) and not shape.covers(b, shape.margin),
			"both endpoints clear"
		)
	_expect(
		shape.intersects(Vector3(a.x, 0, a.y), Vector3(b.x, 0, b.y), SceneLayout.ACTOR),
		"grazing edge"
	)
	var above: Vector3 = Vector3(frame.origin.x, 4, frame.origin.y)
	_expect(not shape.intersects(above, above, SceneLayout.LENS), "camera above post")
	_expect(shape.intersects(above, above - Vector3.UP * 5, SceneLayout.LENS), "vertical cast")
	_expect(
		not shape.intersects(
			above + Vector3.RIGHT * 2, above - Vector3.RIGHT * 2 - Vector3.UP * 4, SceneLayout.LENS
		),
		"ray passes over"
	)


func _random_point() -> Vector2:
	return Vector2(random.randf_range(-2.2, 2.2), random.randf_range(-2, 2))


func _bounds() -> void:
	var layout: SceneLayout = SceneLayout.new()
	var body: StaticBody3D = StaticBody3D.new()
	body.position = Vector3(3.97, 1, 8.01)
	body.rotation.y = 0.72
	body.collision_layer = SceneLayout.LENS
	var obstacle: CollisionShape3D = CollisionShape3D.new()
	var box: BoxShape3D = BoxShape3D.new()
	box.size = Vector3(0.84, 2, 0.28)
	obstacle.shape = box
	body.add_child(obstacle)
	layout.add_scene(body, 4)
	var a: Vector3 = body.position + Vector3.LEFT * 3
	var b: Vector3 = body.position + Vector3.RIGHT * 3
	_expect(not layout.crosses(a, b, SceneLayout.ACTOR, 4), "camera rail leaves walking open")
	_expect(not layout.crosses(a, b, SceneLayout.LENS), "hidden wing")
	_expect(layout.crosses(a, b, SceneLayout.LENS, 4), "scan across adjacent buckets")
	var hit: float = layout.first_hit(a, b, SceneLayout.LENS, 4)
	_expect(hit > 0.42 and hit < 0.5, "first impact across cells")
	_expect(layout.first_hit(a, b, SceneLayout.LENS) == INF, "masked cell returns infinity")
	body.free()


func _impact(shape: SceneLayout.Shape, a: Vector3, b: Vector3, role: int, margin: float) -> void:
	var t: float = shape.impact(a, b, role)
	var lower: float = (
		shape.elevation - shape.half_height - (margin if role == SceneLayout.LENS else 1.6)
	)
	var upper: float = (
		shape.elevation + shape.half_height + (margin if role == SceneLayout.LENS else -0.08)
	)
	var found: float = INF
	for i: int in range(321):
		var ratio: float = i / 320.0
		var point: Vector3 = a.lerp(b, ratio)
		if point.y >= lower and point.y <= upper and shape.covers(SchoolPaths.flat(point), margin):
			found = ratio
			break
	if found != INF:
		_expect(t >= 0 and t <= found + 0.00001 and found - t < 0.0032, "first visible surface")
	if t != INF:
		var at: Vector3 = a.lerp(b, t)
		_expect(
			(
				at.y >= lower - 0.00001
				and at.y <= upper + 0.00001
				and shape.covers(SchoolPaths.flat(at), margin + 0.00005)
			),
			"reported contact inside actual volume"
		)
		if t > 0.0032:
			var before: Vector3 = a.lerp(b, t - 0.0032)
			_expect(
				(
					before.y < lower
					or before.y > upper
					or not shape.covers(SchoolPaths.flat(before), margin)
				),
				"no earlier contact"
			)
