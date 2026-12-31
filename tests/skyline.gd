extends SceneTree

## Compare the actual vertex streams of ArrayMesh and MultiMesh against
## the pilot's flight envelope. Only tests read the full landscape at once.
var cells: Dictionary[Vector2i,Vector3] = {}
var source: Dictionary[Vector2i,String] = {}
var packs: Dictionary[String,ArtPack] = {}
var vertices: Dictionary[String,PackedVector3Array] = {}
var rings: Dictionary[int,Vector3] = {}
var count: int = 0
var paths: SchoolPaths
var failures: int = 0


func _initialize() -> void:
	var begin: int = Time.get_ticks_msec()
	paths = SchoolPaths.new()
	for scene: PackedScene in [
		preload("res://game/scenes/courtyard.tscn"),
		preload("res://game/scenes/academy.tscn"),
		preload("res://game/scenes/wings.tscn"),
		preload("res://game/scenes/valley.tscn")
	]:
		var place: Node3D = scene.instantiate() as Node3D
		_walk(place, Transform3D.IDENTITY)
		place.free()
	_headroom()
	_course()
	_east_meadow()
	_move_tower()
	print(
		"Skyline ",
		count,
		" vertices, ",
		cells.size(),
		" peaks in ",
		Time.get_ticks_msec() - begin,
		" ms, failures ",
		failures
	)
	quit(1 if failures > 0 or cells.size() < 1000 else 0)


func _walk(item: Node, parent: Transform3D) -> void:
	var pose: Transform3D = parent
	if item is Node3D:
		var spatial: Node3D = item
		pose = parent * spatial.transform
	if item is RailBridge:
		var track: RailBridge = item
		track.fit()
	if item is ExpressTrain:
		return
	if item is WorldAnchor and (item as WorldAnchor).kind == WorldAnchor.Kind.RING:
		rings[(item as WorldAnchor).index] = pose.origin
	if item is WorldPiece:
		_actual(item as WorldPiece, pose)
	for child: Node in item.get_children():
		_walk(child, pose)


func _actual(piece: WorldPiece, pose: Transform3D) -> void:
	if piece.archive.is_empty():
		return
	var key: String = piece.archive.get_file().get_basename()
	if not packs.has(key):
		packs[key] = ArtPack.get_pack(key)
	var pack: ArtPack = packs[key]
	var drawn: Dictionary[String,bool] = {}
	for season: int in range(4):
		for model: String in piece.models(pack, season):
			if drawn.has(model):
				continue
			drawn[model] = true
			var entry: Dictionary = pack.objects[model]
			if entry.skeleton != null:
				continue
			for surface: Dictionary in entry.surfaces:
				if surface.style in ["halo", "add", "blend", "water"]:
					continue
				var block: String = surface.arrays.vertices
				var name_id: String = key + "/" + block
				if not vertices.has(name_id):
					vertices[name_id] = pack.block(block).to_vector3_array()
				var points: PackedVector3Array = vertices[name_id]
				var label: String = key + "/" + model
				if not surface.has("instances"):
					_survey(points, pose, label)
					continue
				var data: PackedFloat32Array = pack.block(surface.instances).to_float32_array()
				for i: int in range(0, data.size(), 16):
					var local: Transform3D = ArtPack._matrix(Array(data.slice(i, i + 12)))
					_survey(points, pose * local, label)


func _survey(points: PackedVector3Array, placement: Transform3D, label: String) -> void:
	count += points.size()
	for point: Vector3 in placement * points:
		if point.y < 10 or point.z < -127 or point.z > 340:
			continue
		if absf(point.x) > CountryRoad.half_width(point.z) + 3:
			continue
		var cell: Vector2i = Vector2i(floori(point.x + 0.5), floori(point.z + 0.5))
		if not cells.has(cell) or cells[cell].y < point.y:
			cells[cell] = point
			source[cell] = label


func _headroom() -> void:
	var bad: Dictionary[String,int] = {}
	var tallest: Dictionary[String,Vector3] = {}
	var worst: Dictionary[String,float] = {}
	var at: Dictionary[String,Vector3] = {}
	for cell: Vector2i in cells:
		var here: Vector3 = cells[cell]
		var point: Vector2 = SchoolPaths.flat(here)
		var gap: float = paths.altitude(point) - here.y
		var label: String = source[cell]
		for index: int in range(8):
			var wing: Vector2 = point + Vector2.from_angle(PI * index / 4) * 3.2
			gap = minf(gap, paths.altitude(wing) + 0.74 - here.y)
		if not worst.has(label) or worst[label] > gap:
			worst[label] = gap
			at[label] = here
		if not tallest.has(label) or tallest[label].y < here.y:
			tallest[label] = here
		if gap < 0.92:
			bad[label] = bad.get(label, 0) + 1
			failures += 1
	for label: String in worst:
		if bad.has(label) or "--details" in OS.get_cmdline_user_args():
			print(
				"HEIGHT ",
				label,
				" highest ",
				tallest[label],
				" worst ",
				at[label],
				" clearance ",
				snappedf(worst[label], 0.001),
				" unsafe ",
				bad.get(label, 0)
			)


func _course() -> void:
	if rings.size() != 9:
		failures += 1
	var room: PackedFloat32Array = []
	for i: int in range(rings.size()):
		var gate: Vector3 = rings[i]
		var gap: float = gate.y - 1.6 - paths.altitude(SchoolPaths.flat(gate))
		room.append(snappedf(gap, 0.01))
		if gap < 0:
			failures += 1
	print("Course headroom ", room)


func _check(condition: bool, reason: String) -> void:
	if not condition:
		print("FAIL ", reason)
		failures += 1


func _move_tower() -> void:
	var template: PackedScene = preload("res://game/scenes/courtyard.tscn")
	var yard: Campus = template.instantiate(PackedScene.GEN_EDIT_STATE_INSTANCE) as Campus
	var west: WorldPiece = yard.get_node("Architecture/SouthWall/WestTower") as WorldPiece
	var before: Vector2 = Vector2(-15.46, 17.92)
	var after: Vector2 = Vector2(43, 262)
	var twin: Vector2 = Vector2(58, 272)
	var air: float = paths.altitude(before)
	var wall: Node3D = west.get_parent_node_3d()
	west.position = paths.ground(after) - wall.position
	west.rotation.y = 0.85
	west.flight_margin = 5.1
	var copy: WorldPiece = west.duplicate() as WorldPiece
	wall.add_child(copy)
	copy.owner = yard
	copy.position = paths.ground(twin) - wall.position
	copy.rotation.y = -0.31
	copy.scale = Vector3.ONE * 0.85
	var edited: PackedScene = PackedScene.new()
	_check(edited.pack(yard) == OK, "save a duplicated and scaled turret")
	var changed: SchoolPaths = SchoolPaths.new(edited)
	_check(air > 28.4 and changed.altitude(before) < air - 5.0, "no leftover western finial")
	_check(changed.altitude(Vector2(15.46, 17.92)) > 28.4, "opposite tower untouched")
	_check(changed.altitude(after) > 32.3 and changed.altitude(twin) > 26.2, "new vertical limits")
	for p: Vector2 in [after, twin]:
		_check(
			(
				paths.takeoff(p)
				and paths.can_step(p)
				and not changed.takeoff(p)
				and not changed.can_step(p)
			),
			"moved obstacle " + str(p)
		)
		_check(changed.lens_blocked(paths.ground(p) + Vector3.UP * 7, 0), "camera at " + str(p))
		var detour: PackedVector2Array = changed.route(p - Vector2(3.75, 0), p + Vector2(3.75, 0))
		_check(detour.size() > 1, "autowalk avoids turret at " + str(p))
	print(
		"MOVING gate ",
		air,
		" → ",
		changed.altitude(before),
		" field ",
		paths.altitude(after),
		" → ",
		changed.altitude(after),
		" copy ",
		changed.altitude(twin)
	)
	yard.free()


func _east_meadow() -> void:
	var heights: PackedFloat32Array = []
	for x: float in [28, 43, 58]:
		for z: float in [252, 262, 272]:
			var at: Vector2 = Vector2(x, z)
			var floor_level: float = paths.height(at)
			heights.append(floor_level)
			_check(paths.immersion(at) == 0 and paths.takeoff(at), "dry meadow at " + str(at))
			# The meadow lies north of the amber grove and beside the silver one.
			# Keep both open grass and the climb over the treetops in the sample.
			var amber: float = (Vector2(31, 277) - at).max(Vector2.ZERO).length()
			var silver: float = maxf(0, 49 - x)
			var approach: float = 28 - minf(amber, silver) * 0.85
			var expected: float = maxf(floor_level + 14, approach)
			_check(is_equal_approx(paths.altitude(at), expected), "forest approach at " + str(at))
			_check(paths.nearest(at, 7, true).is_equal_approx(at), "direct landing at " + str(at))
	heights.sort()
	_check(heights[-1] - heights[0] > 1, "natural slope")
