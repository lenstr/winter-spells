class_name SkatingTrails
extends MultiMeshInstance3D

## Each blade leaves an independent segment. Fade happens on the GPU, so the
## CPU writes only the next two transforms instead of rebuilding a ribbon.
const MATERIAL: Shader = preload("res://game/shaders/skate.gdshader")
const CAPACITY: int = 248

var _shader: ShaderMaterial
var _feet: Array[Vector3] = [Vector3.INF, Vector3.INF]
var _last: float = -10
var _cursor: int = 0


func _ready() -> void:
	var strip: PlaneMesh = PlaneMesh.new()
	strip.size = Vector2.ONE
	_shader = ShaderMaterial.new()
	_shader.shader = MATERIAL
	material_override = _shader
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data = true
	multimesh.mesh = strip
	multimesh.instance_count = CAPACITY
	multimesh.visible_instance_count = 0
	hide()


func reset() -> void:
	_feet.fill(Vector3.INF)
	multimesh.visible_instance_count = 0
	_cursor = 0
	_last = -10
	hide()


func trace(actor: SchoolActor, now: float, level: float) -> void:
	if actor.glide > 0.15:
		if now - _last > 0.21:
			_feet.fill(Vector3.INF)
		for foot: int in range(2):
			var boot: Vector3 = actor.joint("leg_%d_ankle" % foot, Vector3(0, -0.113, -0.042))
			_mark(boot, foot, now, level, actor.glide)
	visible = now - _last < 2.1
	if visible:
		_shader.set_shader_parameter("seconds", now)


func _mark(foot: Vector3, side: int, now: float, level: float, amount: float) -> void:
	var earlier: Vector3 = _feet[side]
	_last = now
	if not earlier.is_finite() or earlier.distance_to(foot) > 1.46:
		_feet[side] = foot
		return
	var edge: Vector3 = foot - earlier
	edge.y = 0
	if edge.length() < 0.125:
		return
	var across: Vector3 = Vector3.UP.cross(edge).normalized()
	var pose: Basis = Basis(across * 0.186, Vector3.UP, edge * 1.12)
	var at: Vector3 = (earlier + foot) * 0.5
	at.y = level + 0.021
	multimesh.set_instance_transform(_cursor, Transform3D(pose, at))
	var strength: float = amount * (1 - smoothstep(0.04, 0.25, foot.y - level))
	multimesh.set_instance_custom_data(_cursor, Color(now, strength, 0, 1))
	_cursor = (_cursor + 1) % CAPACITY
	multimesh.visible_instance_count = mini(CAPACITY, multimesh.visible_instance_count + 1)
	_feet[side] = foot
