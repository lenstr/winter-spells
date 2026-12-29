@tool
class_name WallTorch
extends Node3D

## +Z направлена от стены. Пламя, свет и мишень живут у одного фитиля.
@export_group("Свет")
@export var tint: Color = Color("ffab52")
@export_range(0.0, 10.0, 0.01) var intensity: float = 1.87
@export_range(0.2, 12.0, 0.05) var reach: float = 6.6
@export_range(0.0, 0.36, 0.01) var flicker: float = 0.12
@export_range(0.0, 1.0, 0.01) var shadow_density: float = 0.79
@export_range(0.0, 5.0, 0.05) var softness: float = 2.5
@export_group("Пламя")
@export_range(0.1, 2.1, 0.01) var height: float = 1
@export_range(-1, 1, 0.01) var draught: float = 0.52
@export_range(0, 42, 1) var embers: int = 23
@export_group("Заклинание")
@export var switchable: bool = true
@export_range(0.07, 0.7, 0.01) var aim_radius: float = 0.26
@export_group("Просмотр")
@export var preview_lit: bool = true

@onready var bracket: MeshInstance3D = $Bracket
@onready var wick: Node3D = $Wick
@onready var fire: MeshInstance3D = $Wick/Flame
@onready var light: OmniLight3D = $Wick/Radiance
@onready var ash: MultiMeshInstance3D = $Wick/Embers
@onready var haze: MeshInstance3D = $Wick/Halo

var burning: bool = true
var _seconds: float = 0
var _settings: int = -1
var _small: bool = false


func _ready() -> void:
	# In an edited parent scene, inherited shader resources can still
	# refer to the same subresource until the scene is instantiated.
	fire.material_override = fire.material_override.duplicate() as ShaderMaterial
	ash.material_override = ash.material_override.duplicate() as ShaderMaterial
	bracket.mesh = TorchModel.fitting()
	wick.position = TorchModel.WICK
	fire.mesh = TorchModel.fire()
	ash.multimesh = MultiMesh.new()
	ash.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	ash.multimesh.mesh = QuadMesh.new()
	ash.multimesh.instance_count = 42
	for i: int in range(ash.multimesh.instance_count):
		ash.multimesh.set_instance_transform(i, Transform3D.IDENTITY)
	ash.multimesh.custom_aabb = AABB(Vector3(-2, -0.5, -1), Vector3(4, 3.2, 2))
	_sync(false)
	light.hide()
	set_process(Engine.is_editor_hint())


func _process(delta: float) -> void:
	if not Engine.is_editor_hint():
		return
	_seconds += delta
	var fingerprint: int = hash([height, draught, embers, tint, softness, reach, preview_lit])
	if _settings != fingerprint:
		_settings = fingerprint
		_sync(false)
		set_burning(preview_lit)
	var distance: float = 0
	if Engine.has_singleton("EditorInterface"):
		var editor: Object = Engine.get_singleton("EditorInterface")
		var view: SubViewport = editor.call("get_editor_viewport_3d", 0)
		if view and view.get_camera_3d():
			distance = global_position.distance_to(view.get_camera_3d().global_position)
	advance(distance, _seconds, false)


func _sync(economy: bool) -> void:
	_small = economy
	light.light_color = tint
	light.omni_range = reach
	light.shadow_blur = softness
	var flame: ShaderMaterial = fire.material_override as ShaderMaterial
	flame.set_shader_parameter("flare", height)
	flame.set_shader_parameter("wind", draught)
	var spark: ShaderMaterial = ash.material_override as ShaderMaterial
	spark.set_shader_parameter("wind", draught * 0.85)
	ash.multimesh.visible_instance_count = ceili(embers * 0.46) if economy else embers


func target() -> Vector3:
	return wick.to_global(Vector3.UP * 0.23 * height)


func set_burning(enabled: bool) -> void:
	burning = enabled
	wick.visible = enabled
	if not enabled:
		light.shadow_enabled = false
		light.hide()


func advance(distance: float, seconds: float, economy: bool) -> void:
	if _small != economy:
		_sync(economy)
	bracket.visible = distance < 52
	if not burning or distance > 44:
		wick.hide()
		light.shadow_enabled = false
		light.hide()
		return
	wick.show()
	ash.visible = distance < 15 and embers > 0
	var casts: bool = not economy and shadow_density > 0 and distance < 11
	light.shadow_enabled = casts
	light.visible = distance < 18 and intensity > 0
	if not light.visible:
		return
	var t: float = seconds + global_position.x * 0.37 + global_position.z * 0.51
	var wave: float = sin(t * 7.7) + 0.4 * cos(t * 13.1) + 0.36 * sin(t * 4.3)
	var warmth: float = 1 + flicker * wave * 0.65
	light.light_energy = intensity * warmth * (1 - smoothstep(12, 18, distance))
	if casts:
		light.shadow_opacity = shadow_density * (1 - smoothstep(7.7, 11, distance))
	light.position = Vector3(
		0.022 * sin(t * 5.7), height * (0.21 + 0.036 * wave), 0.012 * cos(t * 7.7)
	)
