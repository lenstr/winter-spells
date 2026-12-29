@tool
class_name WorldPiece
extends Node3D

## A placeable scenery object. Its model, lights, interaction markers and
## collision shapes all use this node's local coordinates.
signal appearance_changed
signal illumination_changed

@export_group("Модель")
@export_file("*.wsp") var archive: String:
	set(value):
		archive = value
		_rebuild()
@export var model: String:
	set(value):
		model = value
		_rebuild()
## Overrides in September, December, March and June, in that order.
@export var variants: PackedStringArray = []:
	set(value):
		variants = value
		_rebuild()
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		_rebuild()
		illumination_changed.emit()
@export var hide_at_banquet: bool = false
## Keep the facade visible at a distance even when the interior is unloaded.
@export var exterior: bool = false
@export_group("Анимация")
@export_range(-4.0, 4.0, 0.01) var speed: float = 1.0
@export_range(0.0, 60.0, 0.01) var phase: float = 0:
	set(value):
		phase = value
		if motion and Engine.is_editor_hint():
			motion.sample(phase, magic)
@export_range(0, 1, 0.01) var magic: float = 0.0:
	set(value):
		magic = value
		if motion and Engine.is_editor_hint():
			motion.sample(phase, magic)
@export_group("Освещение")
@export var switchable: bool = true
## Test cutout foliage and branches during wand targeting. The canopy
## does not need a large solid collider to conceal a background lamp.
@export var masks_lanterns: bool = false
@export var light_color: Color = Color("ffac56")
@export_range(0, 7, 0.05) var brightness: float = 1.0
@export_range(0.1, 6, 0.05) var halo_size: float = 2.45
@export_range(0.05, 2.0, 0.01) var aim_radius: float = 0.34
@export_group("Отрисовка")
## Снимите для мебели и перегородок под крышей. Их всё равно закрывает
## тень кровли, а без отдельного прохода теней кадр рисуется быстрее.
@export var sun_shadow: bool = true:
	set(value):
		sun_shadow = value
		_fit_drawing(art)
## Дальше этого расстояния в метрах модель не рисуется. Ноль снимает
## ограничение. Подходит для убранства комнат, скрытого стенами.
@export_range(0, 200, 0.5) var visible_within: float = 0:
	set(value):
		visible_within = value
		_fit_drawing(art)
@export_group("Проход")
@export_flags(
	"Западный тайник",
	"Восточный тайник",
	"Крыло",
	"Роща",
	"Звезда",
	"Прилив",
	"Второй ярус залов:512",
	"Нижний ярус залов:4096"
)
var unlock_mask: int = 0
## Additional clearance for the centre of a walking character.
@export_range(0.0, 1.0, 0.01) var clearance: float = 0.28
@export_range(0.0, 1.0, 0.01) var camera_margin: float = 0.07

## Reserve above this model in flight. All four seasons use their common
## upper envelope. Set zero for distant, deliberately non-solid scenery.
@export_range(0, 20, 0.05) var flight_margin: float = 3.45

var art: Node3D
var motion: ArtMotion
var pack: ArtPack
var fixtures: Array[int] = []
var _mask: ImageTexture
var _lamp_data: Image
var model_key: String = ""
var _sleeping: bool = false


func _ready() -> void:
	if not Engine.is_editor_hint() and not exterior:
		var parent: Node = get_parent()
		if parent is BatchedScenery:
			_sleeping = true
			return
		while parent and not parent is Campus:
			if parent is SchoolSector:
				var sector: SchoolSector = parent
				sector.pieces.append(self)
				_sleeping = true
				return
			parent = parent.get_parent()
	_rebuild()


func load_art() -> void:
	var began: int = Time.get_ticks_usec() if LoadTrace.streaming else 0
	_sleeping = false
	_rebuild()
	if LoadTrace.streaming:
		LoadTrace.asset("piece", archive.get_file() + "/" + model_for(preview_season), began)


func unload_art() -> void:
	_sleeping = true
	model_key = ""
	if art:
		art.hide()
		art.queue_free()
		art = null
	motion = null
	pack = null
	fixtures.clear()
	_mask = null
	_lamp_data = null
	illumination_changed.emit()


func use_season(season: int) -> void:
	if season == preview_season:
		return
	preview_season = season


func model_for(season: int) -> String:
	return variants[season] if variants.size() == 4 else model


func models(library: ArtPack, season: int) -> Array[String]:
	var asset: String = model_for(season)
	var layers: Array[String] = []
	if asset.is_empty():
		return layers
	layers.append(asset)
	if season == 1 and library.objects.has(asset + "_snow"):
		layers.append(asset + "_snow")
	var leaves: String = asset + "_" + School.SEASONS[season]
	if library.objects.has(leaves) and library.objects.has(asset + "_spring"):
		layers.append(leaves)
	return layers


func _rebuild() -> void:
	if _sleeping or not is_inside_tree() or archive.is_empty():
		return
	var library: ArtPack = ArtPack.get_pack(archive.get_file().get_basename())
	var layers: Array[String] = models(library, preview_season)
	var asset: String = layers[0] if not layers.is_empty() else ""
	var key: String = archive + str(layers)
	if key == model_key:
		SurfaceFinish.season(art, preview_season)
		return
	model_key = key
	if art:
		art.hide()
		art.queue_free()
		art = null
	_mask = null
	_lamp_data = null
	fixtures.clear()
	pack = library
	if asset.is_empty():
		appearance_changed.emit()
		return
	if not pack.objects.has(asset):
		push_error("Модель отсутствует в %s · %s" % [archive, asset])
		return
	art = pack.make(asset)
	SurfaceFinish.season(art, preview_season)
	motion = null
	var clips: Dictionary = pack.header.get("motions", {})
	if clips.has(asset):
		var clip: Dictionary = clips[asset]
		motion = ArtMotion.new()
		motion.setup(pack, asset, clip, art)
		motion.sample(phase, magic)

	for i: int in range(1, layers.size()):
		art.add_child(pack.make(layers[i]))
	if not sun_shadow or visible_within > 0:
		_fit_drawing(art)
	# Editor duplicates must not inherit generated preview meshes. The
	# new instance builds its own once its exported fields are set.
	if Engine.is_editor_hint():
		add_child(art, false, Node.INTERNAL_MODE_BACK)
	else:
		add_child(art)
	var description: Dictionary = pack.objects[asset]
	var lamps: Array = description.get("fixtures", [])
	for lamp: int in lamps:
		fixtures.append(lamp - 1)
	appearance_changed.emit()


func _fit_drawing(node: Node) -> void:
	if not node:
		return
	if node is GeometryInstance3D:
		var part: GeometryInstance3D = node
		if not part.has_meta(&"sun_shadow"):
			part.set_meta(&"sun_shadow", part.cast_shadow)
		if sun_shadow:
			part.cast_shadow = part.get_meta(&"sun_shadow")
		else:
			part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if visible_within > 0 or part.has_meta(&"visible_within"):
			part.set_meta(&"visible_within", true)
			part.visibility_range_end = visible_within
	for child: Node in node.get_children():
		_fit_drawing(child)


func portable() -> bool:
	return false


func bulb_key(index: int) -> Vector3:
	return global_position if portable() else bulb_position(index)


func bulb_position(index: int) -> Vector3:
	return global_transform * pack.lights[index]


func _replace_mask(node: Node) -> void:
	if node is GeometryInstance3D:
		var mesh: GeometryInstance3D = node
		if mesh.material_override is ShaderMaterial:
			var material: ShaderMaterial = mesh.material_override.duplicate() as ShaderMaterial
			material.set_shader_parameter("lamp_mask", _mask)
			mesh.material_override = material
	for child: Node in node.get_children():
		_replace_mask(child)


func bulb_lit(index: int) -> bool:
	return not _lamp_data or _lamp_data.get_pixel(index + 1, 0).r > 0.5


func set_bulb(index: int, glowing: bool) -> void:
	if not art or not fixtures.has(index) or bulb_lit(index) == glowing:
		return
	if not _mask:
		_lamp_data = Image.create_empty(pack.lights.size() + 1, 1, false, Image.FORMAT_R8)
		_lamp_data.fill(Color.WHITE)
		_mask = ImageTexture.create_from_image(_lamp_data)
		_replace_mask(art)
	_lamp_data.set_pixel(index + 1, 0, Color.WHITE if glowing else Color.BLACK)
	_mask.update(_lamp_data)
	illumination_changed.emit()
