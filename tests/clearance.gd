extends SceneTree

## Compare the actual rendered terrain triangles against the road mesh.
## Navigation heights come from the original terrain and cannot detect LOD errors.
const GROUND_LAYER: int = 1 << 29
const ROAD_LAYER: int = 1 << 28


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var terrain: ArtPack = ArtPack.get_pack("terrain")
	if PhoneGraphics.enabled and not terrain._phone:
		push_error("Build the phone meshes with bun tools/art/phone.ts")
		quit(1)
		return
	var valley: Campus = preload("res://game/scenes/valley.tscn").instantiate()
	root.add_child(valley)
	var ground: StaticBody3D = StaticBody3D.new()
	ground.collision_layer = GROUND_LAYER
	root.add_child(ground)
	for model: String in terrain.objects:
		if not model.ends_with("_autumn"):
			continue
		var surface: Dictionary = terrain.objects[model].surfaces[0]
		var shape: CollisionShape3D = CollisionShape3D.new()
		shape.shape = terrain._mesh(surface).create_trimesh_shape()
		ground.add_child(shape)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = ground.get_world_3d().direct_space_state
	var failures: int = 0
	var count: int = 0
	for lane: EstateTrail in valley.trails:
		if not lane.strip:
			continue
		count += 1
		var gap: float = _clearance(space, lane)
		if gap <= 0 or not is_finite(gap):
			print("FAIL ", lane.name, " clearance ", gap)
			failures += 1
	print("Trail clearance, paths ", count, ", failures ", failures)
	valley.free()
	failures += await _country(ground)
	ground.free()
	quit(1 if failures or count < 17 else 0)


func _clearance(space: PhysicsDirectSpaceState3D, lane: EstateTrail) -> float:
	var vertices: PackedVector3Array = lane.strip.surface.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.new()
	query.collision_mask = GROUND_LAYER
	var lowest: float = INF
	for point: Vector3 in lane.global_transform * vertices:
		query.from = point + Vector3.UP
		query.to = point + Vector3.DOWN
		var hit: Dictionary = space.intersect_ray(query)
		if hit.is_empty():
			return -INF
		var surface: Vector3 = hit.position
		lowest = minf(lowest, point.y - surface.y)
	return lowest


func _country(ground: StaticBody3D) -> int:
	var school: SchoolPaths = SchoolPaths.new()
	school.prepare()
	var country: Campus = preload("res://game/scenes/country.tscn").instantiate()
	root.add_child(country)
	var paths: CountryPaths = CountryPaths.new(country, school)
	var road: StaticBody3D = StaticBody3D.new()
	road.collision_layer = ROAD_LAYER
	root.add_child(road)
	for piece: WorldPiece in country.pieces:
		if not piece is LandParcel and not piece is RoadRibbon:
			continue
		var art: ArtPack = ArtPack.get_pack(piece.archive.get_file().get_basename())
		if PhoneGraphics.enabled and not art._phone:
			push_error("Missing phone indices for " + piece.archive)
			country.free()
			road.free()
			return 1
		var body: StaticBody3D = ground if piece is LandParcel else road
		for surface: Dictionary in art.objects[piece.model].surfaces:
			var shape: CollisionShape3D = CollisionShape3D.new()
			shape.shape = art._mesh(surface).create_trimesh_shape()
			shape.transform = piece.global_transform
			body.add_child(shape)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = ground.get_world_3d().direct_space_state
	var failures: int = 0
	var count: int = 0
	for span: CountryRoad.Span in paths.road.sections:
		if span.bridge:
			continue
		count += 1
		if not _above_ground(space, span):
			failures += 1
	print("Country clearance, spans ", count, ", failures ", failures)
	country.free()
	road.free()
	return failures + int(count < 16)


func _above_ground(space: PhysicsDirectSpaceState3D, span: CountryRoad.Span) -> bool:
	# Probe the triangles between vertices, including both shoulders.
	var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.new()
	var x: float = span.start + 0.1
	while x < span.end:
		var centre: Vector3 = span.sample(x)
		for offset: float in [-0.8, 0.0, 0.8]:
			var point: Vector3 = centre + Vector3.BACK * offset * span.width
			query.from = point + Vector3.UP * 2
			query.to = point + Vector3.DOWN * 4
			query.collision_mask = GROUND_LAYER
			var land: Dictionary = space.intersect_ray(query)
			query.collision_mask = ROAD_LAYER
			var road: Dictionary = space.intersect_ray(query)
			if land.is_empty() or road.is_empty():
				print("FAIL missing ground or paving ", span.source.model, " at ", point)
				return false
			var top: Vector3 = road.position
			var bottom: Vector3 = land.position
			if top.y <= bottom.y:
				print("FAIL buried paving ", span.source.model, " at ", point)
				return false
		x += 0.5
	return true
