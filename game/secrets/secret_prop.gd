@tool
class_name SecretProp
extends MeshInstance3D

## A small fixture of an enchanted lock. Move, turn or scale it in the room.
@export_enum(
	"stem",
	"petals",
	"moonlamp",
	"wing",
	"body",
	"pendant",
	"pearl",
	"scallop",
	"icicle",
	"column",
	"bough",
	"blade",
	"sunstone",
	"amber",
	"sunlamp",
	"lens",
	"stand",
	"plate"
)
var shape: String = "stem":
	set(value):
		shape = value
		_build()
@export var tint: Color = Color.WHITE:
	set(value):
		tint = value
		_build()
@export_range(0, 3, 0.01) var glow: float = 0.0:
	set(value):
		glow = value
		if _finish:
			_finish.emission_energy_multiplier = value
@export_range(0.1, 1, 0.01) var solid: float = 1.0:
	set(value):
		solid = value
		_build()

var _finish: StandardMaterial3D


func _ready() -> void:
	layers = PlanarReflection.INTERIOR
	_build()


func _build() -> void:
	if not is_inside_tree():
		return
	mesh = FacetModel.model(shape)
	_finish = FacetModel.paint(tint, glow, solid) as StandardMaterial3D
	material_override = _finish
	if solid < 1:
		cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


func shine(color: Color, energy: float) -> void:
	if _finish:
		_finish.emission = color
		glow = energy
