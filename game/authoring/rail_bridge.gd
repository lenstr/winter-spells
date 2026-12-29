@tool
class_name RailBridge
extends SchoolSector

## The points controlling the train and every arch are the same editable
## piers. The track is a smooth curve through their rail heads.
signal track_changed

@export_node_path("Node3D") var piers: NodePath
@export_node_path("Marker3D") var stop_marker: NodePath
@export_node_path("Node3D") var boarding: NodePath
@export_node_path("Node3D") var train_node: NodePath
@export var arch: PackedScene
@export_range(0.01, 2.0, 0.01) var bend: float = 1.0

var track: Curve3D
var length: float = 0
var stop: float = 0
var _arches: Node3D
var _last: int = 0
var _clock: float = 0


func _ready() -> void:
	set_process(Engine.is_editor_hint())
	fit()


func _process(delta: float) -> void:
	_clock += delta
	if _clock > 0.15:
		_clock = 0
		fit()


func supports() -> Array[RailPier]:
	var result: Array[RailPier] = []
	var branch: Node = get_node_or_null(piers)
	if branch:
		for item: Node in branch.get_children():
			if item is RailPier:
				result.append(item as RailPier)
	return result


func local_pose(node: Node3D) -> Transform3D:
	var pose: Transform3D = node.transform
	var parent: Node3D = node.get_parent_node_3d()
	while parent and parent != self:
		pose = parent.transform * pose
		parent = parent.get_parent_node_3d()
	return pose


func fit() -> void:
	var line: Array[RailPier] = supports()
	var points: PackedVector3Array = []
	var styles: PackedStringArray = []
	for pier: RailPier in line:
		points.append(local_pose(pier) * (Vector3.UP * pier.rail_height))
		styles.append(pier.span)
	var station: Marker3D = get_node_or_null(stop_marker) as Marker3D
	var destination: Vector3 = local_pose(station).origin if station else Vector3.ZERO
	var landing: Boarding = get_node_or_null(boarding) as Boarding
	var train: ExpressTrain = get_node_or_null(train_node) as ExpressTrain
	var formation: Array = []
	if landing and train:
		formation = [
			train.spacing,
			train.carriages,
			local_pose(landing),
			landing.edge,
			landing.approach,
			landing.sign
		]
	var fingerprint: int = hash([points, styles, bend, arch, destination, formation])
	if track and _last == fingerprint:
		return
	_last = fingerprint
	track = Curve3D.new()
	track.bake_interval = 0.19
	if _arches:
		_arches.free()
	_arches = Node3D.new()
	_arches.name = "Пролёты"
	add_child(_arches)
	for i: int in range(points.size()):
		var previous: Vector3 = points[maxi(i - 1, 0)]
		var after: Vector3 = points[mini(i + 1, points.size() - 1)]
		var tangent: Vector3 = (after - previous).normalized() * bend / 3.0
		track.add_point(
			points[i],
			-tangent * points[i].distance_to(previous),
			tangent * points[i].distance_to(after)
		)
	length = track.get_baked_length()
	stop = track.get_closest_offset(destination) if length > 0.1 else 0
	if arch:
		for i: int in range(points.size() - 1):
			_link(i, line[i], points[i], points[i + 1])
	if landing and train:
		landing.arrange(self, train.spacing, train.carriages)
	track_changed.emit()


func _link(index: int, pier: RailPier, start: Vector3, end: Vector3) -> void:
	var gap: Vector3 = end - start
	if gap.length() < 0.1:
		return
	var piece: WorldPiece = arch.instantiate() as WorldPiece
	piece.model = pier.span
	piece.name = "Пролёт%d" % (index + 1)
	var across: Vector3 = gap.normalized().cross(Vector3.UP).normalized()
	var up: Vector3 = across.cross(gap.normalized())
	var scale_y: float = pier.rail_height / 17.93
	var frame: Basis = Basis(gap / 12.0, up * scale_y, across)
	piece.transform = Transform3D(frame, track.sample(index, 0.5) - up * pier.rail_height)
	_arches.add_child(piece)


func frame(offset: float) -> Transform3D:
	if not track or length < 0.1:
		return Transform3D.IDENTITY
	var at: float = clampf(offset, 0, length)
	var point: Vector3 = track.sample_baked(at, true)
	var before: Vector3 = track.sample_baked(maxf(at - 0.18, 0), true)
	var after: Vector3 = track.sample_baked(minf(at + 0.18, length), true)
	var tangent: Vector3 = (after - before).normalized()
	var across: Vector3 = tangent.cross(Vector3.UP).normalized()
	var basis_now: Basis = Basis(tangent, across.cross(tangent), across)
	return Transform3D(basis_now, point + tangent * (offset - at))


func camera_restriction(at: Vector3) -> float:
	if not track or track.point_count < 2:
		return 0
	var rail: Vector3 = to_global(track.get_closest_point(to_local(at)))
	var gap: Vector2 = Vector2(rail.x - at.x, rail.z - at.z)
	var near: float = 1.0 - smoothstep(14, 24, gap.length())
	return near * (1.0 - smoothstep(-3, 9, at.y - rail.y))
