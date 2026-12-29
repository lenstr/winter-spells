@tool
class_name Tide
extends WorldPiece

@export_range(0, 1.3, 0.01) var reflection: float = 0.74
## Считать расстояние до видимой поверхности, а не до центра морской карты.
@export_range(12, 144, 0.5) var reflection_distance: float = 108.0
## С высоты различимы волны, солнечные блики и дымка над водой.
@export_range(12, 120, 0.5) var reflection_height: float = 36
var water: ShaderMaterial
var _bounds: AABB


func _ready() -> void:
	super._ready()
	appearance_changed.connect(_surface)
	_surface()


func _surface() -> void:
	if not art or art.get_child_count() == 0:
		return
	var plane: MeshInstance3D = art.get_child(0)
	_bounds = plane.transform * plane.get_aabb()
	var source: ShaderMaterial = plane.material_override as ShaderMaterial
	water = ShaderMaterial.new()
	water.shader = preload("res://game/shaders/sea.gdshader")
	water.set_shader_parameter("pattern", source.get_shader_parameter("paint"))
	var lake: ArtPack = ArtPack.get_pack("lake")
	var waves: Dictionary = lake.objects.lake_autumn.surfaces[0]
	water.set_shader_parameter("slopes", load(ArtPack.FOLDER + str(waves.picture) + ".webp"))
	plane.material_override = water
	plane.layers = PlanarReflection.POLISHED
	plane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func mirror_gain(camera: Camera3D) -> float:
	var extent: AABB = global_transform * _bounds
	var eye: Vector3 = camera.global_position
	var closest: Vector3 = eye.clamp(extent.position, extent.end)
	var distance: float = eye.distance_to(closest)
	var altitude: float = eye.y - global_position.y
	if distance >= reflection_distance or altitude <= 0.07 or altitude >= reflection_height:
		return 0
	for boundary: Plane in camera.get_frustum():
		if boundary.is_point_over(extent.get_support(-boundary.normal)):
			return 0
	var haze: float = smoothstep(reflection_distance * 0.39, reflection_distance, distance)
	var rise: float = smoothstep(reflection_height * 0.52, reflection_height, altitude)
	return reflection * (1.0 - haze) * (1.0 - rise)


func flow(seconds: float, darkness: float, horizon: Color) -> void:
	if water:
		water.set_shader_parameter("seconds", seconds)
		water.set_shader_parameter("darkness", darkness)
		water.set_shader_parameter("horizon", horizon)
