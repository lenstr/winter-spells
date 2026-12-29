@tool
class_name StairDock
extends Node3D

## The open side of a gallery. Local +Z points from the well to the floor.
## The gate stays shut unless a flight has stopped exactly alongside.
@export_range(0.5, 4, 0.01) var width: float = 2.5
@export_range(0, 3, 1) var level: int = 1
