@tool
class_name SchoolPaths
extends RefCounted

const FLOOR: int = 1
const LENS: int = 2
const SKY: int = 4
const LAKE: int = 8
const PIER: int = 16
const INSIDE: int = 32
const FAMILY: int = 60
const STUDENT: int = 64
const UPSTAIRS: int = 128
const STEP: float = 0.5
const GRID: Rect2i = Rect2i(-224, -960, 449, 1635)
## Rows north of the surveyed ground. Only the upper floors of the school
## stand there, everything beside them stays closed.
const NORTH: Rect2i = Rect2i(-224, -960, 449, 752)
const COURT: String = "res://game/scenes/courtyard.tscn"

var _isolated: bool = false
var _source: String
var _region: Rect2i = GRID
var _step: float = STEP
var soil: GroundProfile
var roofs: Rooflines
var trails: TrailGuide = TrailGuide.new()
## Compass between the storeys of the tall halls, only on this map.
var galleries: GalleryRoutes
var passage: Vector2 = Vector2.INF
var _network: AStarGrid2D
var layout: SceneLayout = SceneLayout.new()
var destinations: Dictionary[String, Dictionary] = {}
var waypoints: Dictionary[String, Dictionary] = {}
var spawns: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var spawn_yaw: Array[float] = [0.0, 0.0]
var _passages: Array[Approach] = []
var _approaches: Array[Approach] = []
var lakes: Array[LakeSurface.Basin] = []
var pitch: BroomStadium.Field
var woodland: Array[ForestGlade.Grove] = []
var pupils: PupilPlaces = PupilPlaces.new()
var _airspace: Array[Airspace.Zone] = []


class Approach:
	var frame: Transform2D
	var inverse: Transform2D
	var size: Vector2
	var level: float
	var alignment: Vector2
	var side: float
	var max_distance: float
	var normal: Vector2

	func _init(marker: Transform3D, anchor: WorldAnchor) -> void:
		frame = Transform2D(
			SchoolPaths.flat(marker.basis.x),
			SchoolPaths.flat(marker.basis.z),
			SchoolPaths.flat(marker.origin)
		)
		inverse = frame.affine_inverse()
		level = marker.origin.y
		size = anchor.approach
		alignment = anchor.camera_alignment
		alignment.x = maxf(0, alignment.x)
		alignment.y = maxf(alignment.x + 0.01, alignment.y)
		side = anchor.camera_side
		max_distance = pow(frame.y.length() * alignment.y, 2) + pow(frame.x.length() * 2.3, 2)
		normal = frame.y.normalized()

	func alignment_weight(local: Vector2, back: Vector2) -> float:
		var lengthwise: float = 1.0 - smoothstep(alignment.x, alignment.y, absf(local.y))
		var across: float = 1.0 - smoothstep(1.0, 2.3, absf(local.x))
		return across * lengthwise * smoothstep(0.7, 1.0, absf(normal.dot(back)))

	func centre(eye: Vector2, local: Vector2, back: Vector2, weight: float) -> Vector2:
		var offset: Vector2 = inverse * eye
		var forward: float = smoothstep(0.72, 0.94, normal.dot(back))
		var bias: float = side * forward * smoothstep(1.3, 3.8, local.y)
		offset.x = lerpf(offset.x, bias, weight)
		return frame * offset


func _init(
	scene: PackedScene = null,
	landscape: PackedScene = null,
	local: Node3D = null,
	local_step: float = 0.25
) -> void:
	if local:
		_isolated = true
		_source = local.scene_file_path
		_step = local_step
		var origin: Transform3D = Transform3D.IDENTITY
		var parent: Node3D = local.get_parent_node_3d()
		while parent:
			origin = parent.transform * origin
			parent = parent.get_parent_node_3d()
		layout.add_scene(local, 0, 2, origin)
		_anchors(local, origin)
		_region = layout.bounds(_step)
		return
	roofs = Rooflines.new()
	var source: PackedScene = scene if scene else load(COURT)
	register_scene(source)
	var valley: PackedScene = landscape if landscape else load("res://game/scenes/valley.tscn")
	register_scene(valley)
	register_scene(load("res://game/scenes/academy.tscn") as PackedScene)
	register_scene(load("res://game/scenes/wings.tscn") as PackedScene)
	NorthPlan.register(layout)
	SpirePlan.register(layout)
	if layout.machine:
		galleries = GalleryRoutes.new(self)
		var west: Vector2 = flat(School.point(waypoints["passage_west"]))
		var east: Vector2 = flat(School.point(waypoints["passage_east"]))
		passage = (west + east) / 2
	soil = GroundProfile.current()
	if not landscape and source.resource_path == COURT:
		_source = COURT


func register_scene(scene: PackedScene) -> void:
	_source = ""
	var level: Node3D = scene.instantiate() as Node3D
	layout.add_scene(level)
	_anchors(level, Transform3D.IDENTITY)
	level.free()
	_network = null


func _anchors(node: Node, origin: Transform3D) -> void:
	var pose: Transform3D = origin
	if node is Node3D:
		var spatial: Node3D = node
		pose = origin * spatial.transform
	pupils.visit(node, pose)
	if node is EstateTrail:
		trails.add(node as EstateTrail, pose)
	if roofs and node is WorldPiece:
		roofs.add(node as WorldPiece, pose)
	if node is BroomStadium:
		var stadium: BroomStadium = node
		pitch = stadium.field(pose)
	if node is ForestGlade:
		var forest: ForestGlade = node
		woodland.append(forest.area(pose))
	if node is Airspace:
		var roof: Airspace = node
		_airspace.append(roof.volume(pose))
	if node is LakeSurface:
		var lake: LakeSurface = node
		lakes.append(lake.basin(pose))
	if node is FacultyPortal:
		var portal: FacultyPortal = node
		if portal.residence:
			var suite: Campus = portal.residence.instantiate() as Campus
			suite.transform = pose
			layout.add_scene(suite, portal.access())
			_anchors(suite, Transform3D.IDENTITY)
			suite.free()
	if node is WorldAnchor:
		var marker: WorldAnchor = node
		match marker.kind:
			WorldAnchor.Kind.DESTINATION, WorldAnchor.Kind.WAYPOINT:
				var table: Dictionary[String,Dictionary] = (
					destinations if marker.kind == WorldAnchor.Kind.DESTINATION else waypoints
				)
				var id: String = marker.key
				if marker.get_parent() is ForestKeeper:
					var keeper: ForestKeeper = marker.get_parent()
					id = "glade%d" % keeper.identity
				table[id] = {
					"x": pose.origin.x,
					"y": pose.origin.y,
					"z": pose.origin.z,
					"title": marker.caption,
					"angle": pose.basis.get_euler().y,
					"chart": marker.chart_position,
					"icon": marker.symbol
				}
			WorldAnchor.Kind.SPAWN:
				if marker.index < spawns.size():
					spawns[marker.index] = pose.origin
					spawn_yaw[marker.index] = pose.basis.get_euler().y
			WorldAnchor.Kind.PASSAGE:
				if not marker.key.is_empty() and not trails.entrances.has(marker.key):
					trails.entrances[marker.key] = pose.origin
				var passage: Approach = Approach.new(pose, marker)
				_passages.append(passage)
				if marker.approach.x > 0 and marker.approach.y > 0:
					_approaches.append(passage)
	for child: Node in node.get_children():
		_anchors(child, pose)


func stop(index: int) -> Dictionary:
	return waypoints.get("class%d" % index, {})


func zone(at: Vector2, secret_mask: int = 0) -> String:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	return tile.zone if tile else ""


func site(key: String) -> Dictionary:
	return destinations.get(key, {})


func map_keys() -> Array[String]:
	var keys: Array[String] = []
	for key: String in School.info.siteOrder:
		if destinations.has(key):
			keys.append(key)
	for key: String in destinations:
		if not keys.has(key):
			keys.append(key)
	return keys


func align_stride(at: Vector2, height_now: float, motion: Vector2, delta: float) -> Vector2:
	for passage: Approach in _approaches:
		if absf(passage.level - height_now) > 1.1:
			continue
		var local: Vector2 = passage.inverse * at
		if local.y <= 0 or local.y >= passage.size.y or absf(local.x) >= passage.size.x * 0.5:
			continue
		var velocity: Vector2 = passage.inverse.basis_xform(motion)
		if velocity.y < -0.5 and absf(velocity.x) < 0.6:
			local.x *= exp(-delta * 8)
			return passage.frame * local
	return at


func align_eye(eye: Vector3, from: Vector3, yaw: float) -> Vector3:
	# Two thresholds can frame the same opening from opposite rooms. Use
	# the strongest alignment instead of the order of nodes in the scene.
	var best: float = 0.001
	var at: Vector2 = flat(from)
	var behind: Vector2 = Vector2(sin(yaw), cos(yaw))
	var result: Vector2 = flat(eye)
	for passage: Approach in _passages:
		if (
			absf(passage.level - from.y) > 3.6
			or passage.frame.origin.distance_squared_to(at) > passage.max_distance
		):
			continue
		var local: Vector2 = passage.inverse * at
		var weight: float = passage.alignment_weight(local, behind)
		if weight > best:
			result = passage.centre(flat(eye), local, behind, weight)
			best = weight
	return Vector3(result.x, eye.y, result.y)


func bake_routes() -> PackedByteArray:
	prepare()
	return RouteGrid.capture(_network, _step, layout, _base_flags, _base_height)


func _create_network() -> void:
	_network = AStarGrid2D.new()
	_network.region = _region
	_network.cell_size = Vector2.ONE * _step
	_network.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	_network.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	_network.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	_network.update()


func prepare() -> void:
	if _network:
		return
	var began: int = Time.get_ticks_usec() if LoadTrace.enabled else 0
	_create_network()
	if not _source.is_empty() and not OS.has_feature("editor"):
		var path: String = RouteGrid.path_for(_source)
		if (
			FileAccess.file_exists(path)
			and layout.restore(_network, _step, FileAccess.get_file_as_bytes(path))
		):
			if LoadTrace.enabled:
				LoadTrace.asset("baked_paths", _source.get_file(), began)
			return
	if _isolated:
		_network.fill_solid_region(_region, true)
		if layout.populate_local(_network, _step, _base_flags, _base_height):
			if LoadTrace.enabled:
				LoadTrace.asset("local_paths", str(_region), began)
			return
	else:
		_network.fill_solid_region(NORTH, true)
		for run: Array in soil.solids:
			_network.fill_solid_region(
				Rect2i(School.integer(run[0]), School.integer(run[1]), School.integer(run[2]), 1)
			)

	layout.populate(_network, _step, _base_flags, _base_height)
	if LoadTrace.enabled:
		LoadTrace.asset("paths", str(_region), began)


func _base_flags(at: Vector2) -> int:
	if _isolated:
		return LENS
	var part: GroundProfile.Tile = soil.tile(at)
	if not part:
		return 0
	return part.samples[part.offset(at)]


func _base_height(at: Vector2) -> float:
	return soil.height(at) if soil else 0.0


func flags(at: Vector2, secret_mask: int = 0) -> int:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	if tile:
		return tile.flags
	var area: int = _base_flags(at)
	if area & SKY:
		for zone_limit: Airspace.Zone in _airspace:
			if (
				zone_limit.bounds.has_point(at)
				and zone_limit.distance(at) <= zone_limit.landing_margin
			):
				area &= ~SKY
				break
	for lake: LakeSurface.Basin in lakes:
		if at.distance_squared_to(lake.centre) > lake.radius * lake.radius:
			continue
		if lake.on_pier(at):
			area |= PIER
		if lake.shore(at) > 0:
			area |= LAKE
	return area


func immersion(at: Vector2) -> float:
	for lake: LakeSurface.Basin in lakes:
		var depth: float = lake.depth(at)
		if depth > 0:
			return depth
	return 0


## The inter-city route can be active while the hero is still in a
## castle hallway or a town shop. Look up the local walls and roofing.
func layout_at(_point: Vector2) -> SceneLayout:
	return layout


func surface(at: Vector2, mask: int = 0) -> SceneLayout.Shape:
	return layout.floor_at(at, mask)


func height(at: Vector2, secret_mask: int = 0) -> float:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	return tile.level(at) if tile else _base_height(at)


func sole_height(at: Vector2, mask: int = 0) -> float:
	var tile: SceneLayout.Shape = surface(at, mask)
	if tile and tile.treads > 0:
		return tile.step_surface(at)
	return height(at, mask)


func snowy(at: Vector2, mask: int = 0) -> bool:
	var tile: SceneLayout.Shape = surface(at, mask)
	if tile and tile.winter_cover > 0:
		return tile.winter_cover == 1
	if tile and (tile.treads > 0 or tile.zone != "yard"):
		return false
	var area: int = flags(at, mask)
	if area & (LAKE | PIER | INSIDE) or _isolated:
		return false
	if tile:
		return tile.headroom > 5 and tile.elevation < 0.08
	return chamber(at, mask).is_empty()


func normal(at: Vector2, mask: int = 0, span: float = 0.22) -> Vector3:
	var across: Vector2 = Vector2.RIGHT * span
	var along: Vector2 = Vector2.DOWN * span
	var x: float = (height(at - across, mask) - height(at + across, mask)) / (2 * span)
	var z: float = (height(at - along, mask) - height(at + along, mask)) / (2 * span)
	return Vector3(x if absf(x) < 1.2 else 0.0, 1.0, z if absf(z) < 1.2 else 0.0).normalized()


func ground(at: Vector2, secret_mask: int = 0) -> Vector3:
	return Vector3(at.x, height(at, secret_mask), at.y)


func altitude(at: Vector2) -> float:
	if _isolated:
		return 14 + height(at)
	# The mountain ridge and the distant treeline follow the relief.
	# Buildings are evaluated below from their transformed model bounds.
	var ridge: float = minf(30, maxf(0, -at.y - 47) * 0.6)
	var border: float = 16.4 - maxf(0, 76 - absf(at.x)) * 0.6
	var natural: float = 14 + (_base_height(at) if at.y > 180 else ridge)
	var minimum: float = roofs.clearance(at, maxf(natural, border))
	var tower: Vector2 = ((at - Vector2(0, -68)).abs() - Vector2(29, 16)).max(Vector2.ZERO)
	minimum = maxf(minimum, 98.0 - 1.85 * tower.length())
	for zone_limit: Airspace.Zone in _airspace:
		if zone_limit.clearance > minimum:
			minimum = maxf(
				minimum, zone_limit.clearance - zone_limit.slope * zone_limit.distance(at)
			)
	return minimum


func name_at(at: Vector2, secret_mask: int = 0) -> String:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	if tile:
		return tile.location
	var part: GroundProfile.Tile = soil.tile(at) if soil else null
	if part:
		var label: String = soil.labels[part.samples[part.offset(at) + 1]]
		if not label.is_empty():
			return label
	if at.y < 19.6 and absf(at.x) < 33.0:
		if at.y < -12.4 and absf(at.x) > 10:
			return "Совятня" if at.x < 0 else "Сад"
		return "Двор замка"
	for key: String in ["hut", "mill"]:
		if (
			destinations.has(key)
			and at.distance_squared_to(flat(School.point(destinations[key]))) < 26.0
		):
			return destinations[key].title
	for lake: LakeSurface.Basin in lakes:
		if lake.shore(at) > -1.6 or lake.on_pier(at):
			return "Лунное озеро"
	for trees: ForestGlade.Grove in woodland:
		if trees.shade(Vector3(at.x, 0, at.y)) > 0.08:
			return trees.title
	if on_field(at):
		return pitch.title
	if at.y >= 180:
		return "Дальние луга"
	if at.y > 111:
		return "За виадуком"
	if absf(at.length() - 94.0) < 10.0 and at.y > 77:
		return "Звёздный мост"
	return "Долина"


static func flat(point: Vector3) -> Vector2:
	return Vector2(point.x, point.z)


func on_field(at: Vector2) -> bool:
	return pitch and pitch.distance(at) <= 1.0


func takeoff(at: Vector2, mask: int = 0) -> bool:
	if not flags(at, mask) & SKY or not can_step(at, mask):
		return false
	return not layout.blocked(at, height(at, mask), false, 0.37, mask)


func landing(at: Vector2) -> bool:
	return takeoff(at) and not flags(at) & LAKE


func dismount(point: Vector2, yaw: float) -> Vector2:
	for gap: float in [1.54, 1.08, 0.65]:
		for side: int in [0, 4, 1, -1, 3, -3, 2, -2]:
			var next: Vector2 = point + Vector2.LEFT.rotated(-yaw - PI * side / 4) * gap
			if landing(next) and clear_segment(point, next):
				return next
	return point


func chamber(at: Vector2, secret_mask: int = 0) -> String:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	if tile and tile.zone in School.TRIALS:
		return tile.zone
	return ""


func can_step(at: Vector2, secret_mask: int = 0) -> bool:
	var tile: SceneLayout.Shape = layout.floor_at(at, secret_mask)
	var surface: int = tile.flags if tile else _base_flags(at)
	if not surface & FLOOR:
		return false
	var y: float = tile.level(at) if tile else _base_height(at)
	return not layout.blocked(at, y, false, 0, secret_mask)


func lens_blocked(at: Vector3, secret_mask: int) -> bool:
	return (
		layout.blocked(flat(at), at.y, true, 0, secret_mask) or surface_blocks_eye(at, secret_mask)
	)


func surface_blocks_eye(at: Vector3, secret_mask: int) -> bool:
	var point: Vector2 = flat(at)
	if layout.machine:
		if layout.machine.holds(point) and layout.machine.covers_eye(at, secret_mask):
			return true
		var span: StairEngine.Span = layout.machine.span_for(secret_mask)
		if span:
			# A passenger is between two storeys. The view may stay under
			# the upper gallery until the last step.
			var access: int = secret_mask & ~StairEngine.LEVELS[3]
			return (
				_hides_eye(at, access | StairEngine.LEVELS[span.low])
				and _hides_eye(at, access | StairEngine.LEVELS[span.high])
			)
	return _hides_eye(at, secret_mask)


func _hides_eye(at: Vector3, secret_mask: int) -> bool:
	var point: Vector2 = flat(at)
	var region: SceneLayout.Shape = layout.floor_at(point, secret_mask)
	if region:
		var above: float = at.y - region.level(point)
		if region.storey > 0 and not region.flags & FLOOR:
			# An open well has no floor before the gallery below.
			return above < -4.2 or above > region.headroom
		return above < 0.32 or above > region.headroom
	var area: int = _base_flags(point)
	if not area & LENS:
		return true
	var level: float = at.y - _base_height(point)
	return level < 0.32 or (area & INSIDE != 0 and level > 4.12)


func slide(origin: Vector2, movement: Vector2, secret_mask: int) -> Vector2:
	var point: Vector2 = origin
	var count: int = maxi(1, ceili(movement.length() / 0.115))
	var step: Vector2 = movement / count
	for i: int in range(count):
		var next: Vector2 = point + step
		if can_step(next, secret_mask):
			point = next
		elif can_step(Vector2(next.x, point.y), secret_mask):
			point.x = next.x
		elif can_step(Vector2(point.x, next.y), secret_mask):
			point.y = next.y
	return point


func clear_segment(start: Vector2, end: Vector2, secret_mask: int = 0) -> bool:
	var steps: int = maxi(1, ceili(start.distance_to(end) * 12.0))
	if not soil or steps < 7:
		return _sample_range(start, end, secret_mask, steps, 1, steps)
	# Walk the original sample indices in spans, splitting at every 4 m
	# bucket edge. The country road has its own can_step and uses the
	# pointwise path above, as do the small individual building grids.
	var stride: Vector2 = (end - start) / steps
	var positive: Vector2 = Vector2(1 if stride.x > 0 else 0, 1 if stride.y > 0 else 0)
	var rate: Vector2 = Vector2(
		1.0 / stride.x if stride.x else 0., 1.0 / stride.y if stride.y else 0.
	)
	var index: int = 1
	while index <= steps:
		var first: Vector2 = start.lerp(end, float(index) / steps)
		var key: Vector2i = SceneLayout._key(first)
		var edge: Vector2 = (Vector2(key) + positive) * SceneLayout.BUCKET
		var span: Vector2 = (edge - first) * rate
		var last_index: int = steps
		if stride.x:
			last_index = mini(last_index, index + maxi(0, floori(span.x - 0.0001)))
		if stride.y:
			last_index = mini(last_index, index + maxi(0, floori(span.y - 0.0001)))
		var last: Vector2 = start.lerp(end, float(last_index) / steps)
		if SceneLayout._key(last) != key:
			if not _sample_range(start, end, secret_mask, steps, index, last_index):
				return false
		elif not _walk_range(start, end, secret_mask, steps, key, index, last_index):
			return false
		index = last_index + 1
	return true


func _walk_range(
	start: Vector2, end: Vector2, mask: int, steps: int, key: Vector2i, low: int, high: int
) -> bool:
	if high - low <= 3:
		return _sample_range(start, end, mask, steps, low, high)
	var first: Vector2 = start.lerp(end, float(low) / steps)
	var last: Vector2 = start.lerp(end, float(high) / steps)
	match layout.walk_span(key, first, last, mask):
		SceneLayout.Passage.CLEAR:
			return true
		SceneLayout.Passage.CLOSED:
			return false
		SceneLayout.Passage.GROUND:
			var tile: GroundProfile.Tile = soil.covering(first, last)
			if not tile:
				return _sample_range(start, end, mask, steps, low, high)
			return tile.all_have(FLOOR, start, end, steps, low, high)
	# Only ambiguous strips need another test. Retain the same original
	# sample indices at arches and where two storeys overlap on the map.
	var middle: int = (low + high) >> 1
	return (
		_walk_range(start, end, mask, steps, key, low, middle)
		and _walk_range(start, end, mask, steps, key, middle + 1, high)
	)


func _sample_range(
	start: Vector2, end: Vector2, secret_mask: int, steps: int, first: int, last: int
) -> bool:
	for i: int in range(first, last + 1):
		var point: Vector2 = start.lerp(end, float(i) / steps)
		if not can_step(point, secret_mask):
			return false
	return true


func nearest(at: Vector2, radius: int = 7, for_flight: bool = false) -> Vector2:
	var valid: bool = landing(at) if for_flight else can_step(at)
	if valid:
		return at
	for index: int in range(1, radius * 2 + 1):
		var distance: float = index * _step
		var sides: int = 7 + index * 3
		for i: int in range(sides):
			var point: Vector2 = at + Vector2.from_angle(TAU * i / sides) * distance
			if not can_step(point):
				continue
			if not for_flight or landing(point):
				return point
	return Vector2.INF


func _grid_point(at: Vector2, mask: int) -> Vector2i:
	var center: Vector2i = Vector2i((at / _step).round())
	var found: Vector2i = Vector2i.MAX
	var best: float = INF
	for ring: int in range(7):
		for x: int in range(-ring, ring + 1):
			for y: int in range(-ring, ring + 1):
				if maxi(absi(x), absi(y)) != ring:
					continue
				var cell: Vector2i = center + Vector2i(x, y)
				if not _region.has_point(cell) or _network.is_point_solid(cell):
					continue
				var point: Vector2 = Vector2(cell) * _step
				var gap: float = at.distance_squared_to(point)
				if gap < best and clear_segment(at, point, mask):
					best = gap
					found = cell
		if best < INF:
			break
	return found


## Storey and turning flight below a walker at this point. Outside the
## tall halls the temporary bits are cleared, the rest stay unchanged.
func settle(at: Vector2, mask: int) -> int:
	var machine: StairEngine = layout.machine
	if not machine:
		return mask
	var access: int = mask & ~StairEngine.TRANSIENT
	if not layout.in_storeys(at):
		return access
	var tile: SceneLayout.Shape = layout.floor_at(at, mask)
	var level: float = tile.level(at) if tile else _base_height(at)
	var storey: int = clampi(floori((level - machine.base) / StairEngine.STOREY + 0.5), 0, 3)
	if storey == 0:
		access |= StairEngine.GROUND
	return access | StairEngine.LEVELS[storey] | (tile.ride if tile else 0)


func machine() -> StairEngine:
	return layout.machine


## The flight that the last compass route has to wait for.
func awaited() -> StairEngine.Link:
	return galleries.waiting if galleries else null


func route(start: Vector2, goal: Vector2, mask: int = 0) -> PackedVector2Array:
	if galleries:
		galleries.waiting = null
		if goal.is_equal_approx(passage):
			return _enter_passage(start, mask)
		if mask & StairEngine.TRANSIENT:
			var tile: SceneLayout.Shape = layout.floor_at(start, mask)
			if (
				tile
				and (tile.storey > 0 or tile.ride or tile.required_mask & StairEngine.TRANSIENT)
			):
				if tile.required_mask & StairEngine.GROUND:
					return _leave_passage(start, goal, mask)
				return galleries.find(start, goal, mask)
			mask &= ~StairEngine.TRANSIENT
	if (mask & STUDENT) and (mask & FAMILY):
		var target_high: bool = zone(goal, mask | UPSTAIRS) in ["boys", "balcony"]
		var start_high: bool = (mask & UPSTAIRS) != 0
		if target_high != start_high:
			for i: int in range(School.HOUSES.size()):
				if not mask & (4 << i):
					continue
				var key: String = School.HOUSES[i] + "_ramp"
				if not waypoints.has(key):
					break
				var turn: Vector2 = flat(School.point(waypoints[key]))
				var first: PackedVector2Array = _path(start, turn, mask)
				var last: PackedVector2Array = _path(turn, goal, mask ^ UPSTAIRS)
				if first.is_empty() or last.is_empty():
					return PackedVector2Array()
				first.append_array(last)
				return first
	if not trails.routes.is_empty():
		var turns: PackedVector2Array = trails.bends(start, goal, destinations, on_field(start))
		if not turns.is_empty():
			return _via(start, turns, goal, mask)
	return _path(start, goal, mask)


## The regular grid sees the landing on top of the secret passage. First
## reach the nearer hall, then cross the tapestry at ground level.
func _enter_passage(start: Vector2, mask: int) -> PackedVector2Array:
	if mask & StairEngine.GROUND and clear_segment(start, passage, mask):
		return PackedVector2Array([passage])
	var key: String = "passage_west" if start.x < passage.x else "passage_east"
	var mouth: Vector2 = flat(School.point(waypoints[key]))
	var path: PackedVector2Array = route(start, mouth, mask)
	if not path.is_empty() and not galleries.waiting:
		path.append(passage)
	return path


## The way under the grand stair lies below another walkable floor. Walk
## out through the arch nearer to the goal before using the main network.
func _leave_passage(start: Vector2, goal: Vector2, mask: int) -> PackedVector2Array:
	var best: PackedVector2Array = []
	var shortest: float = INF
	for key: String in ["passage_west", "passage_east"]:
		var mouth: Vector2 = flat(School.point(waypoints[key]))
		var rest: PackedVector2Array = _path(mouth, goal, mask & ~StairEngine.TRANSIENT)
		if rest.is_empty():
			continue
		var length: float = start.distance_to(mouth)
		var here: Vector2 = mouth
		for point: Vector2 in rest:
			length += here.distance_to(point)
			here = point
		if length < shortest:
			shortest = length
			best = [mouth]
			best.append_array(rest)
	return best


func _via(
	start: Vector2, turns: PackedVector2Array, goal: Vector2, mask: int
) -> PackedVector2Array:
	var result: PackedVector2Array = []
	var here: Vector2 = start
	turns.append(goal)
	for i: int in range(turns.size()):
		var aim: Vector2 = turns[i]
		var finish: bool = i == turns.size() - 1
		if not finish and (here.distance_to(aim) < 0.12 or not can_step(aim, mask)):
			continue
		var leg: PackedVector2Array = _path(here, aim, mask)
		if leg.is_empty():
			if finish:
				return _path(start, goal, mask)
			continue
		result.append_array(leg)
		here = aim
	return result


func _path(start: Vector2, goal: Vector2, mask: int) -> PackedVector2Array:
	var result: PackedVector2Array = []
	if clear_segment(start, goal, mask):
		result.append(goal)
		return result
	prepare()
	layout.set_access(_network, _step, mask, _base_flags, _base_height)
	var first: Vector2i = _grid_point(start, mask)
	var last: Vector2i = _grid_point(goal, mask)
	if first == Vector2i.MAX or last == Vector2i.MAX:
		return result
	return straighten(start, _network.get_point_path(first, last), goal, mask)


## Keep only the corners of a path along the grid.
func straighten(
	start: Vector2, cells: PackedVector2Array, goal: Vector2, mask: int
) -> PackedVector2Array:
	var result: PackedVector2Array = []
	if cells.is_empty():
		return result
	cells.append(goal)
	return _smooth(start, cells, mask)


func _smooth(start: Vector2, cells: PackedVector2Array, mask: int) -> PackedVector2Array:
	var result: PackedVector2Array = []
	var anchor: Vector2 = start
	var index: int = 0
	while index < cells.size():
		var reach: int = index
		var stride: int = 1
		while reach + stride < cells.size() and clear_segment(anchor, cells[reach + stride], mask):
			reach += stride
			stride = mini(stride * 2, 48)
		while stride > 1:
			stride = stride >> 1
			if reach + stride < cells.size() and clear_segment(anchor, cells[reach + stride], mask):
				reach += stride
		if reach == index and not clear_segment(anchor, cells[reach], mask):
			return PackedVector2Array()
		anchor = cells[reach]
		result.append(anchor)
		index = reach + 1
	return result
