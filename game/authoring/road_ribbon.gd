@tool
class_name RoadRibbon
extends WorldPiece

## Deck, beams, supports and the sampled centreline are one local resource.
## Move the section in 3D to change the usable passage and camera clearance.
@export var bridge: bool = false
@export_range(0.8, 5.0, 0.01) var half_width: float = 1.94
@export_range(0.0, 5.0, 0.01) var rail_height: float = 2.66
