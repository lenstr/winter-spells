class_name WandCover
extends RefCounted

## Leaves can obscure a light without blocking a traveller or the camera.
## Cache the triangle trees in model space, sharing them across instances
## and players. A transparent patch in a leaf card lets the ray continue.
var _layers: Array[Layer] = []


class Layer:
	var tree: TriangleMesh = TriangleMesh.new()
	var points: PackedVector3Array = []
	var texcoords: PackedVector2Array = []
	var mask: Image

	func opaque(ray: Vector3, end: Vector3, strike: SpellImpact = null) -> bool:
		var step: Vector3 = ray.direction_to(end) * 0.0007
		var point: Vector3 = ray
		while point.distance_squared_to(end) > 0.000001:
			var hit: Dictionary = tree.intersect_segment(point, end)
			if not hit:
				return false
			if not mask:
				if strike:
					var contact: Vector3 = hit.position
					var normal: Vector3 = hit.normal
					strike.offer(contact, normal)
				return true
			var index: int = hit.face_index
			var start: int = index * 3
			var at: Vector3 = hit.position
			var bary: Vector3 = Geometry3D.get_triangle_barycentric_coords(
				at, points[start], points[start + 1], points[start + 2]
			)
			var uv: Vector2 = (
				texcoords[start] * bary.x
				+ texcoords[start + 1] * bary.y
				+ texcoords[start + 2] * bary.z
			)
			var x: int = posmod(floori(uv.x * mask.get_width()), mask.get_width())
			var y: int = posmod(floori(uv.y * mask.get_height()), mask.get_height())
			if mask.get_pixel(x, y).a >= 0.38:
				if strike:
					var normal: Vector3 = hit.normal
					strike.offer(at, normal)
				return true
			if (end - at).dot(step) <= step.length_squared():
				return false
			point = at + step
		return false


## Reject a distant building before allocating a triangle tree or walking
## it for a pointer candidate. Mesh bounds are local to the authored piece.
static func bounds(piece: WorldPiece) -> AABB:
	var art: Node3D = piece.art
	if art.has_meta("wand_bounds"):
		var cached: AABB = art.get_meta("wand_bounds")
		return cached
	var volume: AABB
	for child: Node in art.get_children():
		if child is VisualInstance3D:
			var model: VisualInstance3D = child
			var shape: AABB = model.transform * model.get_aabb()
			volume = volume.merge(shape) if volume.has_surface() else shape
	volume = volume.grow(0.06)
	art.set_meta("wand_bounds", volume)
	return volume


static func _possible(piece: WorldPiece, first: Vector3, last: Vector3) -> bool:
	var shell: AABB = bounds(piece)
	return shell.has_point(first) or shell.intersects_segment(first, last) != null


static func occludes(piece: WorldPiece, first: Vector3, last: Vector3) -> bool:
	if not is_instance_valid(piece) or not piece.art or not piece.is_visible_in_tree():
		return false
	var local: Transform3D = piece.art.global_transform.affine_inverse()
	var a: Vector3 = local * first
	var b: Vector3 = local * last
	if not _possible(piece, a, b):
		return false
	var cover: WandCover = prepare(piece)
	for layer: Layer in cover._layers:
		if layer.opaque(a, b):
			return true
	return false


static func trace(piece: WorldPiece, ray: SpellImpact) -> void:
	if not is_instance_valid(piece) or not piece.art or not piece.is_visible_in_tree():
		return
	var local: Transform3D = piece.art.global_transform.affine_inverse()
	var first: Vector3 = local * ray.origin
	if not _possible(piece, first, local * ray.point()):
		return
	var cover: WandCover = prepare(piece)
	var hit: SpellImpact = SpellImpact.new(first, local * ray.end)
	hit.fraction = ray.fraction
	for layer: Layer in cover._layers:
		layer.opaque(hit.origin, hit.point(), hit)
	if hit.has_surface():
		ray.accept(hit.fraction, local.basis.transposed() * hit.normal)


static func prepare(piece: WorldPiece) -> WandCover:
	var pack: ArtPack = piece.pack
	# Godot can assign a temporary node name when a winter model is
	# replaced twice before the deferred deletion queue is flushed.
	# The archive key includes every active layer and is stable.
	var key: String = piece.model_key
	if not pack.wand_covers.has(key):
		var cover: WandCover = WandCover.new()
		for model: String in piece.models(pack, piece.preview_season):
			cover._prepare(pack, model)
		pack.wand_covers[key] = cover
	return pack.wand_covers[key]


func _prepare(pack: ArtPack, model: String) -> void:
	var record: Dictionary = pack.objects[model]
	for surface: Dictionary in record.surfaces:
		if surface.style not in ["opaque", "both", "cut"]:
			continue
		var layer: Layer = Layer.new()
		var data: Dictionary = surface.arrays
		var source: PackedVector3Array = pack.block(data.vertices).to_vector3_array()
		var indices: PackedInt32Array = pack.block(data.indices).to_int32_array()
		var texture: PackedVector2Array = []
		if surface.style == "cut" and data.has("uv") and str(surface.picture):
			layer.mask = _alpha(pack, str(surface.picture))
			texture = pack.block(data.uv).to_vector2_array()
		var vertices: PackedVector3Array = []
		var corners: PackedVector2Array = []
		for index: int in indices:
			vertices.append(source[index])
			if layer.mask:
				corners.append(texture[index])
		if surface.has("instances"):
			var stream: PackedFloat32Array = pack.block(surface.instances).to_float32_array()
			for i: int in range(0, stream.size(), 16):
				var frame: Transform3D = Transform3D(
					Vector3(stream[i], stream[i + 4], stream[i + 8]),
					Vector3(stream[i + 1], stream[i + 5], stream[i + 9]),
					Vector3(stream[i + 2], stream[i + 6], stream[i + 10]),
					Vector3(stream[i + 3], stream[i + 7], stream[i + 11])
				)
				layer.points.append_array(frame * vertices)
				layer.texcoords.append_array(corners)
		else:
			layer.points = vertices
			layer.texcoords = corners
		if layer.tree.create_from_faces(layer.points):
			_layers.append(layer)


func _alpha(pack: ArtPack, name: String) -> Image:
	var key: StringName = StringName("alpha_" + name)
	if pack.has_meta(key):
		return pack.get_meta(key)
	var texture: Texture2D = load("res://assets/art/" + name + ".webp")
	var image: Image = texture.get_image()
	if image.is_compressed():
		image.decompress()
	pack.set_meta(key, image)
	return image
