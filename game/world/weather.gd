@tool
class_name WeatherField
extends Node3D

## One draw per visible weather field. Both views use the same roof texture
## and the same seeded positions, with independent calendar and quality.
const SNOW: Shader = preload("res://game/shaders/flurry.gdshader")
const PETALS: Shader = preload("res://game/shaders/leaves.gdshader")
const MAPLE: Texture2D = preload("res://assets/effects/maple.webp")
const BLOSSOM: Texture2D = preload("res://assets/effects/petal.webp")
const BASE: Array[int] = [1740, 9200, 2460, 310]
const CAPACITY: int = 17800
const LAYER: int = 16
@export_group("Погода")
@export_range(0.0, 1.8, 0.01) var density: float = 1
@export_range(0.0, 1.0, 0.01) var winter_gusts: float = 0.86
@export_range(0.0, 1.0, 0.01) var opacity: float = 1
@export_range(0.0, 2.0, 0.05) var speed: float = 1
@export_group("Ветер")
## Общее направление метели и движения растений для обеих камер.
@export var wind: WindProfile = preload("res://game/lighting/wind.tres"):
	set(value):
		if wind and wind.changed.is_connected(_breeze):
			wind.changed.disconnect(_breeze)
		wind = value
		if is_inside_tree():
			_observe_wind()
@export_group("Просмотр")
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 1
@export_range(0.0, 1.0, 0.01) var preview_night: float = 0.0
var particles: MultiMeshInstance3D
var paint: ShaderMaterial
var roof: WeatherRoof
var seconds: float = 0
var wind_distance: float = 0
var storm: float = 0
var season: int = -1
var _flakes: ShaderMaterial
var _foliage: ShaderMaterial
var _editor_place: Node3D
var _next_scan: float = 0
var _signature: int = -1


func _observe_wind() -> void:
	if wind and not wind.changed.is_connected(_breeze):
		wind.changed.connect(_breeze)
	_breeze()


func _breeze() -> void:
	if wind:
		wind.apply()


func _ready() -> void:
	_observe_wind()
	particles = MultiMeshInstance3D.new()
	particles.name = "Воздух"
	particles.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	particles.layers = LAYER
	var mesh: MultiMesh = MultiMesh.new()
	mesh.transform_format = MultiMesh.TRANSFORM_3D
	mesh.mesh = QuadMesh.new()
	mesh.instance_count = CAPACITY
	mesh.visible_instance_count = 0
	# Vertices wrap around the current camera in the shader. The actual
	# positions are independent of the mesh origin, including in the towns.
	mesh.custom_aabb = AABB(Vector3(-6000, -500, -6000), Vector3(12000, 1000, 12000))
	particles.multimesh = mesh
	_flakes = ShaderMaterial.new()
	_flakes.shader = SNOW
	_foliage = ShaderMaterial.new()
	_foliage.shader = PETALS
	add_child(particles, false, Node.INTERNAL_MODE_BACK)
	set_process(Engine.is_editor_hint())


func set_roof(cover: WeatherRoof) -> void:
	if roof == cover:
		return
	roof = cover
	roof.bind(_flakes)
	roof.bind(_foliage)


func _season(index: int) -> void:
	if season == index:
		return
	season = index
	wind_distance = 0
	if index == 0 or index == 2:
		paint = _foliage
		paint.set_shader_parameter("petals", season == 2)
		paint.set_shader_parameter("silhouette", BLOSSOM if index == 2 else MAPLE)
	else:
		paint = _flakes
		paint.set_shader_parameter("fireflies", season == 3)
	particles.material_override = paint


func animate(
	delta: float, centre: Vector3, index: int, darkness: float, economy: bool, shade: float = 0.0
) -> void:
	_season(index)
	seconds += delta * speed
	var breeze: float = 0.81 + 0.12 * sin(seconds * 0.68) + 0.07 * sin(seconds * 1.41)
	storm = winter_gusts * darkness * breeze if index == 1 else 0.0
	wind_distance += delta * speed * storm * 4.28
	var distant: int = roundi(density * BASE[index] * (0.57 if economy else 1.0))
	paint.set_shader_parameter("distant", distant)
	var count: int = clampi(roundi(distant * (1.0 + 0.72 * storm)), 0, CAPACITY)
	if particles.multimesh.visible_instance_count != count:
		particles.multimesh.visible_instance_count = count
	paint.set_shader_parameter("seconds", seconds)
	paint.set_shader_parameter("wind_distance", wind_distance)
	paint.set_shader_parameter("storm", storm)
	paint.set_shader_parameter("anchor", centre)
	paint.set_shader_parameter("opacity", opacity * (1.0 - shade if index == 3 else 1.0))


func preview(root: Node3D) -> void:
	_editor_place = root
	_signature = -1
	_next_scan = 0


func _process(delta: float) -> void:
	if not Engine.is_editor_hint() or not Engine.has_singleton("EditorInterface"):
		return
	var editor: Object = Engine.get_singleton("EditorInterface")
	var window: SubViewport = editor.call("get_editor_viewport_3d", 0)
	if not window or not window.get_camera_3d():
		return
	_next_scan -= delta
	if _editor_place and _next_scan <= 0:
		_scan()
		_next_scan = 0.42
	animate(delta, window.get_camera_3d().global_position, preview_season, preview_night, false)


func _scan() -> void:
	var floors: Array[FloorRegion] = []
	var fingerprint: int = 0
	for candidate: Node in _editor_place.find_children("*", "Area3D", true, false):
		if not candidate is FloorRegion:
			continue
		var floor_piece: FloorRegion = candidate
		if floor_piece.shelter() <= 0:
			continue
		floors.append(floor_piece)
		fingerprint = hash(
			[fingerprint, floor_piece.rise, floor_piece.shelter(), floor_piece.roof_overhang]
		)
		for child: Node in candidate.get_children():
			if child is CollisionShape3D:
				var bound: CollisionShape3D = child
				if bound.shape:
					fingerprint = hash(
						[
							fingerprint,
							bound.global_transform,
							bound.disabled,
							bound.shape.get_debug_mesh().get_aabb()
						]
					)
	if fingerprint == _signature:
		return
	_signature = fingerprint
	var layout: SceneLayout = SceneLayout.new()
	for floor_piece: FloorRegion in floors:
		var parent: Node3D = floor_piece.get_parent_node_3d()
		layout.add_scene(
			floor_piece, 0, 1, parent.global_transform if parent else Transform3D.IDENTITY
		)
	set_roof(layout.shelter())
