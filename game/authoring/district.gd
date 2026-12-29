@tool
class_name SchoolDistrict
extends Campus

## Overlay the other authored scenes at their actual transforms in the 3D
## editor. Their roots are internal so a scene save never embeds a copy.
const NEIGHBOURS: Array[String] = [
	"res://game/scenes/courtyard.tscn",
	"res://game/scenes/academy.tscn",
	"res://game/scenes/wings.tscn",
	"res://game/scenes/valley.tscn",
]

@export_tool_button("Показать или скрыть окрестности", "WorldEnvironment")
var surroundings: Callable = toggle_surroundings

## Показывать линии и остановки жителей поверх пейзажа.
@export var preview_routes: bool = true
@export var preview_weather: bool = false:
	set(value):
		preview_weather = value
		if is_inside_tree() and Engine.is_editor_hint():
			_weather()
@export_range(0, 600, 0.5) var preview_time: float = 0:
	set(value):
		preview_time = value
		if is_inside_tree() and Engine.is_editor_hint():
			_preview_sky()

var previews: Array[Campus] = []
var _air: WeatherField


func _ready() -> void:
	super._ready()
	if Engine.is_editor_hint() and preview_weather:
		_weather()


func _editor_light() -> void:
	super._editor_light()
	if _light:
		var field: GroundLight = GroundLight.new()
		field.name = "Рассеянный свет"
		_light.add_child(field, false, Node.INTERNAL_MODE_BACK)
	_preview_sky()


func _preview_sky() -> void:
	if _light is SchoolLighting:
		var atmosphere: SchoolLighting = _light
		atmosphere.preview_season = preview_season
		atmosphere.preview_time = preview_time
	if _air:
		_air.preview_night = smoothstep(540, 600, preview_time)


func _weather() -> void:
	if not preview_weather:
		if _air:
			_air.queue_free()
			_air = null
		return
	if not _air:
		var weather: PackedScene = load("res://game/scenes/weather.tscn")
		_air = weather.instantiate() as WeatherField
		add_child(_air, false, Node.INTERNAL_MODE_BACK)
		_air.preview(self)
	_air.preview_season = preview_season
	_preview_sky()


func toggle_surroundings() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if not previews.is_empty():
		for preview: Campus in previews:
			remove_child(preview)
			preview.queue_free()
		previews.clear()
		return
	for path: String in NEIGHBOURS:
		if path == scene_file_path:
			continue
		var packed: PackedScene = load(path)
		var campus: Campus = packed.instantiate() as Campus
		campus.preview_lighting = false
		campus.preview_season = preview_season
		campus.top_level = true
		add_child(campus, false, Node.INTERNAL_MODE_BACK)
		previews.append(campus)
	var neighbourhood: Array[Campus] = previews.duplicate()
	neighbourhood.append(self)
	for district: Campus in neighbourhood:
		for other: Campus in neighbourhood:
			if district != other:
				district.link_trails(other)


func set_season(index: int) -> void:
	super.set_season(index)
	if Engine.is_editor_hint():
		_preview_sky()
		if _air:
			_air.preview_season = index
		for preview: Campus in previews:
			preview.preview_season = index
