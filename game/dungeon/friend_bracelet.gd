@tool
class_name FriendBracelet
extends Node3D

## Emma's braided bracelet with two small bells. It hangs from the origin.
@export_range(0.03, 0.6, 0.005) var radius: float = 0.13:
	set(value):
		radius = value
		_queue()
@export var threads: PackedColorArray = [
	Color(0.86, 0.13, 0.24), Color(0.98, 0.62, 0.12), Color(0.1, 0.62, 0.66)
]:
	set(value):
		threads = value
		_queue()

const GOLD: Color = Color(0.78, 0.48, 0.1)
var bells: Array[Node3D] = []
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
	for bell: Node3D in bells:
		bell.queue_free()
	bells.clear()
	var work: StoneMesh = StoneMesh.new()
	var centre: Vector3 = Vector3.DOWN * radius
	var steps: int = 60
	for i: int in range(threads.size()):
		var path: PackedVector3Array = []
		var thick: PackedFloat32Array = []
		for step: int in range(steps + 1):
			var angle: float = TAU * step / steps
			var twist: float = angle * 10 + TAU * i / threads.size()
			var out: Vector3 = Vector3(sin(angle), cos(angle), 0)
			var spread: float = radius * 0.105
			path.append(
				centre + out * (radius + cos(twist) * spread) + Vector3.BACK * sin(twist) * spread
			)
			thick.append(radius * 0.087)
		work.tube(path, thick, 6, threads[i])
	_art = StoneMesh.attach(self, work, "coral")
	for side: int in [-1, 1]:
		var bell: Node3D = Node3D.new()
		bell.position = centre + Vector3(sin(side * 0.42), -cos(side * 0.42), 0) * radius * 1.08
		add_child(bell, false, Node.INTERNAL_MODE_BACK)
		bells.append(bell)
		var body: StoneMesh = StoneMesh.new()
		var size: float = radius * 0.3
		body.ball(Vector3.DOWN * size * 1.15, Vector3.ONE * size, GOLD, -0.9, 14)
		body.tube(
			[Vector3.ZERO, Vector3.DOWN * size * 0.3], [size * 0.22, size * 0.3], 6, GOLD, -0.9
		)
		body.block(
			Transform3D(Basis.IDENTITY, Vector3.DOWN * size * 1.95),
			Vector3(size * 1.3, size * 0.5, size * 0.17),
			0.002,
			Color(0.06, 0.03, 0.02)
		)
		StoneMesh.attach(bell, body, "coral")


## Swing both bells with the hand that carries them.
func ring(angle: float) -> void:
	for i: int in range(bells.size()):
		bells[i].rotation = Vector3(angle * (0.7 - 0.3 * i), 0, angle * (1 if i else -1))
