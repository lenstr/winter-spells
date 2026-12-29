@tool
class_name TrailVerge
extends Node3D

## Mask the grass at the current, authored trail positions. The large
## vegetation MultiMeshes remain shared, including after a curve edit.
@export_node_path("Node3D") var planting: NodePath

var cover: ImageTexture
var rectangle: Rect2
var _pending: bool = false
var _plants: WorldPiece
var _materials: Array[ShaderMaterial] = []


func _ready() -> void:
	_plants = get_node_or_null(planting) as WorldPiece
	for child: Node in get_children():
		_track(child)
	child_entered_tree.connect(_track)
	child_exiting_tree.connect(_remove)
	_paint()
	if _plants:
		_plants.appearance_changed.connect(_refresh)
		_refresh()


func _track(node: Node) -> void:
	var path: EstateTrail = node as EstateTrail
	if path and not path.reshaped.is_connected(_queue):
		path.reshaped.connect(_queue)
		if is_node_ready():
			_queue()


func _remove(node: Node) -> void:
	var path: EstateTrail = node as EstateTrail
	if path and path.reshaped.is_connected(_queue):
		path.reshaped.disconnect(_queue)
		if is_inside_tree() and Engine.is_editor_hint():
			_queue()


func _queue() -> void:
	if not _pending:
		_pending = true
		_paint.call_deferred()


func _paint() -> void:
	_pending = false
	if not is_inside_tree() or not is_instance_valid(_plants):
		return
	var plants: Array[EstateTrail] = []
	var low: Vector2 = Vector2.INF
	var high: Vector2 = -Vector2.INF
	for node: Node in get_children():
		var trail: EstateTrail = node as EstateTrail
		if not trail or not trail.strip:
			continue
		plants.append(trail)
		var extra: Vector2 = Vector2.ONE * (trail.width + 2)
		for point: Vector3 in trail.strip.dots:
			var at: Vector2 = Vector2(point.x, point.z)
			low = low.min(at - extra)
			high = high.max(at + extra)
	if plants.is_empty():
		cover = null
		rectangle = Rect2()
		_apply()
		return
	rectangle = Rect2(low, high - low)
	var scale: float = minf(4.0, 1536 / rectangle.size[rectangle.size.max_axis_index()])
	var size: Vector2i = Vector2i((rectangle.size * scale).ceil())
	var stamp: Image = Image.create(size.x, size.y, false, Image.FORMAT_R8)
	for trail: EstateTrail in plants:
		var radius: int = maxi(1, roundi(scale * (trail.width * 0.5 + 0.306)))
		var half: Vector2i = Vector2i.ONE * radius
		for point: Vector3 in trail.strip.dots:
			var at: Vector2 = Vector2(point.x, point.z)
			var mark: Vector2i = Vector2i((at - low) / rectangle.size * Vector2(size))
			stamp.fill_rect(Rect2i(mark - half, half * 2 + Vector2i.ONE), Color.WHITE)
	cover = ImageTexture.create_from_image(stamp)
	_apply()


func _refresh() -> void:
	_materials.clear()
	if not _plants.art:
		return
	var copies: Dictionary[ShaderMaterial,ShaderMaterial] = {}
	for child: Node in _plants.art.get_children():
		if not child is MultiMeshInstance3D:
			continue
		var field: MultiMeshInstance3D = child as MultiMeshInstance3D
		var original: ShaderMaterial = field.material_override as ShaderMaterial
		if original:
			if not copies.has(original):
				var paint: ShaderMaterial = original.duplicate() as ShaderMaterial
				copies[original] = paint
				_materials.append(paint)
			field.material_override = copies[original]
	_apply()


func _apply() -> void:
	var mapping: Vector4 = Vector4(
		rectangle.position.x, rectangle.position.y, rectangle.size.x, rectangle.size.y
	)
	for field: ShaderMaterial in _materials:
		field.set_shader_parameter("trail_cover", cover)
		field.set_shader_parameter("trail_area", mapping)
	for child: Node in get_children():
		if child is EstateTrail:
			(child as EstateTrail).clear_paving(cover, mapping)
		elif child is MeadowGrass:
			(child as MeadowGrass).clear_paving(cover, mapping)
