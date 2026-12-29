class_name AirBubbles
extends MultiMeshInstance3D

var material: ShaderMaterial


func _init(count: int, steam: bool) -> void:
	material = ShaderMaterial.new()
	material.shader = preload("res://game/shaders/depth_bubbles.gdshader")
	material.set_shader_parameter("breath", steam)
	material_override = material
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data = true
	multimesh.mesh = QuadMesh.new()
	multimesh.instance_count = count
	var random: RandomNumberGenerator = RandomNumberGenerator.new()
	random.seed = 891
	var radius: float = 0.127 if steam else 13.5
	for i: int in range(count):
		var offset: Vector3 = Vector3(
			random.randf_range(-radius, radius), 0, random.randf_range(-radius, radius)
		)
		var rate: float = (
			random.randf_range(0.48, 1.17) if steam else random.randf_range(0.041, 0.129)
		)
		var scale_now: float = (
			random.randf_range(0.036, 0.163) if steam else random.randf_range(0.027, 0.12)
		)
		multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, offset))
		multimesh.set_instance_custom_data(i, Color(random.randf(), rate, scale_now, 1))
	custom_aabb = AABB(Vector3(-14, -1, -14), Vector3(28, 12, 28))
