@tool
class_name Garland
extends Node3D

## Один дополнительный проход для мягкого свечения всех украшений на
## дереве. Положения и оттенки берутся из текущей модели ветвей.
@export_flags("Осень", "Зима", "Весна", "Лето") var seasons: int = 2:
	set(value):
		seasons = value
		_refresh()
@export_range(0, 1.0, 0.01) var intensity: float = 0.13:
	set(value):
		intensity = value
		_refresh()
@export_range(0.0, 2.0, 0.01) var spread: float = 1.08:
	set(value):
		spread = value
		_refresh()
@export_range(0, 0.4, 0.01) var flicker: float = 0.15:
	set(value):
		flicker = value
		_refresh()

var sparkle: Glints
var _source: WorldPiece


func _enter_tree() -> void:
	_source = get_parent() as WorldPiece
	if _source:
		_source.appearance_changed.connect(_refresh)
		_source.illumination_changed.connect(_visibility)
	_refresh()


func _exit_tree() -> void:
	if _source:
		_source.appearance_changed.disconnect(_refresh)
		_source.illumination_changed.disconnect(_visibility)
	_source = null


func _visibility() -> void:
	if not _source:
		return
	var glowing: bool = (
		_source.art
		and _source.art.visible
		and intensity > 0
		and (seasons & (1 << _source.preview_season)) != 0
	)
	if not glowing and sparkle:
		sparkle.hide()
	elif glowing and (not sparkle or not sparkle.visible):
		_refresh()


func _refresh() -> void:
	if not _source or not is_inside_tree():
		return
	if sparkle:
		sparkle.hide()
	if (
		not _source.art
		or not _source.art.visible
		or (seasons & (1 << _source.preview_season)) == 0
		or intensity <= 0
	):
		return
	# A second season change in one frame may leave the old instance
	# queued for deletion. Its name is not a reliable archive key.
	var asset: String = _source.model_for(_source.preview_season)
	var pack: ArtPack = _source.pack
	if not pack.objects.has(asset):
		return
	var positions: PackedVector3Array = []
	var sizes: PackedFloat32Array = []
	var colours: PackedColorArray = []
	var description: Dictionary = pack.objects[asset]
	for surface: Dictionary in description.surfaces:
		if surface.style != "opaque":
			continue
		var streams: Dictionary = surface.arrays
		var properties: PackedVector2Array = pack.block(streams.finish).to_vector2_array()
		if surface.has("instances"):
			# The ornament material is emissive throughout. Active wand
			# targets have their own glows and never enter this batch.
			if properties[0].x <= 1.5 or properties[0].y > 0:
				continue
			var data: PackedFloat32Array = pack.block(surface.instances).to_float32_array()
			for i: int in range(0, data.size(), 16):
				var scale_y: float = Vector3(data[i + 1], data[i + 5], data[i + 9]).length()
				positions.append(Vector3(data[i + 3], data[i + 7], data[i + 11]))
				sizes.append(0.82 + scale_y * 5.7)
				var bulb: Color = Color(data[i + 12], data[i + 13], data[i + 14], 1)
				colours.append(bulb.lerp(Color("ff9c43"), 0.54))
		else:
			var star: AABB = _ornament(pack, streams, properties)
			if star.has_surface() and star.get_longest_axis_size() < 2:
				positions.append(star.get_center())
				sizes.append(star.get_longest_axis_size() * 3.25)
				colours.append(Color("ffdd92"))
	if positions.is_empty():
		return
	if not sparkle:
		sparkle = Glints.new()
		sparkle.name = "Сияние украшений"
		add_child(sparkle, false, Node.INTERNAL_MODE_BACK)
	sparkle.setup(positions.size(), intensity, 0.062, flicker)
	sparkle.shader.set_shader_parameter("garland", true)
	sparkle.shader.set_shader_parameter("lens_bias", 0.26)
	sparkle.shader.set_shader_parameter("softness", 0.9)
	sparkle.visibility_range_end = 57
	sparkle.visibility_range_end_margin = 7
	sparkle.begin()
	for i: int in range(positions.size()):
		sparkle.put(positions[i], sizes[i] * spread, colours[i])
	sparkle.end()
	sparkle.show()


## The single large star is combined with the non-emitting wire and
## ornaments. Only measure the glowing, non-switchable vertices.
func _ornament(pack: ArtPack, streams: Dictionary, properties: PackedVector2Array) -> AABB:
	var bounds: AABB
	var first: bool = true
	var points: PackedVector3Array
	for i: int in range(properties.size()):
		if properties[i].x <= 1.5 or properties[i].y > 0:
			continue
		if first:
			points = pack.block(streams.vertices).to_vector3_array()
			bounds = AABB(points[i], Vector3.ZERO)
			first = false
		else:
			bounds = bounds.expand(points[i])
	return bounds
