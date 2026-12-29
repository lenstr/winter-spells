@tool
class_name PrisonBars
extends Node3D

## A row of bars along local X. The leaf shares the middle of the row.
@export_range(0.4, 20, 0.05) var width: float = 6:
	set(value):
		width = value
		_queue()
@export_range(0.4, 8, 0.05) var height: float = 4:
	set(value):
		height = value
		_queue()
@export_range(0.12, 1.2, 0.01) var spacing: float = 0.42:
	set(value):
		spacing = value
		_queue()
@export_range(0.01, 0.12, 0.001) var radius: float = 0.045:
	set(value):
		radius = value
		_queue()
@export var metal: Color = Color(0.2, 0.135, 0.062):
	set(value):
		metal = value
		_queue()
@export_group("Дверь")
## Zero leaves plain bars without a door.
@export_range(0, 3, 0.05) var door: float = 0:
	set(value):
		door = value
		_queue()
@export_range(1, 6, 0.05) var door_height: float = 2.6:
	set(value):
		door_height = value
		_queue()

var _art: MeshInstance3D
var _pending: bool = false


func _ready() -> void:
	_build()


func _queue() -> void:
	if not is_inside_tree() or _pending:
		return
	_pending = true
	_build.call_deferred()


func _build() -> void:
	_pending = false
	if _art:
		_art.queue_free()
	var work: StoneMesh = StoneMesh.new()
	var half: float = width * 0.5
	var leaf: float = door * 0.5
	var count: int = maxi(1, roundi(width / spacing))
	for i: int in range(count + 1):
		var x: float = -half + width * i / count
		var low: float = 0
		if door > 0 and absf(x) < leaf + spacing * 0.2:
			low = door_height
		_bar(work, x, low, height)
	for y: float in [0.09, height * 0.5, height - 0.12]:
		if door > 0 and y < door_height:
			_rail(work, -half, -leaf, y)
			_rail(work, leaf, half, y)
		else:
			_rail(work, -half, half, y)
	if door > 0:
		_door(work, leaf)
	_art = StoneMesh.attach(self, work, "coral")


func _bar(work: StoneMesh, x: float, low: float, high: float) -> void:
	work.rod(Vector3(x, low, 0), Vector3(x, high, 0), radius, 8, metal, -0.55)
	var collar: float = low + 0.62 * (high - low)
	work.ball(Vector3(x, collar, 0), Vector3(1.9, 1.15, 1.9) * radius, metal * 1.25, -0.7, 8)


func _rail(work: StoneMesh, from: float, to: float, y: float) -> void:
	if to - from < 0.05:
		return
	var size: Vector3 = Vector3(to - from, 0.1, 0.075)
	work.block(
		Transform3D(Basis.IDENTITY, Vector3((from + to) * 0.5, y, 0)),
		size,
		0.02,
		metal * 0.85,
		-0.5
	)


func _door(work: StoneMesh, leaf: float) -> void:
	var frame: Color = metal * 1.3
	for side: int in [-1, 1]:
		var size: Vector3 = Vector3(0.13, door_height, 0.15)
		var at: Vector3 = Vector3(side * leaf, door_height * 0.5, 0)
		work.block(Transform3D(Basis.IDENTITY, at), size, 0.03, frame, -0.62)
	var lintel: Vector3 = Vector3(door + 0.13, 0.15, 0.15)
	work.block(Transform3D(Basis.IDENTITY, Vector3(0, door_height, 0)), lintel, 0.03, frame, -0.62)
	var count: int = maxi(2, roundi(door / (spacing * 0.8)))
	for i: int in range(1, count):
		var x: float = -leaf + door * i / count
		work.rod(Vector3(x, 0.05, 0.02), Vector3(x, door_height, 0.02), radius, 8, metal, -0.55)
	for y: float in [0.16, door_height * 0.46, door_height - 0.2]:
		var size: Vector3 = Vector3(door, 0.12, 0.1)
		work.block(Transform3D(Basis.IDENTITY, Vector3(0, y, 0.02)), size, 0.02, metal, -0.55)
	# A pearl shell covers the lock on the corridor side.
	var lock: Vector3 = Vector3(leaf - 0.2, door_height * 0.46, -0.09)
	work.ball(lock, Vector3(0.2, 0.2, 0.075), Color(0.42, 0.29, 0.1), -0.85, 14)
	work.ball(lock + Vector3(0, 0.02, -0.06), Vector3.ONE * 0.062, Color(0.72, 0.8, 0.78), -0.2)
	for i: int in range(5):
		var angle: float = PI * (0.18 + 0.16 * i)
		var ray: Vector3 = Vector3(cos(angle), sin(angle), 0) * 0.18
		work.rod(
			lock + Vector3(0, -0.05, -0.05),
			lock + ray + Vector3.FORWARD * 0.045,
			0.014,
			6,
			Color(0.5, 0.35, 0.12),
			-0.85
		)
