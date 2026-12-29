@tool
class_name RiverResident
extends VillageResident

## Somebody who lives by the river. Routines and topics are edited as in the
## pearl village, only the puppet comes from another pack.
@export var puppet: String = "aglaya":
	set(value):
		puppet = value
		if is_inside_tree():
			_build()
@export var library: String = "river"
@export var kind: SeaFigure.Kind = SeaFigure.Kind.MERFOLK
@export_range(0.3, 2, 0.01) var stature: float = 1.0
## Offers a part of the story rather than small talk.
@export var storyteller: bool = false


func species() -> SeaFigure.Kind:
	return kind


func _make() -> SeaFigure:
	var body: SeaFigure = SeaFigure.new(kind, puppet, puppet.length(), library)
	body.model.scale = Vector3.ONE * stature
	return body
