@tool
class_name MoonGrille
extends WorldPiece

@export_range(0.5, 4, 0.01) var duration: float = 1.82
@export_range(1, 20, 0.01) var drop: float = 11.2
@export_range(0, 1, 0.01) var preview_open: float = 0:
	set(value):
		preview_open = value
		if bars and Engine.is_editor_hint():
			set_open(value)

var opening: float = 0.0
var open: bool:
	get:
		return opening >= 0.97

@onready var bars: WorldPiece = get_node("Створка") as WorldPiece


func _ready() -> void:
	super._ready()
	if Engine.is_editor_hint():
		set_open(preview_open)


func set_open(value: float) -> void:
	opening = value
	bars.position.y = -drop * School.smooth(0, 1, value)
	bars.visible = opening < 1


func advance(delta: float) -> void:
	if opening < 1:
		set_open(minf(1, opening + delta / duration))
