@tool
class_name KittenTrail
extends Node3D

## The kitten's run through the courtyard, crossing after crossing.
var crossings: Array[PawCrossing] = []


func _ready() -> void:
	for child: Node in get_children():
		if child is PawCrossing:
			crossings.append(child as PawCrossing)
	crossings.sort_custom(func(a: PawCrossing, b: PawCrossing) -> bool: return a.index < b.index)


## The last dash from the courtyard to the smell of fresh buns.
func escape() -> Path3D:
	return get_node_or_null("Побег") as Path3D
