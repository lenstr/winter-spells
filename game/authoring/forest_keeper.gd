@tool
class_name ForestKeeper
extends WorldPiece

## The glade, the body and the speaking radius are placed together.
@export_enum("Яр", "Вега", "Тихон", "Ворон", "Терна", "Гром") var identity: int = 0:
	set(value):
		identity = value
		_rebuild()
@export_range(1, 8, 0.1) var speaking_radius: float = 3.82
@export_range(4, 86, 1) var draw_distance: float = 39

static var catalog: Dictionary = School.read("forest")
var description: Dictionary:
	get:
		return catalog.roster[identity]
var rig: Skeleton3D:
	get:
		return art as Skeleton3D


func models(_library: ArtPack, season: int) -> Array[String]:
	return ["%d_%s" % [identity, School.SEASONS[season]]]


func hand_light() -> Vector3:
	if rig:
		var tool: int = rig.find_bone(&"tool")
		if tool >= 0:
			return (
				rig.global_transform
				* (rig.get_bone_global_pose(tool) * School.vector(description.tip))
			)
	return global_position


func bulb_position(_index: int) -> Vector3:
	return hand_light()


func portable() -> bool:
	return true
