@tool
class_name CurtainWall
extends Node3D

## The wall always fills the space between the posts. Moving, duplicating or
## deleting an opening in the editor opens the corresponding gap on the next draw.
@export var section: PackedScene:
	set(value):
		section = value
		rebuild_spans()
@export_range(1.0, 120.0, 0.05) var width: float = 32:
	set(value):
		width = value
		rebuild_spans()
@export_range(0.1, 10.0, 0.05) var module_size: float = 3.0:
	set(value):
		module_size = value
		rebuild_spans()
@export_range(0.0, 3.0, 0.05) var inset: float = 0.92:
	set(value):
		inset = value
		rebuild_spans()

var _pieces: Array[Node3D] = []
var _pending: bool = false


func _ready() -> void:
	if Engine.is_editor_hint():
		child_entered_tree.connect(_child)
		child_exiting_tree.connect(_child)
	refresh()


func _child(node: Node) -> void:
	if node is WallPassage:
		rebuild_spans()


func rebuild_spans() -> void:
	if is_inside_tree() and Engine.is_editor_hint() and not _pending:
		_pending = true
		refresh.call_deferred()


func _span(parts: Array[Transform3D], start: float, finish: float) -> void:
	var distance: float = finish - start
	if distance <= 0.01:
		return
	var steps: int = maxi(1, roundi(distance / module_size))
	var span: float = distance / steps
	for i: int in range(steps):
		var position_x: float = start + span * (i + 0.5)
		var axes: Basis = Basis.from_scale(Vector3(span / module_size, 1, 1))
		parts.append(Transform3D(axes, Vector3(position_x, 0, 0)))


func gaps() -> Array[Vector2]:
	var openings: Array[Vector2] = []
	for child: Node in get_children():
		if child is WallPassage:
			var passage: WallPassage = child
			if absf(passage.position.z) > inset:
				continue
			var half: float = absf(passage.transform.basis.x.x) * passage.opening * 0.5
			var center: float = passage.position.x
			openings.append(Vector2(center - half, center + half))
	openings.sort()
	return openings


func refresh() -> void:
	_pending = false
	if not section or not is_inside_tree():
		return
	for piece: Node3D in _pieces:
		remove_child(piece)
		piece.queue_free()
	_pieces.clear()
	for pose: Transform3D in spans():
		var part: Node3D = section.instantiate() as Node3D
		part.transform = pose
		add_child(part)
		_pieces.append(part)
	for child: Node in get_children():
		if child is WorldPiece and not child is WallPassage and child.owner:
			var mounted: WorldPiece = child
			if mounted.hide_at_banquet:
				mounted.visible = on_wall(mounted)


func on_wall(node: Node3D) -> bool:
	for gap: Vector2 in gaps():
		if node.position.x > gap.x - 0.42 and node.position.x < gap.y + 0.42:
			return false
	return true


func spans() -> Array[Transform3D]:
	var result: Array[Transform3D] = []
	var cursor: float = -width * 0.5
	for gap: Vector2 in gaps():
		_span(result, cursor, minf(gap.x, width * 0.5))
		cursor = maxf(cursor, gap.y)
	_span(result, cursor, width * 0.5)
	return result
