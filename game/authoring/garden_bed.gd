@tool
class_name GardenBed
extends WorldPiece

## Низкая растительность и подстилка перемещаются вместе с родителем.
## В игре район объединяет их в группы по модели и участку местности.
@export var match_tree: bool = false:
	set(value):
		match_tree = value
		_rebuild()


func _ready() -> void:
	if Engine.is_editor_hint():
		super._ready()
	else:
		_sleeping = true


func model_for(season: int) -> String:
	var trunk: WorldPiece = get_parent() as WorldPiece
	if match_tree and trunk:
		var species: String = trunk.model_for(0).trim_suffix("_autumn")
		if species not in ["tree0", "tree1", "tree2"]:
			species = "tree2"
		return species + "_" + School.SEASONS[season]
	return super.model_for(season)
