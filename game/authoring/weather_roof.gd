@tool
class_name WeatherRoof
extends RefCounted

## A height texture shared by all cameras that use this layout. A texel is
## normally a quarter metre. Draw the highest roofs last. Long, sparsely
## occupied regions use a coarser scale to keep the image bounded.
const MAX_RESOLUTION: float = 2048
const HEIGHT_STEP: float = 0.25
var vertical_step: float = HEIGHT_STEP
var field: Rect2
var step: float = 0.25
var image: Image
var texture: ImageTexture
var count: int = 0


func build(shapes: Array[SceneLayout.Shape]) -> void:
	var eligible: Array[SceneLayout.Shape] = []
	field = Rect2()
	vertical_step = HEIGHT_STEP
	texture = null
	for shape: SceneLayout.Shape in shapes:
		if shape.roof <= 0:
			continue
		var region: Rect2 = shape.bounds.grow(0.5 + shape.roof_overhang)
		field = field.merge(region) if field.has_area() else region
		eligible.append(shape)
		while shape.roof > 255 * vertical_step:
			vertical_step *= 2
	count = eligible.size()
	if not count:
		image = Image.create_empty(1, 1, false, Image.FORMAT_R8)
		return
	step = maxf(0.25, maxf(field.size.x, field.size.y) / (MAX_RESOLUTION - 2))
	field.position = (field.position / step).floor() * step
	var size: Vector2i = Vector2i((field.size / step).ceil()) + Vector2i.ONE
	field.size = Vector2(size) * step
	image = Image.create_empty(size.x, size.y, false, Image.FORMAT_R8)
	eligible.sort_custom(_lower)
	for stamp: SceneLayout.Shape in eligible:
		_paint(stamp)


static func _lower(a: SceneLayout.Shape, b: SceneLayout.Shape) -> bool:
	return a.roof < b.roof


func _paint(stamp: SceneLayout.Shape) -> void:
	var pad: float = 0.19 + stamp.roof_overhang
	var local: Rect2 = stamp.bounds.grow(pad)
	var first: Vector2i = Vector2i(((local.position - field.position) / step).floor()).max(
		Vector2i.ZERO
	)
	var end: Vector2i = Vector2i(((local.end - field.position) / step).ceil()).min(image.get_size())
	var colour: Color = Color(clampf(ceilf(stamp.roof / vertical_step) / 255.0, 0, 1), 0, 0)
	# A convex cross-section intersects a scan line in a single span.
	# Fill it in one native call, including rotated passages and cylinders.
	var centre: Vector2 = field.position + Vector2.ONE * step * 0.5
	for y: int in range(first.y, end.y):
		var at: Vector2 = centre + Vector2(first.x, y) * step
		var start: int = first.x
		while start < end.x and not stamp.covers(at, pad):
			start += 1
			at.x += step
		if start == end.x:
			continue
		var last: int = end.x - 1
		at.x = centre.x + last * step
		while last > start and not stamp.covers(at, pad):
			last -= 1
			at.x -= step
		image.fill_rect(Rect2i(start, y, last - start + 1, 1), colour)


func height(at: Vector2) -> float:
	if not field.has_point(at):
		return 0
	var cell: Vector2i = Vector2i(((at - field.position) / step).floor())
	return image.get_pixelv(cell).r * 255 * vertical_step


func bind(paint: ShaderMaterial) -> void:
	if texture == null:
		texture = ImageTexture.create_from_image(image)
	paint.set_shader_parameter("shelter", texture)
	paint.set_shader_parameter("shelter_scale", 255 * vertical_step)
	paint.set_shader_parameter(
		"shelter_area", Vector4(field.position.x, field.position.y, field.size.x, field.size.y)
	)
