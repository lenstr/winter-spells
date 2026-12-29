@tool
class_name SortingTable
extends Node3D

## All points are local to the same table as the seats, runner and dishes.
## On the opposite side of the aisle the pupils enter in reverse order.
@export_enum("Златокрыл", "Лунолесье", "Звездочёт", "Мореглас") var house: int:
	set(value):
		house = value
		_dress()
@export var reverse_order: bool:
	set(value):
		reverse_order = value
		_dress()

@onready var sign: WorldPiece = $Sign
@onready var cloth: WorldPiece = $Damask
@onready var dishes: WorldPiece = $Dishes
@onready var approach: Node3D = $Approach
@onready var seats: Array[Marker3D] = [$Bench/Hero, $Bench/First, $Bench/Second, $Bench/Third]
var sign_height: float


func _ready() -> void:
	_dress()
	sign_height = sign.position.y
	if Engine.is_editor_hint():
		set_notify_transform(true)
		_preview_sign()


func _notification(what: int) -> void:
	if what == NOTIFICATION_TRANSFORM_CHANGED and Engine.is_editor_hint():
		_preview_sign()


func _preview_sign() -> void:
	if sign and sign.art and is_inside_tree():
		sign.art.rotation.y = -global_rotation.y


func _dress() -> void:
	if not is_node_ready():
		return
	sign.model = "sign" + str(house)
	cloth.model = "cloth" + str(house)
	dishes.model = "table" + str(house)
	approach.scale.z = -1.0 if reverse_order else 1.0
	if Engine.is_editor_hint():
		_preview_sign()


func place(index: int) -> Marker3D:
	return seats[index ^ 1 if reverse_order else index]


func path(start: Vector3, index: int) -> Curve3D:
	var seat: Marker3D = place(index)
	var points: PackedVector3Array = [start]
	for marker: Node in approach.get_children():
		if marker is Marker3D:
			points.append((marker as Marker3D).global_position)
	var back: Marker3D = seat.get_node("Behind")
	points.append(back.global_position)
	points.append(seat.global_position)
	var route: Curve3D = Curve3D.new()
	route.bake_interval = 0.046
	for i: int in range(points.size()):
		var point: Vector3 = points[i]
		var incoming: Vector3 = point - points[maxi(i - 1, 0)]
		var outgoing: Vector3 = points[mini(i + 1, points.size() - 1)] - point
		var axis: Vector3 = (incoming.normalized() + outgoing.normalized()).normalized()
		var reach: float = minf(incoming.length(), outgoing.length()) * 0.32
		route.add_point(point, -axis * reach, axis * reach)
	return route


func face_camera(eye: Camera3D, time: float) -> void:
	sign.position.y = sign_height + 0.037 * sin((time + position.z + signf(position.x)) * 1.5)
	var distance: float = sign.global_position.distance_to(eye.global_position)
	sign.visible = distance > 0.95
	if sign.visible:
		var factor: float = maxf(0.001, smoothstep(0.95, 3.65, distance))
		sign.global_basis = eye.global_basis.orthonormalized().scaled(Vector3.ONE * factor)
