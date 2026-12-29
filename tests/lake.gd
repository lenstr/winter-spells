extends SceneTree

var checks: int = 0
var failures: int = 0
var worst: float = 0
var shoreline: float = 0


func _initialize() -> void:
	var water: LakeSurface = preload("res://game/places/lake.tscn").instantiate() as LakeSurface
	var pack: ArtPack = ArtPack.get_pack("lake")
	for key: String in water.variants:
		var faces: Array = pack.objects[key].surfaces
		var surface: Dictionary = faces[0]
		var mesh: ArrayMesh = pack._mesh(surface)
		var streams: Array = mesh.surface_get_arrays(0)
		var points: PackedVector3Array = streams[Mesh.ARRAY_VERTEX]
		var depth: PackedColorArray = streams[Mesh.ARRAY_COLOR]
		_check(points.size() == 114 and points.size() == depth.size(), "shore fan " + key)
		var placement: Transform3D = Transform3D(Basis(Vector3.UP, -0.89), Vector3(-19, 0, 38))
		placement.basis *= Basis.from_scale(Vector3(0.82, 1.0, 1.21))
		var site: LakeSurface.Basin = water.basin(placement)
		for index: int in range(points.size()):
			var vertex: Vector2 = SchoolPaths.flat(placement * points[index])
			if index == 0:
				_check(depth[index].a > 0.999 and site.depth(vertex) > 0.999, "deep centre")
			else:
				var error: float = absf(site.shore(vertex))
				shoreline = maxf(shoreline, error)
				# The art importer quantizes each position to 1/4096 m.
				_check(
					depth[index].a < 0.001 and error < 1.0 / 4096.0,
					"coast agrees with depth " + key
				)
	_jetty(water)
	_reflections()
	water.free()
	print(
		"Lake ",
		checks,
		" checks, peak shoreline ",
		shoreline,
		" m, reflection ",
		worst,
		" m, failures ",
		failures
	)
	quit(1 if failures > 0 else 0)


func _check(success: bool, message: String) -> void:
	checks += 1
	if not success:
		failures += 1
		if failures <= 9:
			print("FAIL ", message)


func _jetty(water: LakeSurface) -> void:
	var pier: WorldPiece = water.get_node("Pier")
	var old: Transform3D = pier.transform
	var pose: Transform3D = Transform3D(Basis(Vector3.UP, 0.87), Vector3(10, 0, -12))
	var first: LakeSurface.Basin = water.basin(pose)
	pier.position = Vector3(6, 0, -1.7)
	pier.rotation.y = 1.28
	var moved: LakeSurface.Basin = water.basin(pose)
	var point: Vector2 = SchoolPaths.flat(pose * pier.position)
	var initial: Vector2 = SchoolPaths.flat(pose * old.origin)
	_check(first.on_pier(initial) and not moved.on_pier(initial), "old jetty no longer walkable")
	_check(
		moved.on_pier(point) and not first.on_pier(point), "new jetty follows transformed parent"
	)
	_check(first.depth(point) > 0.99 and moved.depth(point) < 0.001, "dry at new pier")
	var previous: float = 0
	for i: int in range(24):
		var outside: float = i * water.pier_edge / 20
		var at: Vector2 = SchoolPaths.flat(pose * pier.transform * Vector3(0, 0, 1.8 + outside))
		var depth: float = moved.depth(at)
		_check(depth + 0.00001 >= previous, "gradual immersion")
		previous = depth
	_check(previous > 0.999, "swimming beyond pier edge")
	water.pier_bounds = NodePath("NoPier")
	var pond: LakeSurface.Basin = water.basin(pose)
	_check(
		not pond.on_pier(point) and pond.depth(point) > 0.999, "empty basin without pier collision"
	)


func _reflections() -> void:
	# Two reflections return the original basis including a vertical
	# or rolled view. Points in the plane keep X and reverse camera Y.
	for yaw: int in range(-180, 181, 15):
		for pitch: int in range(-90, 91, 10):
			for roll: int in range(-135, 136, 45):
				var angles: Vector3 = Vector3(pitch, yaw, roll) * PI / 180
				var camera: Transform3D = Transform3D(Basis.from_euler(angles), Vector3(7, 11, 14))
				var level: float = yaw * 0.046
				var reflected: Transform3D = PlanarReflection.reflected_pose(camera, level)
				var twice: Transform3D = PlanarReflection.reflected_pose(reflected, level)
				_check(twice.is_equal_approx(camera), "reversible reflection")
				_check(is_equal_approx(reflected.basis.determinant(), 1), "right handed basis")
				var marker: Vector3 = Vector3(-8.1, level, 1.23)
				var local: Vector3 = reflected.affine_inverse() * marker
				local.y = -local.y
				var error: float = local.distance_to(camera.affine_inverse() * marker)
				worst = maxf(worst, error)
				_check(error < 0.00002, "point on the plane")
