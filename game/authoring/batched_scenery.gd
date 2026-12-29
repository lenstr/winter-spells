@tool
class_name BatchedScenery
extends Node3D

## Edit the individual children in 3D. At runtime, identical static models
## share a multimesh in each patch. Collision and author markers stay local.
@export_range(4, 160, 1) var patch_size: float = 48
@export_range(0, 680, 1) var draw_distance: float = 188
@export var cast_shadows: bool = true

var _season: int = -1
var _batches: Node3D
var _packs: Dictionary[String,ArtPack] = {}
var sources: Array[WorldPiece] = []


class Group:
	var source: ArtPack
	var model: String
	var poses: Array[Transform3D] = []


func set_season(season: int) -> void:
	if Engine.is_editor_hint() or _season == season:
		return
	_season = season
	if _batches:
		_batches.hide()
		_batches.queue_free()
	_batches = Node3D.new()
	_batches.name = "Batches"
	add_child(_batches)
	if sources.is_empty():
		for node: Node in get_children():
			if node is WorldPiece:
				sources.append(node as WorldPiece)
	var groups: Dictionary[String,Group] = {}
	var frame: Transform3D = global_transform.affine_inverse()
	for piece: WorldPiece in sources:
		if not piece or not piece.visible or not piece.archive:
			continue
		var archive: String = piece.archive.get_file().get_basename()
		if not _packs.has(archive):
			_packs[archive] = ArtPack.get_pack(archive)
		var pack: ArtPack = _packs[archive]
		var pose: Transform3D = (
			piece.transform if piece.get_parent() == self else frame * piece.global_transform
		)
		var span: float = patch_size
		if PhoneGraphics.enabled and archive == "thickets":
			span = maxf(span, 65)
		var point: Vector2i = Vector2i((Vector2(pose.origin.x, pose.origin.z) / span).round())
		var key: String = archive + "/" + str(point) + "/"
		for model: String in piece.models(pack, season):
			if not groups.has(key + model):
				var family: Group = Group.new()
				family.source = pack
				family.model = model
				groups[key + model] = family
			groups[key + model].poses.append(pose)
	for key: String in groups:
		_draw(groups[key])


func _draw(group: Group) -> void:
	var model: Node3D = group.source.make(group.model)
	SurfaceFinish.season(model, _season)
	for part: Node in model.get_children():
		var source: MeshInstance3D = part as MeshInstance3D
		if not source or not source.visible:
			continue
		var batch: MultiMeshInstance3D = MultiMeshInstance3D.new()
		batch.name = group.model
		batch.multimesh = MultiMesh.new()
		batch.multimesh.transform_format = MultiMesh.TRANSFORM_3D
		batch.multimesh.mesh = source.mesh
		batch.multimesh.instance_count = group.poses.size()
		batch.material_override = source.material_override
		batch.layers = source.layers
		batch.cast_shadow = (
			source.cast_shadow if cast_shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		)
		batch.visibility_range_end = draw_distance
		batch.visibility_range_end_margin = 8.0
		for i: int in range(group.poses.size()):
			batch.multimesh.set_instance_transform(i, group.poses[i] * source.transform)
		_batches.add_child(batch)
	model.free()
