@tool
class_name RoadGrove
extends Node3D

const LEAVES: Array[Color] = [
	Color.WHITE,
	Color("e05d1e"),
	Color("f39728"),
	Color.WHITE,
	Color("b8cfe6"),
	Color("c0e0e9"),
	Color.WHITE,
	Color("7abe37"),
	Color("f1b0db"),
	Color.WHITE,
	Color("6bb836"),
	Color("308956"),
]
const FOLIAGE: Shader = preload("res://game/shaders/road_trees.gdshader")
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		refresh_trees()
@export_range(24, 128, 1) var patch_size: float = 56
@export_range(60, 540, 1) var sight: float = 324
var _canopy: Node3D
var _trunks: Dictionary[Vector2i,PackedVector4Array] = {}
var _pack: ArtPack
var _scheduled: bool = false
var tree_count: int = 0
var cached: bool = false
var _plan: Dictionary = {}


class Patch:
	var trees: Array[RoadTree] = []


static func stream_path(path: String) -> String:
	return path.get_basename() + ".wsp"


static func open(path: String) -> RoadGrove:
	var stream: String = stream_path(path)
	if FileAccess.file_exists(stream):
		var grove: RoadGrove = RoadGrove.new()
		grove.read_batches(FileAccess.get_file_as_bytes(stream))
		return grove
	var template: PackedScene = load(path)
	return template.instantiate() as RoadGrove


func read_batches(bytes: PackedByteArray) -> void:
	var size: int = bytes.decode_u32(0)
	var payload: PackedByteArray = bytes.slice(4).decompress(size, FileAccess.COMPRESSION_ZSTD)
	_plan = bytes_to_var(payload)
	sight = _plan.sight
	cached = true


func export_batches() -> PackedByteArray:
	var data: PackedByteArray = var_to_bytes(_layout(true))
	var compressed: PackedByteArray = []
	compressed.resize(4)
	compressed.encode_u32(0, data.size())
	compressed.append_array(data.compress(FileAccess.COMPRESSION_ZSTD))
	return compressed


func _ready() -> void:
	_pack = ArtPack.get_pack("countryside")
	_plant()


func refresh_trees() -> void:
	if is_inside_tree() and not _scheduled:
		_scheduled = true
		_plant.call_deferred()


func _layout(all_seasons: bool) -> Dictionary:
	var sections: Dictionary[Vector3i,Patch] = {}
	var trunks: Dictionary[Vector2i,PackedVector4Array] = {}
	var total: int = 0
	for node: Node in get_children():
		var tree: RoadTree = node as RoadTree
		if not tree or not tree.visible:
			continue
		var point: Vector2 = Vector2(tree.position.x, tree.position.z)
		var key: Vector2i = Vector2i((point / patch_size).round())
		var group: Vector3i = Vector3i(key.x, key.y, 0 if tree.species == 0 else 1)
		if not sections.has(group):
			sections[group] = Patch.new()
		sections[group].trees.append(tree)
		var cell: Vector2i = Vector2i((point / 5.0).floor())
		if not trunks.has(cell):
			trunks[cell] = PackedVector4Array()
		var radius: float = 0.045 * maxf(absf(tree.scale.x), absf(tree.scale.z))
		trunks[cell].append(
			Vector4(point.x, point.y, tree.position.y + absf(tree.scale.y) + 0.4, radius)
		)
		total += 1
	var batches: Array[Dictionary] = []
	for key: Vector3i in sections:
		var pieces: Array[RoadTree] = sections[key].trees
		var poses: Array[PackedFloat32Array] = []
		for season: int in range(4):
			if all_seasons or season == preview_season:
				poses.append(_buffer(pieces, season))
			else:
				poses.append(PackedFloat32Array())
		batches.append({"kind": key.z, "poses": poses, "count": pieces.size()})
	return {"batches": batches, "trunks": trunks, "count": total, "sight": sight}


static func _buffer(trees: Array[RoadTree], season: int) -> PackedFloat32Array:
	var data: PackedFloat32Array = []
	data.resize(trees.size() * 16)
	for i: int in range(trees.size()):
		var tree: RoadTree = trees[i]
		var at: int = i * 16
		var pose: Transform3D = tree.transform
		for row: int in range(3):
			var first: int = at + row * 4
			data[first] = pose.basis.x[row]
			data[first + 1] = pose.basis.y[row]
			data[first + 2] = pose.basis.z[row]
			data[first + 3] = pose.origin[row]
		var shade: Color = LEAVES[3 * season + tree.species].srgb_to_linear()
		shade *= tree.lightness
		shade = shade.linear_to_srgb()
		data[at + 12] = shade.r
		data[at + 13] = shade.g
		data[at + 14] = shade.b
		data[at + 15] = 1
	return data


func _plant() -> void:
	_scheduled = false
	if not is_inside_tree() or not _pack:
		return
	if _canopy:
		_canopy.hide()
		_canopy.queue_free()
	_canopy = Node3D.new()
	_canopy.set_meta("archive", _pack)
	add_child(_canopy)
	var plan: Dictionary = _plan if cached else _layout(false)
	var trunks: Dictionary = plan.trunks
	_trunks.assign(trunks)
	tree_count = plan.count
	var materials: Array[ShaderMaterial] = [_paint(false), _paint(true)]
	for section: Dictionary in plan.batches:
		var kind: int = section.kind
		var count: int = section.count
		var pose: PackedFloat32Array = section.poses[preview_season]
		var patch: MultiMeshInstance3D = _pack.batch(_key(kind == 1), count, _canopy)
		patch.material_override = materials[kind]
		patch.multimesh.buffer = pose
		patch.visibility_range_end = sight
		patch.visibility_range_end_margin = 16
		patch.layers = PlanarReflection.OUTDOOR
		patch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON


func _key(broad: bool) -> String:
	return ("maple_" if broad else "pine_") + School.SEASONS[preview_season]


func _paint(broad: bool) -> ShaderMaterial:
	var material: ShaderMaterial = ShaderMaterial.new()
	material.shader = FOLIAGE
	material.set_shader_parameter("bark", _pack.texture_of("bark"))
	material.set_shader_parameter("leaves", _pack.texture_of(_key(broad)))
	material.set_shader_parameter("flip", not broad)
	return material


func blocks(local: Vector3, margin: float) -> bool:
	var point: Vector2 = Vector2(local.x, local.z)
	var cell: Vector2i = Vector2i((point / 5.0).floor())
	for x: int in range(cell.x - 1, cell.x + 2):
		for z: int in range(cell.y - 1, cell.y + 2):
			var cell_at: Vector2i = Vector2i(x, z)
			if not _trunks.has(cell_at):
				continue
			for trunk: Vector4 in _trunks[cell_at]:
				var radius: float = trunk.w + margin
				if (
					local.y <= trunk.z
					and point.distance_squared_to(Vector2(trunk.x, trunk.y)) < radius * radius
				):
					return true
	return false
