class_name AirSphere
extends RefCounted

## A soap bubble around something small.
const FILM: Shader = preload("res://game/shaders/air_sphere.gdshader")
static var _film: ShaderMaterial


static func make(radius: float) -> MeshInstance3D:
	if not _film:
		_film = ShaderMaterial.new()
		_film.shader = FILM
	var ball: SphereMesh = SphereMesh.new()
	ball.radius = radius
	ball.height = radius * 2
	ball.radial_segments = 28
	ball.rings = 14
	var part: MeshInstance3D = MeshInstance3D.new()
	part.mesh = ball
	part.material_override = _film
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return part
