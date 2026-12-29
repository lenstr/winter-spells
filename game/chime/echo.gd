class_name RuneEcho
extends Node3D

## Three ribbons share the same curved path as the sign. On deflection
## the old tail winds back on itself instead of jumping to the far side.
const KEYS: Array[String] = ["snow", "spark", "heart"]
const STAMPS: int = 44
const STEPS: int = 32
var _signs: Array[Texture2D] = []
var _face: Sprite3D
var _orbit: Sprite3D
var _halo: Glints
var _stars: Glints
var _light: OmniLight3D
var _strands: ImmediateMesh
var _ink: ShaderMaterial
var _start: Vector3
var _target: Vector3
var _rise: float = 0
var _turn: float = 0
var _extent: float = 0
var _progress: float = 0


func _ready() -> void:
	var archive: ArtPack = ArtPack.get_pack("chime")
	for key: String in KEYS:
		_signs.append(_picture(archive, key))
	_face = _sprite(_signs[0], 6)
	_orbit = _sprite(_picture(archive, "orbit"), 7)
	_halo = Glints.new()
	_halo.setup(1, 1.52, 0.07)
	add_child(_halo)
	_stars = Glints.new()
	_stars.setup(STAMPS, 1.46, 0.88)
	add_child(_stars)
	_light = OmniLight3D.new()
	_light.omni_range = 3.92
	_light.omni_attenuation = 1.52
	add_child(_light)
	_ink = ShaderMaterial.new()
	_ink.shader = preload("res://game/shaders/echo.gdshader")
	_ink.render_priority = 3
	var cloud: MeshInstance3D = MeshInstance3D.new()
	_strands = ImmediateMesh.new()
	cloud.mesh = _strands
	cloud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(cloud)
	hide()


func _picture(archive: ArtPack, key: String) -> Texture2D:
	var record: Dictionary = archive.objects[key]
	var surface: Dictionary = record.surfaces[0]
	return load(ArtPack.FOLDER + str(surface.picture) + ".webp") as Texture2D


func _sprite(texture: Texture2D, priority: int) -> Sprite3D:
	var image: Sprite3D = Sprite3D.new()
	image.texture = texture
	image.render_priority = priority
	image.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	image.pixel_size = 1.0 / texture.get_width()
	add_child(image)
	return image


func _fraction(age: float) -> float:
	return maxf(0, _turn - absf(_turn - _progress - age * _extent))


func _point(fraction: float) -> Vector3:
	return _start.lerp(_target, fraction) + Vector3.UP * (4 * _rise * fraction * (1.0 - fraction))


func _ribbons(time: float, camera: Camera3D) -> void:
	_strands.clear_surfaces()
	for side: int in [0, -1, 1]:
		_strands.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, _ink)
		for i: int in range(STEPS + 1):
			var age: float = i / float(STEPS)
			var fraction: float = _fraction(age)
			var center: Vector3 = _point(fraction)
			var tangent: Vector3 = _target - _start + Vector3.UP * (4 * _rise * (1 - 2 * fraction))
			var across: Vector3 = (camera.position - center).cross(tangent)
			across = across.normalized() if across.length_squared() > 0.000001 else camera.basis.x
			var spin: Vector3 = across.rotated(tangent.normalized(), age * 10 - time * 5.2)
			center += spin * side * (0.135 * sin(PI * age))
			var radius: float = (0.051 if side else 0.207) * (1 - age * 0.78)
			_strands.surface_set_uv(Vector2(age, 0))
			_strands.surface_add_vertex(center + across * radius)
			_strands.surface_set_uv(Vector2(age, 1))
			_strands.surface_add_vertex(center - across * radius)
		_strands.surface_end()


func advance(
	time: float, camera: Camera3D, origin: Vector3, mark: Vector3, duel: EchoDuel, color: Color
) -> void:
	var reflected: bool = duel.phase == EchoDuel.Phase.COUNTER
	visible = duel.phase == EchoDuel.Phase.ATTACK or (reflected and duel.age < EchoDuel.RETURN_TIME)
	if not visible:
		return
	_start = origin
	_target = mark
	_progress = duel.travel()
	_turn = duel.intercepted if reflected else _progress
	var distance: float = origin.distance_to(mark)
	_rise = minf(0.83, 0.146 * distance)
	_extent = minf(0.58, 2.7 / maxf(1, distance))
	_face.position = _point(_progress)
	var depth: float = _face.position.distance_to(camera.position)
	var height: float = 2 * depth * tan(deg_to_rad(camera.fov) * 0.5)
	var size: float = clampf(height * 0.134, 1.02, 1.56) * (1 + 0.023 * sin(6 * time))
	_face.basis = camera.basis.scaled(Vector3.ONE * size)
	_face.texture = _signs[duel.symbol]
	_halo.begin()
	_halo.put(_face.position, size * 2.35, Color(color, 0.95 if reflected else 0.76))
	_halo.end()
	_orbit.position = _face.position
	_orbit.basis = camera.basis * Basis(Vector3.BACK, time * 1.49)
	_orbit.scale = Vector3.ONE * size * (1.18 + 0.043 * sin(time * 4.2))
	_orbit.modulate = (SpellPage.GOLD if reflected else color).lerp(Color.WHITE, 0.34)
	_light.position = _face.position
	_light.light_color = color
	_light.light_energy = 2.74
	_ink.set_shader_parameter("tint", color)
	_ribbons(time, camera)
	_stars.begin()
	for i: int in range(STAMPS):
		var age: float = fposmod(time * (0.62 + 0.13 * (i % 4)) + i * 0.618, 1)
		var angle: float = i * 2.39 + time * 1.63
		var point: Vector3 = _point(_fraction(0.0 if i < 9 else age))
		var radius: float = size * (0.44 + 0.19 * age) if i < 9 else 0.041 + age * 0.46
		point += camera.basis * Vector3(sin(angle), cos(angle), 0) * radius
		var spark: float = (0.157 if i % 4 == 0 else 0.081) * sin(PI * age)
		var tint: Color = Color.WHITE if i % 3 else SpellPage.GOLD if reflected else color
		_stars.put(point, 2.2 * spark, tint)
	_stars.end()
