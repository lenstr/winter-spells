@tool
class_name ReefLantern
extends WorldPiece

## A street or paper lantern with a switch of its own for each player.
@export_range(0, 40) var index: int = 0
## Paper lanterns hang by the string. Street lanterns stay upright.
@export var swinging: bool = false
@export var tint: Color = Color("ffd38a")
@export_range(0.5, 6, 0.05) var glow_size: float = 2.6

var lit: bool = true
var warmth: float = 1
var _lamp: OmniLight3D


func _ready() -> void:
	switchable = false
	super._ready()
	_lamp = get_node_or_null(^"Свет") as OmniLight3D


func bulb() -> Vector3:
	return bulb_position(fixtures[0]) if fixtures else global_position


func light_up(on: bool, instant: bool = false) -> void:
	lit = on
	if fixtures:
		set_bulb(fixtures[0], on)
	if instant:
		warmth = 1.0 if on else 0.0
		_shine()


func _shine() -> void:
	if _lamp:
		_lamp.visible = warmth > 0.02
		_lamp.light_energy = 1.9 * warmth


func sway(delta: float, t: float) -> void:
	warmth = move_toward(warmth, 1.0 if lit else 0.0, delta * 1.8)
	_shine()
	if swinging:
		rotation.x = 0.11 * sin(t * 1.3 + index * 0.9)
		rotation.z = 0.07 * sin(t * 1.7 + index * 1.4)
