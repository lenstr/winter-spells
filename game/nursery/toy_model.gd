@tool
class_name ToyModel
extends Node3D

## A rigid piece of a toy built from ToyPart nodes. All parts below it, up
## to the next ToyModel, are cast into one mesh with colours in vertices.
## The school's surface shader then needs a single draw for each model.
@export var palette: PackedColorArray = []:
	set(value):
		palette = value
		if Engine.is_editor_hint():
			_repaint(self)
@export var shadow: bool = true

static var _casts: Dictionary[int, ArrayMesh] = {}
static var _surface: ShaderMaterial
var body: MeshInstance3D
var _pieces: Array[Piece] = []
var _worn: PackedColorArray = []


## What remains of a ToyPart in the game. The nodes themselves are freed.
class Piece:
	var mesh: Mesh
	var pose: Transform3D
	var tint: Color
	var shade: Color
	var swatch: int
	var coat: Vector2

	func _init(part: ToyPart, at: Transform3D) -> void:
		mesh = part.mesh
		pose = at
		tint = part.tint
		shade = part.shade
		swatch = part.swatch
		coat = Vector2(part.glow if part.glow > 0 else -part.gilding, 0)

	func top(palette: PackedColorArray) -> Color:
		return ToyPart.upper(tint, swatch, palette)

	func bottom(palette: PackedColorArray) -> Color:
		return ToyPart.lower(tint, shade, swatch, palette)


static func above(part: Node) -> ToyModel:
	var node: Node = part.get_parent()
	while node:
		if node is ToyModel:
			return node
		node = node.get_parent()
	return null


static func surface() -> ShaderMaterial:
	if not _surface:
		_surface = ShaderMaterial.new()
		_surface.shader = ArtPack._shader("opaque", false)
	return _surface


func _ready() -> void:
	if not Engine.is_editor_hint():
		_gather(self, Transform3D.IDENTITY)


func _gather(node: Node, pose: Transform3D) -> void:
	for child: Node in node.get_children():
		if child is ToyModel or not child is Node3D:
			continue
		var spatial: Node3D = child
		var at: Transform3D = pose * spatial.transform
		if child is ToyPart:
			var part: ToyPart = child
			if part.visible and part.mesh:
				_pieces.append(Piece.new(part, at))
			part.queue_free()
		_gather(child, at)


func _repaint(node: Node) -> void:
	for child: Node in node.get_children():
		if child is ToyModel:
			continue
		if child is ToyPart:
			(child as ToyPart)._preview()
		_repaint(child)


## Change the palette in the game. Models with equal parts and colours
## share the same mesh, including those in the other player's school.
func paint(colors: PackedColorArray) -> void:
	palette = colors
	if body and colors != _worn:
		_dress()


func cast() -> void:
	if body or Engine.is_editor_hint():
		return
	body = MeshInstance3D.new()
	body.name = "Cast"
	body.layers = PlanarReflection.OUTDOOR
	body.material_override = surface()
	if not shadow:
		body.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(body, false, Node.INTERNAL_MODE_BACK)
	_dress()


func _dress() -> void:
	_worn = palette.duplicate()
	var key: int = _signature()
	if not _casts.has(key):
		_casts[key] = _pour()
	body.mesh = _casts[key]


func _signature() -> int:
	var values: Array = []
	for part: Piece in _pieces:
		values.append(part.mesh.get_instance_id())
		values.append(part.pose)
		values.append(part.top(palette))
		values.append(part.bottom(palette))
		values.append(part.coat)
	return hash(values)


func _pour() -> ArrayMesh:
	var points: PackedVector3Array = []
	var normals: PackedVector3Array = []
	var colors: PackedColorArray = []
	var finish: PackedVector2Array = []
	var indices: PackedInt32Array = []
	for part: Piece in _pieces:
		var pose: Transform3D = part.pose
		var data: Array = part.mesh.surface_get_arrays(0)
		var vertices: PackedVector3Array = data[Mesh.ARRAY_VERTEX]
		var facing: PackedVector3Array = data[Mesh.ARRAY_NORMAL]
		var order: PackedInt32Array = data[Mesh.ARRAY_INDEX]
		var first: int = points.size()
		var box: AABB = part.mesh.get_aabb()
		var height: float = maxf(0.0001, box.size.y)
		var upper: Color = part.top(palette)
		var lower: Color = part.bottom(palette)
		var turn: Basis = pose.basis.inverse().transposed()
		points.append_array(pose * vertices)
		for j: int in range(vertices.size()):
			normals.append((turn * facing[j]).normalized())
			colors.append(lower.lerp(upper, (vertices[j].y - box.position.y) / height))
			finish.append(part.coat)
		var mirrored: bool = pose.basis.determinant() < 0
		for j: int in range(0, order.size(), 3):
			indices.append(first + order[j])
			indices.append(first + order[j + (2 if mirrored else 1)])
			indices.append(first + order[j + (1 if mirrored else 2)])
	var result: ArrayMesh = ArrayMesh.new()
	if points.is_empty():
		return result
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_TEX_UV2] = finish
	arrays[Mesh.ARRAY_INDEX] = indices
	result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return result
