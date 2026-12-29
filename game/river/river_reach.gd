@tool
class_name RiverReach
extends Node3D

## A stretch of the river with a name, colours and scenery of its own.
## Distances are measured in metres along the bed.
@export var caption: String
@export_range(0, 1100, 1) var from: float = 0
@export_range(0, 1100, 1) var to: float = 100
@export_group("Вода")
@export var haze: Color = Color(0.03, 0.36, 0.5)
@export var ambience: Color = Color(0.69, 0.9, 1)
## The bright surface overhead.
@export var daylight: Color = Color(0.3, 0.86, 1)
@export_range(20, 60, 0.5) var clarity: float = 48
@export_group("Дно")
@export var sand: Color = Color(0.62, 0.6, 0.44)
@export var shore: Color = Color(0.2, 0.36, 0.3)
