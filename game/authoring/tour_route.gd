@tool
class_name TourRoute
extends Path3D

## The authored curve, the passenger sockets and the pier all share the
## same local frame. Editing a curve also moves the parked vehicle.
enum Journey { BALLOON, LAUNCH }
@export var journey: Journey
@export_range(4, 90, 0.1) var duration: float = 20
@export var destination: String = "balloons"
@export var title: String = "Над Цветогорьем"
@export var subtitle: String = "Панорама города"
@export var leave_text: String = "Завершить полёт"
@export_node_path("WorldAnchor") var landing_site: NodePath
@export_node_path("SchoolTrigger") var boarding_area: NodePath
@export_node_path("WorldPiece") var vehicle: NodePath
@export_node_path("Path3D") var camera_path: NodePath
@export_node_path("Node3D") var shadow: NodePath
@export_range(0, 1, 0.001) var preview_progress: float = 0:
	set(value):
		preview_progress = value
		if Engine.is_editor_hint():
			_preview()

var transport: WorldPiece
var arrival: WorldAnchor
var entry: SchoolTrigger
var hero: Marker3D
var pet: Marker3D
var view: Path3D
var shade: Node3D
var direction: Vector3
var travelled: float = 0
var length: float = 0


func _ready() -> void:
	transport = get_node_or_null(vehicle) as WorldPiece
	if not transport:
		return
	hero = transport.get_node("Пассажир") as Marker3D
	pet = transport.get_node("Питомец") as Marker3D
	arrival = get_node_or_null(landing_site) as WorldAnchor
	entry = get_node_or_null(boarding_area) as SchoolTrigger
	view = get_node_or_null(camera_path) as Path3D
	shade = get_node_or_null(shadow) as Node3D
	curve_changed.connect(_preview)
	_preview()


func _preview() -> void:
	if not transport or not curve or curve.point_count < 2:
		return
	length = curve.get_baked_length()
	sample(preview_progress if Engine.is_editor_hint() else 0.0)


func sample(progress: float, steering: float = 1.0, lean: Vector3 = Vector3.ZERO) -> void:
	travelled = clampf(progress, 0, 1) * length
	var pose: Transform3D = Transform3D.IDENTITY
	pose.origin = curve.sample_baked(travelled, true)
	if journey == Journey.LAUNCH:
		var before: Vector3 = curve.sample_baked(maxf(0, travelled - 0.12), true)
		var after: Vector3 = curve.sample_baked(minf(length, travelled + 0.12), true)
		direction = before.direction_to(after)
		pose.origin.y += lean.y
		var yaw: float = atan2(-direction.x, -direction.z)
		pose.basis = Basis.from_euler(Vector3(lean.x, yaw * steering, lean.z))
	elif shade:
		var local: Vector3 = position + basis * pose.origin
		local.y = 0.05 if local.y > 1 else 0.116
		if Engine.is_editor_hint():
			var source: WorldPiece = shade as WorldPiece
			if source and source.art:
				source.art.position = source.transform.affine_inverse() * local
		else:
			shade.position = local
	if Engine.is_editor_hint():
		if transport.art:
			transport.art.transform = transport.transform.affine_inverse() * pose
	else:
		transport.transform = pose


func idle(seconds: float) -> void:
	if journey == Journey.LAUNCH:
		var lean: Vector3 = Vector3(
			0.017 * sin(seconds * 1.87), 0.035 * sin(seconds * 1.63), 0.027 * cos(seconds * 1.45)
		)
		sample(0, 0, lean)
	else:
		sample(0)
