@tool
class_name ToyPart
extends MeshInstance3D

## One coloured piece of a toy. The editor shows separate pieces. In the
## game the nearest ToyModel above casts all of them into a single mesh.
@export var tint: Color = Color("f4ead6"):
	set(value):
		tint = value
		_preview()
## Colour at the bottom of the piece. Leave transparent for a plain colour.
@export var shade: Color = Color.TRANSPARENT:
	set(value):
		shade = value
		_preview()
## Entry of the model's palette used instead of both colours. The lower
## edge becomes slightly darker. Negative keeps the colours above.
@export_range(-1, 7, 1) var swatch: int = -1:
	set(value):
		swatch = value
		_preview()
@export_range(0, 3, 0.01) var glow: float = 0.0:
	set(value):
		glow = value
		_preview()
@export_range(0, 1, 0.01) var gilding: float = 0.0:
	set(value):
		gilding = value
		_preview()

## Shadows in the garden are plum, so yellow never turns to olive.
const DUSK: Color = Color("7a2a4e")
const PREVIEW: Shader = preload("res://game/nursery/toy_preview.gdshader")


func _ready() -> void:
	_preview()


static func upper(color: Color, entry: int, palette: PackedColorArray) -> Color:
	return palette[entry] if entry >= 0 and entry < palette.size() else color


static func lower(color: Color, deep: Color, entry: int, palette: PackedColorArray) -> Color:
	if entry >= 0 and entry < palette.size():
		return palette[entry].lerp(DUSK, 0.3)
	return deep if deep.a > 0 else color


func _preview() -> void:
	if not Engine.is_editor_hint() or not is_inside_tree() or not mesh:
		return
	var owner_model: ToyModel = ToyModel.above(self)
	var palette: PackedColorArray = owner_model.palette if owner_model else PackedColorArray()
	var paint: ShaderMaterial = material_override as ShaderMaterial
	if not paint or paint.shader != PREVIEW:
		paint = ShaderMaterial.new()
		paint.shader = PREVIEW
		material_override = paint
	var box: AABB = mesh.get_aabb()
	paint.set_shader_parameter("top", upper(tint, swatch, palette))
	paint.set_shader_parameter("bottom", lower(tint, shade, swatch, palette))
	paint.set_shader_parameter("span", Vector2(box.position.y, maxf(0.001, box.size.y)))
	paint.set_shader_parameter("glow", glow)
	paint.set_shader_parameter("gilding", gilding)


func _validate_property(entry: Dictionary) -> void:
	# The preview is derived from the colours. Never save it in the scene.
	if entry.name == "material_override":
		entry.usage = PROPERTY_USAGE_NONE
