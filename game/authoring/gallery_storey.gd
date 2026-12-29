@tool
class_name GalleryStorey
extends Node3D

## Floors below this node belong to one storey of a tall hall. Other
## storeys stay above or below the hero and never replace their floor.
## The node itself is placed at the height of the lowest storey.
@export_range(0, 3, 1) var level: int = 0
