@tool
class_name PawTrail
extends Path3D

## One animal's walk. Drag the curve to move the prints, the last point
## is the place where the reader finds out who it was.
const GLOW: Shader = preload("res://game/shaders/paw_glow.gdshader")
const LIFT: float = 0.034
const SIZE: float = 1.65
@export_enum("cat", "fox", "hare", "owl", "hog") var species: String = "cat":
	set(value):
		species = value
		_preview()
## This walk belongs to the kitten.
@export var home: bool = false
@export var ribbon: bool = false:
	set(value):
		ribbon = value
		_preview()
## The model waiting at the end of somebody else's trail.
@export var find: String = ""
@export_multiline var lesson: String = ""

var spent: bool = false
var _paint: ShaderMaterial
var _prints: Array[MultiMeshInstance3D] = []
var _treasure: Node3D


class Step:
	var along: float
	var side: float
	var turn: float

	func _init(distance: float, offset: float, angle: float = 0) -> void:
		along = distance
		side = offset
		turn = angle


func _ready() -> void:
	if Engine.is_editor_hint():
		curve_changed.connect(_preview)
		_preview()


static func gait(kind: String, length: float) -> Array[Step]:
	var result: Array[Step] = []
	var stride: float = {"cat": 0.52, "fox": 0.58, "hare": 1.2, "owl": 0.72, "hog": 0.36}[kind]
	var number: int = 0
	var along: float = 0.35
	while along < length:
		var side: float = -1 if number % 2 else 1
		match kind:
			"hare":
				result.append(Step.new(along, 0.08 * side, 0.09 * side))
			"owl":
				result.append(Step.new(along, -0.21, 0.12))
				result.append(Step.new(along + 0.03, 0.21, -0.12))
			"hog":
				result.append(Step.new(along, 0.13 * side, 0.1 * side))
			_:
				result.append(Step.new(along, 0.15 * side, 0.05 * side))
		along += stride
		number += 1
	return result


func length() -> float:
	return curve.get_baked_length()


func finish() -> Vector3:
	return to_global(curve.sample_baked(length()))


## Lay the prints on the actual floor. Without paths they follow the curve.
func lay(paths: SchoolPaths = null) -> void:
	if not _prints.is_empty() or not curve or curve.point_count < 2:
		return
	_paint = ShaderMaterial.new()
	_paint.shader = GLOW
	_batch("print_" + species, gait(species, length()), paths)
	if ribbon:
		var wave: Array[Step] = []
		var along: float = 0.6
		while along < length():
			wave.append(Step.new(along, 0.46))
			along += 0.54 * SIZE
		_batch("print_ribbon", wave, paths)


func _batch(model: String, steps: Array[Step], paths: SchoolPaths) -> void:
	var cloud: MultiMeshInstance3D = ArtPack.get_pack("keepsakes").batch(model, 1, self)
	var many: MultiMesh = MultiMesh.new()
	many.transform_format = MultiMesh.TRANSFORM_3D
	many.use_custom_data = true
	many.mesh = cloud.multimesh.mesh
	many.instance_count = steps.size()
	for i: int in range(steps.size()):
		var step: Step = steps[i]
		var at: Vector3 = curve.sample_baked(step.along)
		var ahead: Vector3 = curve.sample_baked(minf(length(), step.along + 0.2))
		var behind: Vector3 = curve.sample_baked(maxf(0, step.along - 0.2))
		var way: Vector3 = (ahead - behind) * Vector3(1, 0, 1)
		var yaw: float = atan2(-way.x, -way.z)
		var pose: Basis = Basis(Vector3.UP, yaw + step.turn).scaled(Vector3.ONE * SIZE)
		at += Basis(Vector3.UP, yaw) * Vector3(step.side, 0, 0)
		if paths:
			var point: Vector3 = to_global(at)
			point.y = paths.height(SchoolPaths.flat(point))
			at = to_local(point)
		many.set_instance_transform(i, Transform3D(pose, at + Vector3.UP * LIFT))
		many.set_instance_custom_data(i, Color(step.along, 0, 0, 0))
	cloud.multimesh = many
	cloud.material_override = _paint
	cloud.layers = PlanarReflection.INTERIOR
	_prints.append(cloud)


func shine(front: float, fade: float) -> void:
	for cloud: MultiMeshInstance3D in _prints:
		cloud.visible = fade > 0.01
	if not _paint:
		return
	_paint.set_shader_parameter("front", front)
	_paint.set_shader_parameter("fade", fade * (0.3 if spent else 1.0))


## Show whose trail it was.
func uncover(paths: SchoolPaths) -> void:
	spent = true
	if _treasure or find.is_empty():
		return
	_treasure = ArtPack.get_pack("keepsakes").make(find)
	add_child(_treasure)
	_treasure.global_position = paths.ground(SchoolPaths.flat(finish()))
	_treasure.scale = Vector3.ONE * 1.25


func cover() -> void:
	spent = false
	if _treasure:
		_treasure.hide()
		_treasure.queue_free()
		_treasure = null


func treasure() -> Node3D:
	return _treasure


func _preview() -> void:
	if not Engine.is_editor_hint() or not is_inside_tree():
		return
	for cloud: MultiMeshInstance3D in _prints:
		cloud.queue_free()
	_prints.clear()
	lay()
	shine(99, 1)
