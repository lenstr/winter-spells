@tool
class_name RiverGrowth
extends Node3D

## Plants and pebbles scattered along a stretch of the river. The seed fixes
## every position. Nothing here is solid, larger stones are placed by hand.
@export_file("*.wsp") var archive: String = "res://assets/art/river.wsp"
@export var models: PackedStringArray = []
@export_range(0, 1100, 1) var from: float = 0
@export_range(0, 1100, 1) var to: float = 100
@export_range(0, 600, 1) var count: int = 20
## Metres from the edge of the flat bed. Negative values grow on the bed.
@export var edge: Vector2 = Vector2(-1, 1.5)
@export var size: Vector2 = Vector2(0.8, 1.2)
## Hanging pieces start at the surface instead of the ground.
@export var afloat: bool = false
@export var pattern: int = 1
## Spread over the whole width. The edge is then only the outer limit.
@export var everywhere: bool = false
## Half width of the open lane in the middle. Tall stems stay out of it.
@export_range(0, 6, 0.1) var lane: float = 0
const PATCH: float = 24.0


func grow(course: RiverCourse, layout: SceneLayout) -> void:
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = pattern * 7919 + 11
	var pack: ArtPack = ArtPack.get_pack(archive.get_file().get_basename())
	var groups: Dictionary[String, Array] = {}
	for i: int in range(count):
		var s: float = lerpf(from, to, (i + random.randf()) / count)
		var side: float = -1.0 if random.randf() < 0.5 else 1.0
		var limit: float = course.width(s) + random.randf_range(edge.x, edge.y)
		if everywhere:
			limit = lerpf(minf(lane, limit), limit, random.randf())
		var at: Vector2 = course.spot(s, side * limit)
		var scale_now: float = random.randf_range(size.x, size.y)
		var turn: float = random.randf() * TAU
		var model: String = models[random.randi_range(0, models.size() - 1)]
		var level: float = course.ceiling() - 0.05 if afloat else course.ground(at) - 0.04
		if layout.floor_at(at) or layout.blocked(at, course.ground(at), false, 0.1):
			continue
		var key: String = "%s/%d" % [model, floori(s / PATCH)]
		if not groups.has(key):
			groups[key] = []
		groups[key].append(
			Transform3D(
				Basis(Vector3.UP, turn).scaled(Vector3.ONE * scale_now), Vector3(at.x, level, at.y)
			)
		)
	for key: String in groups:
		_draw(pack, key.get_slice("/", 0), groups[key])


## One batch per model and patch, centred so that culling stays precise.
func _draw(pack: ArtPack, model: String, poses: Array) -> void:
	var sample: Node3D = pack.make(model)
	var first: Transform3D = poses[0]
	for part: Node in sample.get_children():
		var source: MeshInstance3D = part as MeshInstance3D
		if not source:
			continue
		var batch: MultiMeshInstance3D = MultiMeshInstance3D.new()
		batch.multimesh = MultiMesh.new()
		batch.multimesh.transform_format = MultiMesh.TRANSFORM_3D
		batch.multimesh.mesh = source.mesh
		batch.multimesh.instance_count = poses.size()
		batch.material_override = source.material_override
		batch.layers = source.layers
		batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		for i: int in range(poses.size()):
			var pose: Transform3D = poses[i]
			pose.origin -= first.origin
			batch.multimesh.set_instance_transform(i, pose)
		add_child(batch, false, Node.INTERNAL_MODE_BACK)
		batch.global_transform = Transform3D(Basis.IDENTITY, first.origin)
	sample.free()
