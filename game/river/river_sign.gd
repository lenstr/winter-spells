@tool
class_name RiverSign
extends WorldPiece

## An arrow on a driftwood post. The distance is measured along the river
## when the scene opens, so a moved sign never lies.
@export var title: String = "Нимфадора"
@export var measured: bool = true
var _faces: Array[Label3D] = []


func _ready() -> void:
	switchable = false
	super._ready()
	for side: int in [-1, 1]:
		var label: Label3D = Label3D.new()
		label.font = SpellPage.BOLD
		label.font_size = 54
		label.pixel_size = 0.0055
		label.line_spacing = -14
		label.modulate = Color("4a2c22")
		label.outline_size = 0
		label.shaded = false
		label.double_sided = false
		label.position = Vector3(side * 0.095, 2.56, 0.2)
		label.rotation.y = side * PI / 2
		label.text = title
		add_child(label, false, Node.INTERNAL_MODE_BACK)
		_faces.append(label)


func measure(metres: float) -> void:
	for label: Label3D in _faces:
		label.text = title + ("\n%d м" % (roundi(metres / 10.0) * 10) if measured else "")
