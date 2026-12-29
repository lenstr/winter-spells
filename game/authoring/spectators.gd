@tool
class_name SpectatorBank
extends Node3D

## Places are relative to the terrace, which faces its local +Z.
## The two cushions beside the centre aisle are reserved for players.
@export_group("Места учеников")
@export_range(0, 4) var row: int = 2:
	set(value):
		row = value
		_preview()
@export var approach: Vector3 = Vector3(0, 0, 4.85)
@export var camera_offset: Vector3 = Vector3(0.27, 2.64, 2.43)
@export_group("Зрители")
@export_enum("Златокрыл", "Лунолесье", "Звездочёт", "Мореглас") var faculty: int = 0:
	set(value):
		faculty = value
		_preview()
@export var preview: bool = true:
	set(value):
		preview = value
		_preview()
@export_range(0, 1, 0.01) var preview_cheer: float = 0:
	set(value):
		preview_cheer = value
		if Engine.is_editor_hint() and seats:
			wave(0, preview_cheer)

static var _sockets: Dictionary = {}
var seats: Node3D
var _arms: Array[Gestures] = []
var capacity: int = 0


class Gestures:
	var base: Array[Transform3D] = []
	var phases: PackedFloat32Array = []
	var batch: MultiMesh
	var flags: bool

	func _init(cloud: MultiMeshInstance3D, rows: Array, holding: bool) -> void:
		flags = holding
		batch = cloud.multimesh
		cloud.extra_cull_margin = 1.7
		for row: Array in rows:
			base.append(ArtPack._matrix(row))
			phases.append(School.number(row[12]))

	func update(time: float, cheer: float) -> void:
		for i: int in range(base.size()):
			var swing: float = sin(time * 4.7 + phases[i])
			var lift: float = 1.0 if flags else 0.027 * (1 + swing) + 0.946 * cheer
			var turn: Vector3 = Vector3(
				-2.39 + 2.12 * lift, 0, -0.174 + lift * (0.32 * swing - 0.21)
			)
			var pose: Transform3D = base[i]
			pose.basis *= Basis.from_euler(turn, EULER_ORDER_ZXY)
			batch.set_instance_transform(i, pose)


func _ready() -> void:
	if Engine.is_editor_hint():
		_preview()
	else:
		hide()


func _preview() -> void:
	if not Engine.is_editor_hint() or not is_inside_tree():
		return
	if seats:
		seats.hide()
		seats.queue_free()
		seats = null
	if preview:
		fill()
		wave(0, preview_cheer)


func seat(slot: int) -> Vector3:
	var side: float = -1.0 if slot == 0 else 1.0
	return Vector3(1.025 * side, 1.66 + row * 0.66, 2.31 - row * 1.12)


func _reserved(point: Vector3) -> bool:
	# Hand sockets are offset from the matching spectator's centre.
	var centre: Vector3 = seat(0)
	# Keep the aisle clear behind the pupils as well. A fan's hat in the
	# next row would otherwise fill the lower half of a portrait viewport.
	var in_column: bool = absf(absf(point.x) - absf(centre.x)) < 0.45
	return in_column and absf(point.z - centre.z + 0.56) < 1.02


func _free_cushions(cloud: MultiMeshInstance3D) -> void:
	# A packed crowd is shared by the editor and both cameras. Filter a
	# private copy and leave transforms and colours of the other fans intact.
	var source: MultiMesh = cloud.multimesh
	var data: PackedFloat32Array = source.buffer
	var kept: PackedFloat32Array = []
	for i: int in range(source.instance_count):
		var start: int = i * 16
		var point: Vector3 = Vector3(data[start + 3], data[start + 7], data[start + 11])
		if not _reserved(point):
			kept.append_array(data.slice(start, start + 16))
	if kept.size() == data.size():
		return
	var private_rows: MultiMesh = source.duplicate() as MultiMesh
	private_rows.instance_count = kept.size() >> 4
	private_rows.buffer = kept
	cloud.multimesh = private_rows


func fill() -> void:
	if seats:
		return
	if _sockets.is_empty():
		_sockets = School.read("spectators")
	_arms.clear()
	capacity = 0
	var pack: ArtPack = ArtPack.get_pack("tournament")
	var house: String = School.HOUSES[faculty]
	seats = pack.make("supporters_" + house)
	add_child(seats)
	for part: Node in seats.get_children():
		if part is MultiMeshInstance3D:
			_free_cushions(part as MultiMeshInstance3D)
	for kind: String in ["flags_", "hands_"]:
		var id: String = kind + house
		var rows: Array = []
		for socket: Array in _sockets[id]:
			if not _reserved(ArtPack._matrix(socket).origin):
				rows.append(socket)
		var cloud: MultiMeshInstance3D = pack.batch(id, rows.size(), seats)
		_arms.append(Gestures.new(cloud, rows, kind == "flags_"))
		capacity += rows.size()


func wave(time: float, cheer: float) -> void:
	for gestures: Gestures in _arms:
		gestures.update(time, cheer)
