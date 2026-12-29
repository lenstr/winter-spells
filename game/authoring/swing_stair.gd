@tool
class_name SwingStair
extends Node3D

## A flight or a bridge turning about the origin of this node. In the scene
## it stands at the first stop. The foot faces local +Z, the head local -Z.
@export var key: String = ""
@export_range(0, 15, 1) var ride: int = 0
## Storeys joined by the foot and the head. Equal values are a flat bridge.
@export_range(0, 3, 1) var foot_level: int = 0
@export_range(0, 3, 1) var head_level: int = 1
@export_range(1, 20, 0.05) var reach: float = 6.0
## Distance from the centre at which a walker passes the central pillar.
@export_range(0, 6, 0.05) var side_step: float = 1.1
@export_enum("По часовой стрелке:-1", "Против часовой стрелки:1") var sweep: int = -1
