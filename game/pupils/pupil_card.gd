@tool
class_name PupilCard
extends Marker3D

## One pupil exists once in the whole school. The card decides the house,
## the appearance, the friend and the personal part of the conversation.
@export_enum("Златокрыл", "Лунолесье", "Звездочёт", "Мореглас") var house: int = 0:
	set(value):
		house = value
		_refresh()
@export_enum("Младший", "Старший") var course: int = 0
## Residents from people.json keep their own model and their authored walk.
@export_range(-1, 18, 1) var resident: int = -1:
	set(value):
		resident = value
		_refresh()
@export_enum("Девочка", "Мальчик") var hero: int = 0:
	set(value):
		hero = value
		_refresh()
@export_range(0, 1, 1) var style: int = 0:
	set(value):
		style = value
		_refresh()
@export_enum("Медь", "Каштан", "Ворон", "Мёд", "Иней", "Сирень") var hair: int = 0:
	set(value):
		hair = value
		_refresh()
@export_range(0.7, 1, 0.01) var stature: float = 0.84
@export_range(1.2, 1.8, 0.01) var pace: float = 1.5
@export var friend: NodePath
@export var hobby: String
## Pupils with long walks in the valley take one lesson of the day.
@export_flags("Первый урок", "Второй урок") var lessons: int = 3
@export_group("Разговор")
@export_multiline var line: String
@export var question: String
@export_multiline var reply: String

var _figure: Node3D


func model(season: String) -> String:
	return "%d_%d_%d_%s" % [house, hero, style, season]


func role() -> String:
	return (
		("%s · «%s»" % ["Ученица" if hero == 0 else "Ученик", School.info.houses[house].name])
		if resident < 0
		else str(School.inhabitants[resident].role)
	)


func title() -> String:
	return str(School.inhabitants[resident].name) if resident >= 0 else str(name)


func _ready() -> void:
	_refresh()


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	if _figure:
		_figure.queue_free()
		_figure = null
	if resident >= 0:
		_figure = ArtPack.get_pack("people").make("%d_autumn" % School.figure(resident))
	else:
		_figure = ArtPack.get_pack("hero_school").make(model("autumn"))
	_figure.scale = Vector3.ONE * stature
	add_child(_figure, false, Node.INTERNAL_MODE_BACK)
