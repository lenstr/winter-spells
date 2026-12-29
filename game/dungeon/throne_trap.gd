@tool
class_name ThroneTrap
extends Node3D

## Blocking of the king's betrayal in the local space of the throne. Move
## the marks and cameras here. The shots play in the order of the scene tree.
@export var preview_cast: bool = true:
	set(value):
		preview_cast = value
		_refresh()

var approach: SchoolTrigger
var shots: Array[CameraCue] = []
var _previews: Array[Node3D] = []

@onready var king: Marker3D = $"Нерей"
@onready var entry: Marker3D = $"Вход героя"
@onready var hide_out: Marker3D = $"Герой прислушивается"
@onready var step: Marker3D = $"Герой наступает"
@onready var pearl: Marker3D = $"Жемчужина"
@onready var left: Marker3D = $"Первый страж"
@onready var right: Marker3D = $"Второй страж"
@onready var rear: Marker3D = $"Третий страж"
@onready var turning: Marker3D = $"Поворот конвоя"
@onready var way_out: Marker3D = $"Путь в темницу"


func _ready() -> void:
	for child: Node in get_children():
		if child is SchoolTrigger:
			approach = child as SchoolTrigger
	for child: Node in $"Кадры".get_children():
		shots.append(child as CameraCue)
	_refresh()


func length() -> float:
	var total: float = 0
	for shot: CameraCue in shots:
		total += shot.seconds
	return total


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	for node: Node3D in _previews:
		node.queue_free()
	_previews.clear()
	if not preview_cast:
		return
	var hero: Node3D = ArtPack.get_pack("hero0").make("left_winter")
	step.add_child(hero, false, Node.INTERNAL_MODE_BACK)
	_previews.append(hero)
	var guards: Array[Marker3D] = [left, right, rear]
	for i: int in range(3):
		var figure: TideFigure = TideFigure.new(5 if i == 1 else 4)
		guards[i].add_child(figure.model, false, Node.INTERNAL_MODE_BACK)
		_previews.append(figure.model)
