class_name SoapBubbles
extends MultiMeshInstance3D

const COUNT: int = 7


func _ready() -> void:
	var surface: SphereMesh = SphereMesh.new()
	surface.radius = 1.0
	surface.height = 2.0
	surface.radial_segments = 14
	surface.rings = 8
	var film: ShaderMaterial = ShaderMaterial.new()
	film.shader = preload("res://game/shaders/bubbles.gdshader")
	surface.material = film
	multimesh = MultiMesh.new()
	multimesh.mesh = surface
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.instance_count = COUNT
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func drift(seconds: float) -> void:
	for i: int in range(COUNT):
		var age: float = fposmod(seconds * 0.28 + float(i) / COUNT, 1)
		var radius: float = (0.065 + 0.029 * (i % 3)) * pow(maxf(0.001, sin(age * PI)), 0.4)
		var at: Vector3 = Vector3(
			0.54 + 0.63 * age + 0.13 * sin(age * 10 + i),
			0.73 + age * 2.22,
			-0.23 + 0.23 * cos(age * 7 + i)
		)
		multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * radius), at))
