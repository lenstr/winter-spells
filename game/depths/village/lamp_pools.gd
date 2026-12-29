class_name LampPools
extends MultiMeshInstance3D

## Light of the street lanterns on the sand, one draw call for the street.
const FLOOR: float = -10.455
const RADIUS: float = 3.4


func setup(count: int) -> void:
	layers = PlanarReflection.INTERIOR
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = Vector2.ONE * RADIUS * 2
	var paint: ShaderMaterial = ShaderMaterial.new()
	paint.shader = preload("res://game/shaders/lamp_pool.gdshader")
	material_override = paint
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.mesh = plane
	multimesh.instance_count = count


func shine(index: int, at: Vector3, tint: Color, warmth: float) -> void:
	multimesh.set_instance_transform(index, Transform3D(Basis.IDENTITY, Vector3(at.x, FLOOR, at.z)))
	multimesh.set_instance_color(index, Color(tint, 0.7 * warmth))
