@tool
class_name MouseHole
extends Node3D

## A stone is missing in the corner. The origin lies on the floor at the face
## of the wall, local +Z leads through it. A grate shuts the way on duty.
@export_range(0.3, 1.2, 0.01) var width: float = 0.62:
	set(value):
		width = value
		_queue()
@export_range(0.3, 1.2, 0.01) var height: float = 0.55:
	set(value):
		height = value
		_queue()
@export_range(0.8, 4, 0.05) var depth: float = 2:
	set(value):
		depth = value
		_queue()
@export var tint: Color = Color(0.05, 0.12, 0.175):
	set(value):
		tint = value
		_queue()
## Zero is shut. The grate slides up behind the stones of the wall.
@export_range(0, 1, 0.01) var opened: float = 0:
	set(value):
		opened = value
		_lift()

const IRON: Color = Color(0.25, 0.17, 0.075)
const FISSURE: Color = Color(0.004, 0.012, 0.02)
const GLOW: Color = Color(0.16, 0.72, 0.8)
var _art: MeshInstance3D
var _grate: MeshInstance3D
var _pending: bool = false


func _ready() -> void:
	_build()


func _queue() -> void:
	if not is_inside_tree() or _pending:
		return
	_pending = true
	_build.call_deferred()


func _lift() -> void:
	if _grate:
		_grate.position.y = opened * height * 0.94


func _build() -> void:
	_pending = false
	for part: MeshInstance3D in [_art, _grate]:
		if part:
			part.queue_free()
	var work: StoneMesh = StoneMesh.new()
	_burrow(work)
	_rim(work)
	_cracks(work)
	_art = StoneMesh.attach(self, work)
	var bars: StoneMesh = StoneMesh.new()
	for i: int in range(5):
		var x: float = width * ((i + 0.5) / 5 - 0.5)
		bars.rod(Vector3(x, 0.01, 0), Vector3(x, height, 0), 0.013, 6, IRON, -0.55)
	for y: float in [0.12, height * 0.72]:
		bars.rod(Vector3(-width * 0.5, y, 0), Vector3(width * 0.5, y, 0), 0.016, 6, IRON, -0.55)
	_grate = StoneMesh.attach(self, bars, "coral")
	_grate.position.z = 0.17
	_lift()


## Rough blocks line the way. Moonlit water shines at the far end.
func _burrow(work: StoneMesh) -> void:
	var count: int = 5
	var length: float = depth / count
	for i: int in range(count):
		var z: float = length * (i + 0.5)
		var shade: Color = tint * (0.75 - 0.07 * i)
		shade.a = 1
		var turn: Basis = Basis(Vector3.BACK, 0.03 * sin(i * 2.6))
		for side: int in [-1, 1]:
			var wall: Vector3 = Vector3(side * (width * 0.5 + 0.13), height * 0.5, z)
			var tall: Vector3 = Vector3(0.24, height + 0.1, length + 0.01)
			work.block(Transform3D(turn, wall), tall, 0.03, shade)
		var span: Vector3 = Vector3(width + 0.5, 0.22, length + 0.01)
		work.block(Transform3D(turn, Vector3(0, height + 0.12, z)), span, 0.03, shade)
		span.y = 0.1
		work.block(Transform3D(Basis.IDENTITY, Vector3(0, -0.052, z)), span, 0.012, shade)
	var light: Vector3 = Vector3(width + 0.3, height + 0.2, 0.05)
	work.block(Transform3D(Basis.IDENTITY, Vector3(0, height * 0.5, depth)), light, 0.01, GLOW, 0.9)


## Broken stones frame the opening. Crumbs lie on the floor beside it.
func _rim(work: StoneMesh) -> void:
	var pale: Color = tint * 1.45
	pale.a = 1
	for side: int in [-1, 1]:
		for i: int in range(3):
			var tall: float = height / 3
			var wide: float = 0.27 + 0.05 * sin(i * 2.3 + side)
			var at: Vector3 = Vector3(side * (width * 0.5 + wide * 0.5 - 0.02), tall * (i + 0.5), 0)
			var turn: Basis = Basis(Vector3.BACK, 0.09 * sin(i * 3.1 + side))
			work.block(Transform3D(turn, at), Vector3(wide, tall + 0.02, 0.11), 0.03, pale)
	for i: int in range(5):
		var step: float = (width + 0.46) / 5
		var drop: float = 0.05 * sin(i * 2.7)
		var at: Vector3 = Vector3(step * (i - 2), height + 0.1 + drop, 0)
		var turn: Basis = Basis(Vector3.BACK, 0.16 * sin(i * 1.9))
		work.block(Transform3D(turn, at), Vector3(step + 0.03, 0.25, 0.12), 0.035, pale)
	for i: int in range(6):
		var side: float = -1.0 if i % 2 else 1.0
		var at: Vector3 = Vector3(
			side * (width * 0.5 + 0.07 + 0.06 * (i >> 1)), 0.03, -0.1 - 0.075 * i
		)
		var size: Vector3 = Vector3(0.1, 0.07, 0.085) * (1 - 0.07 * i)
		work.block(Transform3D(Basis(Vector3.UP, i * 1.3), at), size, 0.02, pale)


## Dark cracks climb the wall, so the corner is noticed from the bars.
func _cracks(work: StoneMesh) -> void:
	for branch: int in range(4):
		var at: Vector3 = Vector3(width * (branch / 3.0 - 0.5), height + 0.2, -0.012)
		var path: PackedVector3Array = [at]
		var radii: PackedFloat32Array = [0.024]
		var steps: int = 4 + branch % 2 * 2
		for i: int in range(1, steps + 1):
			var sway: float = 0.09 * sin(i * 2.4 + branch * 1.7) + 0.05 * (branch - 1.5)
			at += Vector3(sway, 0.14 + 0.03 * sin(branch + i), 0)
			path.append(at)
			radii.append(0.022 * (1 - float(i) / steps) + 0.002)
		work.tube(path, radii, 5, FISSURE)
