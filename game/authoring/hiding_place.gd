@tool
class_name HidingPlace
extends Marker3D

## Where a seahorse waits during the game, and the rhyme that gives it away.
@export_multiline var riddle: String
## Where it peeks out, relative to the hiding spot.
@export var peek: Vector3 = Vector3(0, 0.55, 0)
