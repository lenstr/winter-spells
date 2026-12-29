@tool
class_name StairWheel
extends Node3D

## All SwingStair nodes below turn together around their own centres.
## A wheel is shared by both players and does not depend on their views.
@export var key: String = ""
## Stops a quarter turn apart, then the direction reverses. Zero is a clock that
## always turns the same way. One is a flight that never moves.
@export_range(0, 4, 1) var stops: int = 0
@export_range(4, 60, 0.5) var rest_time: float = 14.0
@export_range(1, 20, 0.1) var turn_time: float = 4.8
## Shift the first turn so that two halls do not move at once.
@export_range(0, 60, 0.5) var delay: float = 0
